import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Admin not found");

  const categories = await prisma.category.findMany({
    where: { targetType: CategoryTargetType.TERM },
  });
  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  const terms = [
    {
      word: "588 (청량리 588)",
      categorySlug: "culture",
      summary: "과거 서울 동대문구 전농동 588번지(청량리역 인근)에 위치했던 집창촌(성매매 집결지)을 가리키던 지명 유래 은어",
      description:
        "한국 근현대사·도시사 자료에서 언급되는 표현으로, 과거 전농동 588번지 일대에 형성되었던 성매매 집결지를 뜻합니다. 2004년 성매매특별법 시행 이후 대폭 축소되었으며, 청량리 재정비촉진지구(재개발) 사업이 진행되면서 모두 철거되어 현재는 고층 주상복합 단지로 탈바꿈해 역사 속 지명으로만 남아 있습니다.",
      example: "서울의 과거 집창촌 철거와 도시 재개발 역사를 다룬 다큐멘터리에서 청량리 588이 언급되곤 해.",
    },
    {
      word: "빠구리",
      categorySlug: "slang",
      summary: "성관계를 매우 거칠고 속되게 이르는 비속어 · 속어",
      description:
        "특정 지역의 사투리나 과거 은어에서 유래해 성교를 비속하게 가리킬 때 쓰이던 속어입니다. 상대를 비하하거나 가볍게 대상화하는 뉘앙스가 강해 일상 대화나 공적인 자리에서는 사용하지 않는 것이 바람직합니다.",
      example: "예전 영화나 거친 구어체 대사에서 성관계를 속되게 표현할 때 빠구리라는 비속어가 등장하기도 해.",
    },
  ];

  for (const item of terms) {
    const categoryId = catMap.get(item.categorySlug);
    if (!categoryId) throw new Error(`Category '${item.categorySlug}' not found`);

    const existing = await prisma.term.findFirst({
      where: { word: item.word },
    });

    if (existing) {
      console.log(`Skipped duplicate: ${existing.word}`);
      continue;
    }

    const created = await prisma.term.create({
      data: {
        word: item.word,
        categoryId,
        summary: item.summary,
        description: item.description,
        example: item.example,
        status: ContentStatus.APPROVED,
        authorId: admin.id,
        reviewerId: admin.id,
        likeCount: 6,
        viewCount: 42,
        approvedAt: new Date(),
      },
    });
    console.log(`Inserted: ${created.id} ${created.word} (${item.categorySlug})`);
  }

  const total = await prisma.term.count({ where: { status: ContentStatus.APPROVED } });
  console.log(`Total approved terms: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
