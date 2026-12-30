import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { detectShoppingPlatform } from "@/lib/shopping";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function decodeEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/\s+/g, " ")
    .trim();
}

function extractMetaTag(html: string, names: string[]): string {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
        "i"
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
        "i"
      ),
    ];
    for (const re of patterns) {
      const m = html.match(re);
      if (m?.[1]) return decodeEntities(m[1]);
    }
  }
  return "";
}

function normalizeUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  if (s.startsWith("//")) return `https:${s}`;
  return s;
}

function isBlockedTitle(title: string): boolean {
  const lower = title.toLowerCase().trim();
  if (!lower) return false;
  return (
    lower === "access denied" ||
    lower.includes("access denied") ||
    lower.includes("403 forbidden") ||
    lower.includes("just a moment") ||
    lower.includes("attention required") ||
    lower.includes("robot check") ||
    lower.includes("captcha") ||
    lower.includes("security verification") ||
    lower.includes("차단") ||
    lower.includes("접근이 거부")
  );
}

function cleanTitle(raw: string): string {
  const cleaned = raw
    .replace(/\s*[-|:]\s*AliExpress.*$/i, "")
    .replace(/\s*[-|:]\s*알리익스프레스.*$/i, "")
    .replace(/\s*[-|:]\s*쿠팡!?\s*$/i, "")
    .replace(/\s*[-|:]\s*Coupang\s*$/i, "")
    .replace(/^\d+[\d,]*원\s*/, "")
    .trim();
  return isBlockedTitle(cleaned) ? "" : cleaned;
}

function parsePriceNumber(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function extractAliProductId(url: string): string | null {
  const m = url.match(/\/item\/(\d+)\.html/i) || url.match(/itemId=(\d+)/i);
  return m?.[1] ? `ali_${m[1]}` : null;
}

function extractCoupangProductId(url: string): string | null {
  const m = url.match(/\/products\/(\d+)/i) || url.match(/pageValue=(\d+)/i);
  return m?.[1] ? m[1] : null;
}

async function fetchWithRedirects(startUrl: string): Promise<{ finalUrl: string; html: string }> {
  let currentUrl = startUrl;
  let lastHtml = "";

  for (let i = 0; i < 6; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let res: Response;
    try {
      res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
        },
      });
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) break;
      currentUrl = new URL(loc, currentUrl).toString();
      continue;
    }

    const text = await res.text();
    lastHtml = text;

    // Check JS/meta refresh redirects common on tracking links
    const metaRefresh = text.match(
      /<meta[^>]+http-equiv=["']refresh["'][^>]+content=["'][^;]*;\s*url=([^"']+)["']/i
    );
    if (metaRefresh?.[1]) {
      try {
        const nextUrl = new URL(decodeEntities(metaRefresh[1]), currentUrl).toString();
        if (nextUrl !== currentUrl) {
          currentUrl = nextUrl;
          continue;
        }
      } catch {
        // ignore invalid redirect
      }
    }
    break;
  }

  return { finalUrl: currentUrl, html: lastHtml };
}

function extractPriceFromHtml(html: string, platform: "coupang" | "aliexpress"): number {
  const metaPrice = extractMetaTag(html, [
    "product:price:amount",
    "og:price:amount",
    "twitter:data1",
  ]);
  const currency = extractMetaTag(html, ["product:price:currency", "og:price:currency"]);
  if (metaPrice && (!currency || /KRW|₩|원/i.test(currency) || /₩|원/.test(metaPrice))) {
    const p = parsePriceNumber(metaPrice);
    if (p > 0) return p;
  }

  // JSON-LD offers
  const ldBlocks = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const block of ldBlocks) {
    const inner = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      const parsed = JSON.parse(inner);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of list) {
        const offers = item?.offers;
        if (!offers) continue;
        const curr = String(offers.priceCurrency || "");
        if (curr && curr.toUpperCase() !== "KRW") continue;
        const price = offers.lowPrice ?? offers.price;
        if (price !== undefined) {
          const p = parsePriceNumber(String(price));
          if (p > 0) return p;
        }
      }
    } catch {
      // ignore invalid JSON-LD
    }
  }

  if (platform === "aliexpress") {
    const aliPatterns = [
      /"formatedActivityPrice"\s*:\s*"([^"]+)"/,
      /"formatedPrice"\s*:\s*"([^"]+)"/,
      /"minActivityAmount"\s*:\s*\{[^}]*"value"\s*:\s*([\d.]+)/,
      /"salePrice"\s*:\s*\{[^}]*"minPrice"\s*:\s*([\d.]+)/,
    ];
    for (const re of aliPatterns) {
      const m = html.match(re);
      if (m?.[1] && (/₩|KRW|원/.test(m[1]) || !/US\s*\$|\$/.test(m[1]))) {
        const p = parsePriceNumber(m[1]);
        if (p >= 100) return p;
      }
    }
  } else {
    const coupangPatterns = [
      /"total-price"[^>]*>[\s\S]{0,120}?<strong>([\d,]+)<\/strong>/i,
      /"salePrice"\s*:\s*(\d+)/,
    ];
    for (const re of coupangPatterns) {
      const m = html.match(re);
      if (m?.[1]) {
        const p = parsePriceNumber(m[1]);
        if (p > 0) return p;
      }
    }
  }

  return 0;
}

function extractImageFromHtml(html: string): string {
  const ogImg = extractMetaTag(html, ["og:image", "twitter:image", "twitter:image:src"]);
  if (ogImg) return normalizeUrl(ogImg);

  const ldMatch = html.match(/"image"\s*:\s*(?:\[\s*)?"(https?:\/\/[^"]+)"/i);
  if (ldMatch?.[1]) return normalizeUrl(ldMatch[1]);

  const aliImgMatch = html.match(
    /"imagePathList"\s*:\s*\[\s*"((?:https?:)?\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i
  );
  if (aliImgMatch?.[1]) return normalizeUrl(aliImgMatch[1]);

  const cdnMatch = html.match(
    /https?:\/\/(?:ae01\.alicdn\.com|thumbnail\d*\.coupangcdn\.com)\/[^"'\s<>)]+/i
  );
  if (cdnMatch?.[0]) return normalizeUrl(cdnMatch[0]);

  return "";
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const rawUrl = String(body.url ?? "").trim();
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
      return NextResponse.json(
        { error: "올바른 트래킹 링크(http/https URL)를 입력해주세요." },
        { status: 400 }
      );
    }

    const { finalUrl, html } = await fetchWithRedirects(rawUrl);
    const platform = detectShoppingPlatform(
      `${rawUrl} ${finalUrl}`,
      typeof body.platform === "string" ? body.platform : undefined
    );

    const rawTitle =
      extractMetaTag(html, ["og:title", "twitter:title"]) ||
      decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
    const wasBlocked = isBlockedTitle(rawTitle);
    const title = cleanTitle(rawTitle);
    const imageUrl = wasBlocked ? "" : extractImageFromHtml(html);
    const price = wasBlocked ? 0 : extractPriceFromHtml(html, platform);
    const externalProductId =
      platform === "aliexpress"
        ? extractAliProductId(finalUrl) || extractAliProductId(rawUrl)
        : extractCoupangProductId(finalUrl) || extractCoupangProductId(rawUrl);

    const warnings: string[] = [];
    if (!title) warnings.push("상품명");
    if (!imageUrl) warnings.push("이미지");
    if (!price) warnings.push("가격");

    const fetchWarning = wasBlocked
      ? platform === "coupang"
        ? "쿠팡이 서버의 직접 접속을 차단(Access Denied)했습니다. 아래 '키워드 검색으로 상품 일괄 추가(쿠팡 공식 API)'를 사용하거나, 상품명·이미지·가격을 직접 입력해주세요."
        : "쇼핑몰이 서버의 직접 접속을 차단했습니다. 상품명·이미지·가격을 직접 입력해주세요."
      : warnings.length > 0
        ? `자동으로 가져오지 못한 항목(${warnings.join(", ")})은 직접 입력하거나 수정해주세요. (쇼핑몰 봇 차단 시 일부 항목이 비어 있을 수 있습니다.)`
        : "";

    return NextResponse.json({
      ok: true,
      platform,
      affiliateUrl: rawUrl,
      originUrl: finalUrl,
      externalProductId,
      title,
      imageUrl,
      price,
      fetchWarning,
    });
  } catch (error) {
    console.error("Fetch tracking link meta error:", error);
    return NextResponse.json(
      {
        error:
          "트래킹 링크에서 상품 정보를 가져오지 못했습니다. 상품명/이미지/가격을 직접 입력해주세요.",
      },
      { status: 500 }
    );
  }
}
