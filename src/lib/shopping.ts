import crypto from "crypto";
import { prisma } from "./prisma";

export interface ShoppingCategoryRow {
  id: string;
  name: string;
  slug: string;
  keywords: string;
  sortOrder: number;
  isActive: boolean;
}

export type ShoppingPlatform = "coupang" | "aliexpress";

export interface ShoppingProductRow {
  id: string;
  externalProductId: string;
  platform: ShoppingPlatform;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  title: string;
  price: number;
  imageUrl: string;
  affiliateUrl: string;
  originUrl: string;
  isRocket: boolean;
  isFreeShipping: boolean;
  isDeal: boolean;
  isPinned: boolean;
  isVisible: boolean;
  sortOrder: number;
  clickCount: number;
  sourceKeyword: string | null;
  createdAt: string;
  updatedAt: string;
}

export function detectShoppingPlatform(url: string, explicit?: string): ShoppingPlatform {
  if (explicit === "aliexpress" || explicit === "coupang") {
    return explicit;
  }
  const lower = (url || "").toLowerCase();
  if (
    lower.includes("aliexpress.") ||
    lower.includes("s.click.aliexpress.") ||
    lower.includes("ali.ski") ||
    lower.includes("a.aliexpress.")
  ) {
    return "aliexpress";
  }
  return "coupang";
}

const DEFAULT_CATEGORIES = [
  { name: "피임 · 안전 · 위생", slug: "safety", keywords: "콘돔,수용성 윤활젤,여성청결제,남성청결제", sortOrder: 1 },
  { name: "활력 · 영양제", slug: "vitality", keywords: "아르기닌,마카,아연,밀크씨슬", sortOrder: 2 },
  { name: "데이트 · 무드", slug: "mood", keywords: "남자 향수,무드등,캔들,와인용품", sortOrder: 3 },
  { name: "그루밍 · 바디케어", slug: "grooming", keywords: "바디워시,제모기,구강청결제", sortOrder: 4 },
  { name: "마사지 · 릴렉스", slug: "relax", keywords: "마사지건,바디오일,입욕제", sortOrder: 5 },
  { name: "수면 · 숙취 · 일상", slug: "life", keywords: "숙취해소제,수면안대,경추베개", sortOrder: 6 },
];

let tablesReadyPromise: Promise<void> | null = null;

export async function ensureShoppingTables(): Promise<void> {
  if (!tablesReadyPromise) {
    tablesReadyPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS shopping_categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          keywords TEXT NOT NULL DEFAULT '',
          sort_order INT NOT NULL DEFAULT 0,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS shopping_products (
          id TEXT PRIMARY KEY,
          external_product_id TEXT NOT NULL UNIQUE,
          category_id TEXT NOT NULL REFERENCES shopping_categories(id) ON DELETE RESTRICT,
          title TEXT NOT NULL,
          price INT NOT NULL DEFAULT 0,
          image_url TEXT NOT NULL DEFAULT '',
          affiliate_url TEXT NOT NULL,
          origin_url TEXT NOT NULL DEFAULT '',
          is_rocket BOOLEAN NOT NULL DEFAULT FALSE,
          is_free_shipping BOOLEAN NOT NULL DEFAULT FALSE,
          is_deal BOOLEAN NOT NULL DEFAULT FALSE,
          is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
          is_visible BOOLEAN NOT NULL DEFAULT TRUE,
          click_count INT NOT NULL DEFAULT 0,
          source_keyword TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      await prisma.$executeRawUnsafe(`
        ALTER TABLE shopping_products
        ADD COLUMN IF NOT EXISTS platform TEXT NOT NULL DEFAULT 'coupang'
      `);

      await prisma.$executeRawUnsafe(`
        ALTER TABLE shopping_products
        ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0
      `);

      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_shopping_products_visible_cat
        ON shopping_products (is_visible, category_id, is_pinned DESC, is_deal DESC, created_at DESC)
      `);

      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_shopping_products_sort_order
        ON shopping_products (is_visible, is_pinned DESC, sort_order ASC, is_deal DESC, created_at DESC)
      `);

      const countRows = await prisma.$queryRawUnsafe<Array<{ cnt: bigint }>>(
        `SELECT COUNT(*)::bigint AS cnt FROM shopping_categories`
      );
      const count = Number(countRows[0]?.cnt ?? 0);
      if (count === 0) {
        for (const cat of DEFAULT_CATEGORIES) {
          const id = `scat_${crypto.randomBytes(8).toString("hex")}`;
          await prisma.$executeRaw`
            INSERT INTO shopping_categories (id, name, slug, keywords, sort_order, is_active)
            VALUES (${id}, ${cat.name}, ${cat.slug}, ${cat.keywords}, ${cat.sortOrder}, TRUE)
            ON CONFLICT (slug) DO NOTHING
          `;
        }
      }
    })().catch((err) => {
      tablesReadyPromise = null;
      throw err;
    });
  }
  return tablesReadyPromise;
}

export async function listShoppingCategories(onlyActive = false): Promise<ShoppingCategoryRow[]> {
  await ensureShoppingTables();
  const rows = onlyActive
    ? await prisma.$queryRaw<
        Array<{
          id: string;
          name: string;
          slug: string;
          keywords: string;
          sort_order: number;
          is_active: boolean;
        }>
      >`
        SELECT id, name, slug, keywords, sort_order, is_active
        FROM shopping_categories
        WHERE is_active = TRUE
        ORDER BY sort_order ASC, created_at ASC
      `
    : await prisma.$queryRaw<
        Array<{
          id: string;
          name: string;
          slug: string;
          keywords: string;
          sort_order: number;
          is_active: boolean;
        }>
      >`
        SELECT id, name, slug, keywords, sort_order, is_active
        FROM shopping_categories
        ORDER BY sort_order ASC, created_at ASC
      `;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    keywords: r.keywords,
    sortOrder: Number(r.sort_order),
    isActive: Boolean(r.is_active),
  }));
}

type RawProductRow = {
  id: string;
  external_product_id: string;
  platform: string | null;
  category_id: string;
  category_name: string;
  category_slug: string;
  title: string;
  price: number;
  image_url: string;
  affiliate_url: string;
  origin_url: string;
  is_rocket: boolean;
  is_free_shipping: boolean;
  is_deal: boolean;
  is_pinned: boolean;
  is_visible: boolean;
  sort_order: number | null;
  click_count: number;
  source_keyword: string | null;
  created_at: Date;
  updated_at: Date;
};

function mapProduct(r: RawProductRow): ShoppingProductRow {
  return {
    id: r.id,
    externalProductId: r.external_product_id,
    platform: detectShoppingPlatform(r.affiliate_url, r.platform ?? undefined),
    categoryId: r.category_id,
    categoryName: r.category_name,
    categorySlug: r.category_slug,
    title: r.title,
    price: Number(r.price) || 0,
    imageUrl: r.image_url,
    affiliateUrl: r.affiliate_url,
    originUrl: r.origin_url,
    isRocket: Boolean(r.is_rocket),
    isFreeShipping: Boolean(r.is_free_shipping),
    isDeal: Boolean(r.is_deal),
    isPinned: Boolean(r.is_pinned),
    isVisible: Boolean(r.is_visible),
    sortOrder: Number(r.sort_order) || 0,
    clickCount: Number(r.click_count) || 0,
    sourceKeyword: r.source_keyword,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
  };
}

export async function listShoppingProducts(options: {
  onlyVisible?: boolean;
  categorySlug?: string;
  platform?: ShoppingPlatform;
  onlyDeals?: boolean;
  onlyRocket?: boolean;
  q?: string;
  sort?: "recommended" | "popular" | "price_asc" | "price_desc" | "latest";
  limit?: number;
} = {}): Promise<ShoppingProductRow[]> {
  await ensureShoppingTables();

  const whereClauses: string[] = [];
  const params: unknown[] = [];

  if (options.onlyVisible) {
    whereClauses.push(`p.is_visible = TRUE AND c.is_active = TRUE`);
  }
  if (options.categorySlug && options.categorySlug !== "all") {
    params.push(options.categorySlug);
    whereClauses.push(`c.slug = $${params.length}`);
  }
  if (options.platform) {
    params.push(options.platform);
    whereClauses.push(`p.platform = $${params.length}`);
  }
  if (options.onlyDeals) {
    whereClauses.push(`p.is_deal = TRUE`);
  }
  if (options.onlyRocket) {
    whereClauses.push(`p.is_rocket = TRUE`);
  }
  if (options.q && options.q.trim()) {
    params.push(`%${options.q.trim()}%`);
    whereClauses.push(`(p.title ILIKE $${params.length} OR c.name ILIKE $${params.length})`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  let orderSql = `ORDER BY p.is_pinned DESC, p.sort_order ASC, p.is_deal DESC, p.created_at DESC`;
  switch (options.sort) {
    case "popular":
      orderSql = `ORDER BY p.click_count DESC, p.is_pinned DESC, p.sort_order ASC, p.created_at DESC`;
      break;
    case "price_asc":
      orderSql = `ORDER BY p.price ASC, p.sort_order ASC, p.created_at DESC`;
      break;
    case "price_desc":
      orderSql = `ORDER BY p.price DESC, p.sort_order ASC, p.created_at DESC`;
      break;
    case "latest":
      orderSql = `ORDER BY p.created_at DESC`;
      break;
  }

  const limit = Math.min(Math.max(1, options.limit ?? 200), 500);
  const rows = await prisma.$queryRawUnsafe<RawProductRow[]>(
    `
      SELECT
        p.id,
        p.external_product_id,
        p.platform,
        p.category_id,
        c.name AS category_name,
        c.slug AS category_slug,
        p.title,
        p.price,
        p.image_url,
        p.affiliate_url,
        p.origin_url,
        p.is_rocket,
        p.is_free_shipping,
        p.is_deal,
        p.is_pinned,
        p.is_visible,
        p.sort_order,
        p.click_count,
        p.source_keyword,
        p.created_at,
        p.updated_at
      FROM shopping_products p
      JOIN shopping_categories c ON c.id = p.category_id
      ${whereSql}
      ${orderSql}
      LIMIT ${limit}
    `,
    ...params
  );

  return rows.map(mapProduct);
}

export async function upsertShoppingProduct(input: {
  externalProductId: string;
  platform?: ShoppingPlatform;
  categoryId: string;
  title: string;
  price: number;
  imageUrl: string;
  affiliateUrl: string;
  originUrl?: string;
  isRocket?: boolean;
  isFreeShipping?: boolean;
  isDeal?: boolean;
  isPinned?: boolean;
  isVisible?: boolean;
  sortOrder?: number;
  sourceKeyword?: string | null;
}): Promise<ShoppingProductRow> {
  await ensureShoppingTables();
  const id = `sprd_${crypto.randomBytes(8).toString("hex")}`;
  const extId = input.externalProductId.trim();
  const title = input.title.trim();
  const price = Math.max(0, Math.round(Number(input.price) || 0));
  const imageUrl = input.imageUrl.trim();
  const affiliateUrl = input.affiliateUrl.trim();
  const platform = detectShoppingPlatform(affiliateUrl, input.platform);
  const originUrl = (input.originUrl ?? "").trim();
  const isRocket = platform === "coupang" ? Boolean(input.isRocket) : false;
  const isFreeShipping = Boolean(input.isFreeShipping);
  const isDeal = Boolean(input.isDeal);
  const isPinned = Boolean(input.isPinned);
  const isVisible = input.isVisible !== false;
  const hasExplicitSort = typeof input.sortOrder === "number" && Number.isFinite(input.sortOrder);
  const sortOrder = hasExplicitSort ? Math.round(input.sortOrder as number) : 0;
  const sourceKeyword = input.sourceKeyword ?? null;

  await prisma.$executeRaw`
    INSERT INTO shopping_products (
      id, external_product_id, platform, category_id, title, price, image_url,
      affiliate_url, origin_url, is_rocket, is_free_shipping, is_deal,
      is_pinned, is_visible, sort_order, source_keyword
    )
    VALUES (
      ${id}, ${extId}, ${platform}, ${input.categoryId}, ${title}, ${price}, ${imageUrl},
      ${affiliateUrl}, ${originUrl}, ${isRocket}, ${isFreeShipping}, ${isDeal},
      ${isPinned}, ${isVisible}, ${sortOrder}, ${sourceKeyword}
    )
    ON CONFLICT (external_product_id) DO UPDATE SET
      platform = EXCLUDED.platform,
      category_id = EXCLUDED.category_id,
      title = EXCLUDED.title,
      price = EXCLUDED.price,
      image_url = CASE WHEN EXCLUDED.image_url <> '' THEN EXCLUDED.image_url ELSE shopping_products.image_url END,
      affiliate_url = EXCLUDED.affiliate_url,
      origin_url = CASE WHEN EXCLUDED.origin_url <> '' THEN EXCLUDED.origin_url ELSE shopping_products.origin_url END,
      is_rocket = EXCLUDED.is_rocket,
      is_free_shipping = EXCLUDED.is_free_shipping,
      is_deal = EXCLUDED.is_deal,
      is_pinned = EXCLUDED.is_pinned,
      is_visible = EXCLUDED.is_visible,
      sort_order = CASE WHEN ${hasExplicitSort} THEN EXCLUDED.sort_order ELSE shopping_products.sort_order END,
      source_keyword = COALESCE(EXCLUDED.source_keyword, shopping_products.source_keyword),
      updated_at = NOW()
  `;

  const rows = await prisma.$queryRaw<RawProductRow[]>`
    SELECT
      p.id, p.external_product_id, p.platform, p.category_id,
      c.name AS category_name, c.slug AS category_slug,
      p.title, p.price, p.image_url, p.affiliate_url, p.origin_url,
      p.is_rocket, p.is_free_shipping, p.is_deal, p.is_pinned, p.is_visible,
      p.sort_order, p.click_count, p.source_keyword, p.created_at, p.updated_at
    FROM shopping_products p
    JOIN shopping_categories c ON c.id = p.category_id
    WHERE p.external_product_id = ${extId}
    LIMIT 1
  `;

  return mapProduct(rows[0]);
}

export async function reorderShoppingProducts(orderedIds: string[]): Promise<void> {
  await ensureShoppingTables();
  const cleanIds = Array.from(new Set(orderedIds.map((id) => id.trim()).filter(Boolean)));
  if (cleanIds.length === 0) return;

  await prisma.$transaction(
    cleanIds.map((id, idx) =>
      prisma.$executeRaw`
        UPDATE shopping_products
        SET sort_order = ${idx + 1}, updated_at = NOW()
        WHERE id = ${id}
      `
    )
  );
}

export async function recordShoppingProductClick(productId: string): Promise<string | null> {
  await ensureShoppingTables();
  const rows = await prisma.$queryRaw<Array<{ affiliate_url: string }>>`
    UPDATE shopping_products
    SET click_count = click_count + 1, updated_at = NOW()
    WHERE id = ${productId}
    RETURNING affiliate_url
  `;
  return rows[0]?.affiliate_url ?? null;
}
