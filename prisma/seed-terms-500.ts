import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";
import { TERMS_BATCH_A } from "./data/terms-batch-a";
import { TERMS_BATCH_B } from "./data/terms-batch-b";
import { TERMS_BATCH_C } from "./data/terms-batch-c";
import { TERMS_BATCH_D } from "./data/terms-batch-d";
import { TERMS_BATCH_E } from "./data/terms-batch-e";
import { TERMS_BATCH_F } from "./data/terms-batch-f";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const CATEGORY_META: Record<string, { name: string; description: string; sortOrder: number }> = {
  intimacy: { name: "성관계 / 체위", description: "관계와 관련된 기본 용어와 표현", sortOrder: 1 },
  toys: { name: "성인용품", description: "용품 명칭, 소재, 사용 관련 용어", sortOrder: 2 },
  culture: { name: "성인업소 / 문화", description: "업소 형태 및 관련 은어 개념 풀이", sortOrder: 3 },
  slang: { name: "은어 / 신조어", description: "커뮤니티와 일상에서 쓰이는 성인 은어", sortOrder: 4 },
  "legal-ethics": { name: "법 · 윤리", description: "성인 인증, 동의, 디지털 성범죄 예방 등 법·윤리 용어", sortOrder: 5 },
  "health-safety": { name: "건강 · 안전", description: "피임, 성 건강, 위생 및 예방 의학 상식", sortOrder: 6 },
  "body-anatomy": { name: "신체 · 해부", description: "신체 구조와 생리적 반응에 대한 정확한 이해", sortOrder: 7 },
};

async function main() {
  const allItems = [
    ...TERMS_BATCH_A,
    ...TERMS_BATCH_B,
    ...TERMS_BATCH_C,
    ...TERMS_BATCH_D,
    ...TERMS_BATCH_E,
    ...TERMS_BATCH_F,
  ];

  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
  });
  const users = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
  });
  const authors = users.length > 0 ? users : admin ? [admin] : [];
  if (authors.length === 0) {
    throw new Error("No users found in DB. Run db:seed first.");
  }

  const existingCategories = await prisma.category.findMany({
    where: { targetType: CategoryTargetType.TERM },
  });
  const catMap = new Map(existingCategories.map((c) => [c.slug, c.id]));

  for (const [slug, meta] of Object.entries(CATEGORY_META)) {
    if (!catMap.has(slug)) {
      const created = await prisma.category.upsert({
        where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug } },
        update: {},
        create: {
          targetType: CategoryTargetType.TERM,
          slug,
          name: meta.name,
          description: meta.description,
          sortOrder: meta.sortOrder,
          isActive: true,
        },
      });
      catMap.set(slug, created.id);
    }
  }

  const existingTerms = await prisma.term.findMany({ select: { word: true } });
  const existingExact = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));
  const existingNorm = new Set(existingTerms.map((t) => normalizeWord(t.word)));

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < allItems.length; i++) {
    const item = allItems[i];
    const word = item.word.trim();
    const norm = normalizeWord(word);

    if (existingExact.has(word.toLowerCase()) || existingNorm.has(norm)) {
      skipped++;
      continue;
    }

    const categoryId = catMap.get(item.categorySlug);
    if (!categoryId) continue;

    const author = authors[i % authors.length];
    await prisma.term.create({
      data: {
        word,
        categoryId,
        summary: item.summary,
        description: item.description,
        example: item.example,
        status: ContentStatus.APPROVED,
        authorId: author.id,
        reviewerId: admin?.id ?? author.id,
        likeCount: Math.floor(Math.random() * 25) + 2,
        viewCount: Math.floor(Math.random() * 180) + 25,
        approvedAt: new Date(Date.now() - (allItems.length - i) * 300 * 1000),
      },
    });

    existingExact.add(word.toLowerCase());
    existingNorm.add(norm);
    inserted++;
  }

  const total = await prisma.term.count({ where: { status: ContentStatus.APPROVED } });
  console.log(`Batch candidates: ${allItems.length}, Inserted: ${inserted}, Skipped duplicates: ${skipped}, Total approved terms: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
