import crypto from "crypto";
import { prisma } from "./prisma";

export interface GuideCategoryRow {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  postCount?: number;
}

export const DEFAULT_GUIDE_CATEGORIES = [
  { name: "건강 · 의학", slug: "health", sortOrder: 1 },
  { name: "관계 · 테크닉", slug: "intimacy", sortOrder: 2 },
  { name: "연애 · 심리 · 대화", slug: "dating", sortOrder: 3 },
  { name: "아이템 · 라이프", slug: "items", sortOrder: 4 },
  { name: "재테크 · 경제", slug: "finance", sortOrder: 5 },
  { name: "공지 · 안내", slug: "notice", sortOrder: 6 },
];

let guideCatTablesPromise: Promise<void> | null = null;

export function makeGuideCategorySlug(rawSlug: string, fallbackName: string): string {
  const fromSlug = rawSlug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (fromSlug) return fromSlug.slice(0, 40);

  const fromName = fallbackName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (fromName) return fromName.slice(0, 40);

  return `cat-${crypto.randomBytes(3).toString("hex")}`;
}

export async function ensureGuideCategoryTables(): Promise<void> {
  if (!guideCatTablesPromise) {
    guideCatTablesPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS guide_categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          sort_order INT NOT NULL DEFAULT 0,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      await prisma.$executeRawUnsafe(`
        ALTER TABLE guide_posts
        ADD COLUMN IF NOT EXISTS category_id TEXT
      `);

      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_guide_posts_category_id
        ON guide_posts (category_id)
      `);

      const countRows = await prisma.$queryRawUnsafe<Array<{ cnt: bigint }>>(
        `SELECT COUNT(*)::bigint AS cnt FROM guide_categories`
      );
      if (Number(countRows[0]?.cnt ?? 0) === 0) {
        for (const cat of DEFAULT_GUIDE_CATEGORIES) {
          const id = `gcat_${cat.slug}`;
          await prisma.$executeRaw`
            INSERT INTO guide_categories (id, name, slug, sort_order, is_active)
            VALUES (${id}, ${cat.name}, ${cat.slug}, ${cat.sortOrder}, TRUE)
            ON CONFLICT (slug) DO NOTHING
          `;
        }
      }
    })().catch((err) => {
      guideCatTablesPromise = null;
      throw err;
    });
  }
  return guideCatTablesPromise;
}

export async function listGuideCategories(options: {
  onlyActive?: boolean;
  onlyVisibleCounts?: boolean;
} = {}): Promise<GuideCategoryRow[]> {
  await ensureGuideCategoryTables();

  const whereCat = options.onlyActive ? "WHERE c.is_active = TRUE" : "";
  const countCond = options.onlyVisibleCounts
    ? "COUNT(p.id) FILTER (WHERE p.is_visible = TRUE)::int"
    : "COUNT(p.id)::int";

  const rows = await prisma.$queryRawUnsafe<
    Array<{
      id: string;
      name: string;
      slug: string;
      sort_order: number;
      is_active: boolean;
      post_count: number;
    }>
  >(`
    SELECT
      c.id,
      c.name,
      c.slug,
      c.sort_order,
      c.is_active,
      ${countCond} AS post_count
    FROM guide_categories c
    LEFT JOIN guide_posts p ON p.category_id = c.id
    ${whereCat}
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.created_at ASC
  `);

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    sortOrder: Number(r.sort_order) || 0,
    isActive: Boolean(r.is_active),
    postCount: Number(r.post_count) || 0,
  }));
}

export async function getGuidePostCategoryIdMap(): Promise<Map<string, string>> {
  await ensureGuideCategoryTables();
  const rows = await prisma.$queryRawUnsafe<Array<{ id: string; category_id: string | null }>>(
    `SELECT id, category_id FROM guide_posts WHERE category_id IS NOT NULL`
  );
  const map = new Map<string, string>();
  for (const r of rows) {
    if (r.category_id) map.set(r.id, r.category_id);
  }
  return map;
}

export async function getGuidePostIdsByCategoryId(categoryId: string): Promise<string[]> {
  await ensureGuideCategoryTables();
  const rows = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM guide_posts WHERE category_id = ${categoryId}
  `;
  return rows.map((r) => r.id);
}

export async function setGuidePostCategory(
  postId: string,
  categoryId: string | null
): Promise<void> {
  await ensureGuideCategoryTables();
  const val = categoryId && categoryId.trim() ? categoryId.trim() : null;
  await prisma.$executeRaw`
    UPDATE guide_posts
    SET category_id = ${val}
    WHERE id = ${postId}
  `;
}
