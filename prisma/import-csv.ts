import fs from "fs";
import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n") {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const CATEGORY_MAP: Record<string, { slug: string; name: string; description: string; sortOrder: number }> = {
  "성관계·체위": { slug: "intimacy", name: "성관계 / 체위", description: "관계와 관련된 기본 용어와 표현", sortOrder: 1 },
  "성인용품": { slug: "toys", name: "성인용품", description: "용품 명칭, 소재, 사용 관련 용어", sortOrder: 2 },
  "성인업소·문화": { slug: "culture", name: "성인업소 / 문화", description: "업소 형태 및 관련 은어 개념 풀이", sortOrder: 3 },
  "은어·신조어": { slug: "slang", name: "은어 / 신조어", description: "커뮤니티와 일상에서 쓰이는 성인 은어", sortOrder: 4 },
  "법·윤리": { slug: "legal-ethics", name: "법 · 윤리", description: "성인 인증, 동의, 디지털 성범죄 예방 등 법·윤리 용어", sortOrder: 5 },
  "건강·안전": { slug: "health-safety", name: "건강 · 안전", description: "피임, 성 건강, 위생 및 예방 의학 상식", sortOrder: 6 },
  "신체·해부": { slug: "body-anatomy", name: "신체 · 해부", description: "신체 구조와 생리적 반응에 대한 정확한 이해", sortOrder: 7 },
};

async function main() {
  const csvPath = process.argv[2];
  if (!csvPath) {
    throw new Error("CSV file path argument is required.");
  }

  const raw = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "");
  const rows = parseCsv(raw);
  const dataRows = rows.slice(1); // skip header

  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
  });
  const users = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
  });

  if (!admin && users.length === 0) {
    throw new Error("No users found in DB. Run db:seed first.");
  }
  const authors = users.length > 0 ? users : [admin!];

  const existingCategories = await prisma.category.findMany({
    where: { targetType: CategoryTargetType.TERM },
  });
  const catBySlug = new Map(existingCategories.map((c) => [c.slug, c.id]));

  const existingTerms = await prisma.term.findMany({ select: { word: true } });
  const existingNormSet = new Set(existingTerms.map((t) => normalizeWord(t.word)));
  const existingExactSet = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < dataRows.length; i++) {
    const [wordRaw, catRaw, summaryRaw, descRaw, exampleRaw] = dataRows[i];
    const word = (wordRaw ?? "").trim();
    const catName = (catRaw ?? "").trim();
    const summary = (summaryRaw ?? "").trim();
    const description = (descRaw ?? "").trim();
    const example = (exampleRaw ?? "").trim() || null;

    if (!word || !summary || !description) continue;

    const norm = normalizeWord(word);
    if (existingExactSet.has(word.toLowerCase()) || existingNormSet.has(norm)) {
      skipped++;
      continue;
    }

    const mapped = CATEGORY_MAP[catName] ?? {
      slug: `cat-${Buffer.from(catName).toString("hex").slice(0, 8)}`,
      name: catName || "기타",
      description: `${catName} 관련 용어`,
      sortOrder: 99,
    };

    let categoryId = catBySlug.get(mapped.slug);
    if (!categoryId) {
      const createdCat = await prisma.category.upsert({
        where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: mapped.slug } },
        update: {},
        create: {
          targetType: CategoryTargetType.TERM,
          slug: mapped.slug,
          name: mapped.name,
          description: mapped.description,
          sortOrder: mapped.sortOrder,
          isActive: true,
        },
      });
      categoryId = createdCat.id;
      catBySlug.set(mapped.slug, categoryId);
    }

    const author = authors[i % authors.length];
    await prisma.term.create({
      data: {
        word,
        categoryId,
        summary,
        description,
        example,
        status: ContentStatus.APPROVED,
        authorId: author.id,
        reviewerId: admin?.id ?? author.id,
        likeCount: Math.floor(Math.random() * 15) + 3,
        viewCount: Math.floor(Math.random() * 120) + 30,
        approvedAt: new Date(Date.now() - (dataRows.length - i) * 600 * 1000),
      },
    });

    existingNormSet.add(norm);
    existingExactSet.add(word.toLowerCase());
    inserted++;
  }

  const total = await prisma.term.count({ where: { status: ContentStatus.APPROVED } });
  console.log(`CSV rows: ${dataRows.length}, Inserted: ${inserted}, Skipped duplicates: ${skipped}, Total approved terms: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
