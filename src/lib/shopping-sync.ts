import { prisma } from "./prisma";
import { getRemainingHourlyQuota, searchCoupangProducts } from "./coupang";
import { listShoppingCategories, upsertShoppingProduct } from "./shopping";

const SYNC_CONFIG_KEY = "shopping_sync_config";

export interface ShoppingSyncConfig {
  enabled: boolean;
  runHoursKst: number[];
  itemsPerCategory: number;
  lastRunAt: string | null;
  lastRunHourKey: string | null;
  lastRunSummary: string | null;
}

const DEFAULT_SYNC_CONFIG: ShoppingSyncConfig = {
  enabled: false,
  runHoursKst: [9, 21],
  itemsPerCategory: 5,
  lastRunAt: null,
  lastRunHourKey: null,
  lastRunSummary: null,
};

function getKstNowInfo(date: Date = new Date()): { hour: number; hourKey: string } {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  const h = kst.getUTCHours();
  return {
    hour: h,
    hourKey: `${y}-${m}-${d}-${String(h).padStart(2, "0")}`,
  };
}

export async function getShoppingSyncConfig(): Promise<ShoppingSyncConfig> {
  try {
    const row = await prisma.siteConfig.findUnique({ where: { key: SYNC_CONFIG_KEY } });
    if (!row) return { ...DEFAULT_SYNC_CONFIG };
    const parsed = JSON.parse(row.value) as Partial<ShoppingSyncConfig>;
    const hours = Array.isArray(parsed.runHoursKst)
      ? Array.from(
          new Set(
            parsed.runHoursKst
              .map((n) => Number(n))
              .filter((n) => Number.isInteger(n) && n >= 0 && n <= 23)
          )
        ).sort((a, b) => a - b)
      : DEFAULT_SYNC_CONFIG.runHoursKst;

    return {
      enabled: Boolean(parsed.enabled),
      runHoursKst: hours.length > 0 ? hours : DEFAULT_SYNC_CONFIG.runHoursKst,
      itemsPerCategory: Math.min(Math.max(1, Number(parsed.itemsPerCategory) || 5), 10),
      lastRunAt: typeof parsed.lastRunAt === "string" ? parsed.lastRunAt : null,
      lastRunHourKey: typeof parsed.lastRunHourKey === "string" ? parsed.lastRunHourKey : null,
      lastRunSummary: typeof parsed.lastRunSummary === "string" ? parsed.lastRunSummary : null,
    };
  } catch {
    return { ...DEFAULT_SYNC_CONFIG };
  }
}

export async function saveShoppingSyncConfig(
  partial: Partial<Pick<ShoppingSyncConfig, "enabled" | "runHoursKst" | "itemsPerCategory">>
): Promise<ShoppingSyncConfig> {
  const current = await getShoppingSyncConfig();
  const nextHours = Array.isArray(partial.runHoursKst)
    ? Array.from(
        new Set(
          partial.runHoursKst
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 0 && n <= 23)
        )
      ).sort((a, b) => a - b)
    : current.runHoursKst;

  const next: ShoppingSyncConfig = {
    ...current,
    enabled: typeof partial.enabled === "boolean" ? partial.enabled : current.enabled,
    runHoursKst: nextHours.length > 0 ? nextHours : current.runHoursKst,
    itemsPerCategory:
      partial.itemsPerCategory !== undefined
        ? Math.min(Math.max(1, Number(partial.itemsPerCategory) || 5), 10)
        : current.itemsPerCategory,
  };

  await prisma.siteConfig.upsert({
    where: { key: SYNC_CONFIG_KEY },
    update: { value: JSON.stringify(next) },
    create: { key: SYNC_CONFIG_KEY, value: JSON.stringify(next) },
  });

  return next;
}

export interface ShoppingSyncResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  importedCount: number;
  searchedCategories: number;
  errors: string[];
  config: ShoppingSyncConfig;
  searchQuota: { limit: number; used: number; remaining: number };
}

export async function runShoppingSync(force = false): Promise<ShoppingSyncResult> {
  const config = await getShoppingSyncConfig();
  const { hour, hourKey } = getKstNowInfo();

  if (!force) {
    if (!config.enabled) {
      return {
        ok: true,
        skipped: true,
        reason: "스케줄러가 비활성화(OFF) 상태입니다.",
        importedCount: 0,
        searchedCategories: 0,
        errors: [],
        config,
        searchQuota: await getRemainingHourlyQuota("search"),
      };
    }
    if (!config.runHoursKst.includes(hour)) {
      return {
        ok: true,
        skipped: true,
        reason: `현재 KST ${hour}시는 설정된 실행 시간이 아닙니다.`,
        importedCount: 0,
        searchedCategories: 0,
        errors: [],
        config,
        searchQuota: await getRemainingHourlyQuota("search"),
      };
    }
    if (config.lastRunHourKey === hourKey) {
      return {
        ok: true,
        skipped: true,
        reason: `KST ${hourKey} 시간대에 이미 실행되었습니다.`,
        importedCount: 0,
        searchedCategories: 0,
        errors: [],
        config,
        searchQuota: await getRemainingHourlyQuota("search"),
      };
    }
  }

  const categories = (await listShoppingCategories(true)).filter(
    (c) => c.keywords && c.keywords.split(",").some((k) => k.trim().length > 0)
  );

  let importedCount = 0;
  let searchedCategories = 0;
  const errors: string[] = [];

  for (const cat of categories) {
    const quota = await getRemainingHourlyQuota("search");
    if (quota.remaining <= 0) {
      errors.push("시간당 Search API 호출 제한(10회)에 도달해 나머지 카테고리는 건너뛰었습니다.");
      break;
    }

    const keywords = cat.keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    if (keywords.length === 0) continue;

    // Pick one keyword per category rotating by hour so each run brings fresh variety
    const pickedKeyword = keywords[hour % keywords.length];

    try {
      const { products } = await searchCoupangProducts(pickedKeyword, config.itemsPerCategory);
      searchedCategories++;
      for (const p of products) {
        if (!p.productId || !p.productUrl || !p.productName) continue;
        await upsertShoppingProduct({
          externalProductId: p.productId,
          categoryId: cat.id,
          title: p.productName,
          price: p.productPrice,
          imageUrl: p.productImage,
          affiliateUrl: p.productUrl,
          isRocket: p.isRocket,
          isFreeShipping: p.isFreeShipping,
          isVisible: true,
          sourceKeyword: pickedKeyword,
        });
        importedCount++;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "알 수 없는 오류";
      errors.push(`[${cat.name}/${pickedKeyword}] ${msg}`);
    }
  }

  const summary =
    errors.length > 0
      ? `카테고리 ${searchedCategories}개 수집 · 상품 ${importedCount}개 반영 (경고 ${errors.length}건)`
      : `카테고리 ${searchedCategories}개 수집 · 상품 ${importedCount}개 반영 완료`;

  const updatedConfig: ShoppingSyncConfig = {
    ...config,
    lastRunAt: new Date().toISOString(),
    lastRunHourKey: hourKey,
    lastRunSummary: summary,
  };

  await prisma.siteConfig.upsert({
    where: { key: SYNC_CONFIG_KEY },
    update: { value: JSON.stringify(updatedConfig) },
    create: { key: SYNC_CONFIG_KEY, value: JSON.stringify(updatedConfig) },
  });

  return {
    ok: errors.length === 0 || importedCount > 0,
    importedCount,
    searchedCategories,
    errors,
    config: updatedConfig,
    searchQuota: await getRemainingHourlyQuota("search"),
  };
}
