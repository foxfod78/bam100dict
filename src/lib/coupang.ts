import crypto from "crypto";
import { prisma } from "./prisma";

const COUPANG_HOST = "https://api-gateway.coupang.com";
const ACCESS_KEY_CONFIG = "coupang_access_key";
const SECRET_KEY_CONFIG = "coupang_secret_key";
const RATE_LIMIT_CONFIG_PREFIX = "coupang_rate_";

// Conservative hourly limits (Coupang Search API official limit is 10/hr)
const HOURLY_LIMITS: Record<"search" | "deeplink", number> = {
  search: 10,
  deeplink: 60,
};

export interface CoupangCredentials {
  accessKey: string;
  secretKey: string;
  source: "env" | "db" | "none";
}

export interface CoupangSearchProduct {
  productId: string;
  productName: string;
  productPrice: number;
  productImage: string;
  productUrl: string;
  isRocket: boolean;
  isFreeShipping: boolean;
  categoryName: string;
}

export async function getCoupangCredentials(): Promise<CoupangCredentials> {
  const envAccess = process.env.COUPANG_ACCESS_KEY?.trim();
  const envSecret = process.env.COUPANG_SECRET_KEY?.trim();
  if (envAccess && envSecret) {
    return { accessKey: envAccess, secretKey: envSecret, source: "env" };
  }

  const rows = await prisma.siteConfig.findMany({
    where: { key: { in: [ACCESS_KEY_CONFIG, SECRET_KEY_CONFIG] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const dbAccess = map.get(ACCESS_KEY_CONFIG)?.trim() || "";
  const dbSecret = map.get(SECRET_KEY_CONFIG)?.trim() || "";
  if (dbAccess && dbSecret) {
    return { accessKey: dbAccess, secretKey: dbSecret, source: "db" };
  }

  return { accessKey: "", secretKey: "", source: "none" };
}

export async function saveCoupangCredentials(accessKey: string, secretKey: string): Promise<void> {
  await prisma.$transaction([
    prisma.siteConfig.upsert({
      where: { key: ACCESS_KEY_CONFIG },
      update: { value: accessKey.trim() },
      create: { key: ACCESS_KEY_CONFIG, value: accessKey.trim() },
    }),
    prisma.siteConfig.upsert({
      where: { key: SECRET_KEY_CONFIG },
      update: { value: secretKey.trim() },
      create: { key: SECRET_KEY_CONFIG, value: secretKey.trim() },
    }),
  ]);
}

function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 8) return "****";
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export async function getCoupangConfigStatus() {
  const creds = await getCoupangCredentials();
  const searchQuota = await getRemainingHourlyQuota("search");
  const deeplinkQuota = await getRemainingHourlyQuota("deeplink");
  return {
    configured: Boolean(creds.accessKey && creds.secretKey),
    source: creds.source,
    accessKeyMasked: maskKey(creds.accessKey),
    searchQuota,
    deeplinkQuota,
  };
}

function formatCoupangDatetime(date: Date = new Date()): string {
  const yy = String(date.getUTCFullYear()).slice(-2);
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mi = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${yy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

function generateHmacHeader(
  method: string,
  pathWithQuery: string,
  accessKey: string,
  secretKey: string
): string {
  const datetime = formatCoupangDatetime();
  const [path, query = ""] = pathWithQuery.split("?");
  const message = `${datetime}${method.toUpperCase()}${path}${query}`;
  const signature = crypto.createHmac("sha256", secretKey).update(message).digest("hex");
  return `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${datetime}, signature=${signature}`;
}

export async function getRemainingHourlyQuota(bucket: "search" | "deeplink"): Promise<{
  limit: number;
  used: number;
  remaining: number;
}> {
  const limit = HOURLY_LIMITS[bucket];
  try {
    const row = await prisma.siteConfig.findUnique({
      where: { key: `${RATE_LIMIT_CONFIG_PREFIX}${bucket}` },
    });
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const timestamps: number[] = row ? JSON.parse(row.value) : [];
    const active = Array.isArray(timestamps)
      ? timestamps.filter((ts) => typeof ts === "number" && ts > oneHourAgo)
      : [];
    return {
      limit,
      used: active.length,
      remaining: Math.max(0, limit - active.length),
    };
  } catch {
    return { limit, used: 0, remaining: limit };
  }
}

async function consumeHourlyQuota(bucket: "search" | "deeplink"): Promise<{
  allowed: boolean;
  limit: number;
  used: number;
  remaining: number;
}> {
  const limit = HOURLY_LIMITS[bucket];
  const key = `${RATE_LIMIT_CONFIG_PREFIX}${bucket}`;
  const row = await prisma.siteConfig.findUnique({ where: { key } });
  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;
  let active: number[] = [];
  try {
    const parsed = row ? JSON.parse(row.value) : [];
    if (Array.isArray(parsed)) {
      active = parsed.filter((ts) => typeof ts === "number" && ts > oneHourAgo);
    }
  } catch {
    active = [];
  }

  if (active.length >= limit) {
    return { allowed: false, limit, used: active.length, remaining: 0 };
  }

  active.push(now);
  await prisma.siteConfig.upsert({
    where: { key },
    update: { value: JSON.stringify(active) },
    create: { key, value: JSON.stringify(active) },
  });

  return {
    allowed: true,
    limit,
    used: active.length,
    remaining: Math.max(0, limit - active.length),
  };
}

export async function searchCoupangProducts(
  keyword: string,
  limit = 10,
  subId = "bam100"
): Promise<{
  products: CoupangSearchProduct[];
  quota: { limit: number; used: number; remaining: number };
}> {
  const creds = await getCoupangCredentials();
  if (!creds.accessKey || !creds.secretKey) {
    throw new Error("쿠팡 파트너스 API 키가 설정되지 않았습니다.");
  }

  const trimmed = keyword.trim();
  if (!trimmed) {
    throw new Error("검색 키워드를 입력해주세요.");
  }

  const quota = await consumeHourlyQuota("search");
  if (!quota.allowed) {
    throw new Error(
      `쿠팡 Search API 시간당 호출 제한(${quota.limit}회)에 도달했습니다. 잠시 후 다시 시도해주세요.`
    );
  }

  const safeLimit = Math.min(Math.max(1, limit), 10);
  const path = "/v2/providers/affiliate_open_api/apis/openapi/v1/products/search";
  const query = `keyword=${encodeURIComponent(trimmed)}&limit=${safeLimit}&subId=${encodeURIComponent(subId)}`;
  const pathWithQuery = `${path}?${query}`;
  const authorization = generateHmacHeader("GET", pathWithQuery, creds.accessKey, creds.secretKey);

  const res = await fetch(`${COUPANG_HOST}${pathWithQuery}`, {
    method: "GET",
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.rCode && String(json.rCode) !== "0")) {
    throw new Error(json.rMessage || json.message || `쿠팡 API 검색 오류 (${res.status})`);
  }

  const rawList = Array.isArray(json.data?.productData) ? json.data.productData : [];
  const products: CoupangSearchProduct[] = rawList.map((item: Record<string, unknown>) => ({
    productId: String(item.productId ?? ""),
    productName: String(item.productName ?? "").trim(),
    productPrice: Number(item.productPrice ?? 0) || 0,
    productImage: String(item.productImage ?? "").trim(),
    productUrl: String(item.productUrl ?? "").trim(),
    isRocket: Boolean(item.isRocket),
    isFreeShipping: Boolean(item.isFreeShipping),
    categoryName: String(item.categoryName ?? "").trim(),
  }));

  return {
    products,
    quota: { limit: quota.limit, used: quota.used, remaining: quota.remaining },
  };
}

export async function createCoupangDeeplink(
  originUrl: string,
  subId = "bam100"
): Promise<{
  shortenUrl: string;
  landingUrl: string;
  quota: { limit: number; used: number; remaining: number };
}> {
  const creds = await getCoupangCredentials();
  if (!creds.accessKey || !creds.secretKey) {
    throw new Error("쿠팡 파트너스 API 키가 설정되지 않았습니다.");
  }

  const quota = await consumeHourlyQuota("deeplink");
  if (!quota.allowed) {
    throw new Error(
      `쿠팡 Deeplink API 시간당 호출 제한(${quota.limit}회)에 도달했습니다. 잠시 후 다시 시도해주세요.`
    );
  }

  const path = "/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink";
  const authorization = generateHmacHeader("POST", path, creds.accessKey, creds.secretKey);

  const res = await fetch(`${COUPANG_HOST}${path}`, {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      coupangUrls: [originUrl.trim()],
      subId,
    }),
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.rCode && String(json.rCode) !== "0")) {
    throw new Error(json.rMessage || json.message || `쿠팡 딥링크 생성 오류 (${res.status})`);
  }

  const first = Array.isArray(json.data) ? json.data[0] : null;
  if (!first || !first.shortenUrl) {
    throw new Error("딥링크 생성 결과가 비어 있습니다. 올바른 쿠팡 상품 URL인지 확인해주세요.");
  }

  return {
    shortenUrl: String(first.shortenUrl),
    landingUrl: String(first.landingUrl || first.originalUrl || originUrl),
    quota: { limit: quota.limit, used: quota.used, remaining: quota.remaining },
  };
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

export async function extractProductIdFromUrl(url: string): Promise<string | null> {
  const m1 = url.match(/\/products\/(\d+)/);
  if (m1) return m1[1];
  const m2 = url.match(/[?&]productId=(\d+)/);
  if (m2) return m2[1];
  const m3 = url.match(/[?&]itemId=(\d+)/);
  if (m3) return m3[1];
  return null;
}

export async function fetchCoupangProductMeta(targetUrl: string): Promise<{
  productId: string | null;
  title: string;
  imageUrl: string;
  price: number;
  fetchWarning: string | null;
}> {
  const productId = await extractProductIdFromUrl(targetUrl);
  let title = "";
  let imageUrl = "";
  let price = 0;
  let fetchWarning: string | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(targetUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) {
      fetchWarning = `쿠팡 페이지 자동 조회가 차단/제한되었습니다 (HTTP ${res.status}). 아래 입력칸에서 직접 확인·입력해주세요.`;
    } else {
      const html = await res.text();

      const ogTitle =
        html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i)?.[1] ||
        html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ||
        "";
      title = decodeHtmlEntities(ogTitle)
        .replace(/\s*[-|:]\s*쿠팡!?\s*$/i, "")
        .trim();

      const ogImage =
        html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] ||
        "";
      if (ogImage) {
        imageUrl = ogImage.startsWith("//") ? `https:${ogImage}` : decodeHtmlEntities(ogImage);
      }

      const metaPrice =
        html.match(/<meta[^>]+property=["']product:price:amount["'][^>]+content=["']([0-9,.]+)["']/i)?.[1] ||
        html.match(/"price"\s*:\s*"?([0-9,.]+)"?/i)?.[1] ||
        html.match(/class=["'][^"']*total-price[^"']*["'][^>]*>[\s\S]*?([0-9]{1,3}(?:,[0-9]{3})+)\s*원/i)?.[1] ||
        html.match(/([0-9]{1,3}(?:,[0-9]{3})+)\s*원/)?.[1] ||
        "";
      if (metaPrice) {
        const parsed = parseInt(metaPrice.replace(/[^0-9]/g, ""), 10);
        if (Number.isFinite(parsed) && parsed > 0) price = parsed;
      }

      if (!title && !imageUrl) {
        fetchWarning =
          "쿠팡 보안 정책으로 페이지 메타데이터를 자동으로 가져오지 못했습니다. 딥링크는 정상 생성되며, 상품명·이미지·가격을 직접 입력해주세요.";
      } else if (!price) {
        fetchWarning =
          "상품명·이미지는 가져왔으나 가격 정보를 자동 추출하지 못했습니다. 가격을 확인 후 입력해주세요.";
      }
    }
  } catch {
    fetchWarning =
      "쿠팡 페이지 응답 지연 또는 차단으로 자동 조회에 실패했습니다. 딥링크는 정상 생성되며, 상품 정보를 직접 입력해주세요.";
  }

  return {
    productId,
    title,
    imageUrl,
    price,
    fetchWarning,
  };
}
