import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const TERMS = [
  {
    word: "구장 (업소 은어)",
    categorySlug: "culture",
    summary: "룸살롱·가라오케 등 유흥업소에서 술자리 이후 불법 성매매('2차')를 위해 이동하는 연계 숙박시설(모텔 등)을 뜻하는 은어",
    description:
      "원래 스포츠 경기장을 뜻하는 단어이지만, 유흥업계에서는 경찰 단속과 직접적 표현을 피하기 위해 성매매가 이루어지는 인근 또는 연계 모텔·호텔을 '구장'이라고 부릅니다. 성매매알선 등 행위의 처벌에 관한 법률상 업주, 알선자, 성매수자, 그리고 불법 영업을 방조한 숙박업주까지 처벌 대상이 됩니다.",
    example: "유흥업소 단속 기사에서 술자리 후 인근 모텔로 이동하는 상황을 은어로 구장에 간다고 표현한 사례가 보도되곤 해.",
  },
  {
    word: "야구장 (업소 은어)",
    categorySlug: "culture",
    summary: "'구장'에서 파생된 은어로, 유흥·성매매 알선 광고나 SNS 등에서 성매매가 이루어지는 숙박 공간·장소를 우회해 부르는 말",
    description:
      "검색 필터링과 단속 감시를 피하기 위해 '구장'이라는 은어를 변형해 스포츠 용어처럼 위장한 표현입니다. 일상적인 스포츠 경기장과 전혀 다른 의미로 쓰이는 불법 성매매 관련 은어이므로 문맥 구분이 필요합니다.",
    example: "온라인 은어 중에는 단속 키워드를 피하려고 야구장처럼 일상 단어로 바꿔 부르는 경우가 많아.",
  },
];

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Admin not found");

  const cat = await prisma.category.findUnique({
    where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: "culture" } },
  });
  if (!cat) throw new Error("Category 'culture' not found");

  const existingTerms = await prisma.term.findMany({ select: { word: true } });
  const existingExact = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));
  const existingNorm = new Set(existingTerms.map((t) => normalizeWord(t.word)));

  let inserted = 0;
  let skipped = 0;

  for (const item of TERMS) {
    const norm = normalizeWord(item.word);
    if (existingExact.has(item.word.toLowerCase()) || existingNorm.has(norm)) {
      console.log(`Skipped duplicate: ${item.word}`);
      skipped++;
      continue;
    }

    await prisma.term.create({
      data: {
        word: item.word,
        categoryId: cat.id,
        summary: item.summary,
        description: item.description,
        example: item.example,
        status: ContentStatus.APPROVED,
        authorId: admin.id,
        reviewerId: admin.id,
        likeCount: Math.floor(Math.random() * 14) + 2,
        viewCount: Math.floor(Math.random() * 110) + 25,
        approvedAt: new Date(),
      },
    });
    console.log(`Inserted: ${item.word}`);
    inserted++;
  }

  const total = await prisma.term.count({ where: { status: ContentStatus.APPROVED } });
  console.log(`Done -> Inserted: ${inserted}, Skipped: ${skipped}, Total approved terms: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
