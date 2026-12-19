import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";
import { TERMS_CULTURE_100 } from "./data/terms-batch-culture-100";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  const users = await prisma.user.findMany({ where: { status: "ACTIVE" } });
  const authors = users.length > 0 ? users : admin ? [admin] : [];
  if (authors.length === 0) throw new Error("No users found");

  const cat = await prisma.category.findUnique({
    where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: "culture" } },
  });
  if (!cat) throw new Error("Category 'culture' not found");

  const existingTerms = await prisma.term.findMany({ select: { word: true } });
  const existingExact = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));
  const existingNorm = new Set(existingTerms.map((t) => normalizeWord(t.word)));

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < TERMS_CULTURE_100.length; i++) {
    const item = TERMS_CULTURE_100[i];
    const word = item.word.trim();
    const norm = normalizeWord(word);

    if (existingExact.has(word.toLowerCase()) || existingNorm.has(norm)) {
      skipped++;
      continue;
    }

    const author = authors[i % authors.length];
    await prisma.term.create({
      data: {
        word,
        categoryId: cat.id,
        summary: item.summary,
        description: item.description,
        example: item.example,
        status: ContentStatus.APPROVED,
        authorId: author.id,
        reviewerId: admin?.id ?? author.id,
        likeCount: Math.floor(Math.random() * 20) + 3,
        viewCount: Math.floor(Math.random() * 150) + 25,
        approvedAt: new Date(Date.now() - (TERMS_CULTURE_100.length - i) * 300 * 1000),
      },
    });

    existingExact.add(word.toLowerCase());
    existingNorm.add(norm);
    inserted++;
  }

  const total = await prisma.term.count({ where: { status: ContentStatus.APPROVED } });
  console.log(`Culture candidates: ${TERMS_CULTURE_100.length}, Inserted: ${inserted}, Skipped: ${skipped}, Total approved terms: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
