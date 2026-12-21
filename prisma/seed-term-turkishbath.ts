import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Admin not found");

  const cat = await prisma.category.findUnique({
    where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: "culture" } },
  });
  if (!cat) throw new Error("Category 'culture' not found");

  const word = "터키탕 (Turkish Bath)";
  const existing = await prisma.term.findFirst({
    where: { word: { contains: "터키탕" } },
  });

  if (existing) {
    console.log(`Skipped duplicate: ${existing.word}`);
  } else {
    const created = await prisma.term.create({
      data: {
        word,
        categoryId: cat.id,
        summary: "본래 튀르키예 전통 공중목욕탕(하맘)을 뜻하나, 과거 한국과 일본에서 불법 퇴폐 목욕·유사성행위 업소의 간판 명칭으로 악용되었던 구시대 업태 용어",
        description:
          "원래 터키탕은 오스만 제국에서 유래한 전통 증기욕·때밀이 목욕 문화(하맘, Hammam)를 가리킵니다. 그러나 1960~1980년대 일본과 한국에서 목욕 서비스에 불법 성매매·유사성행위를 결합한 변종 업소들이 '터키탕'이라는 간판을 내걸면서 퇴폐 업소의 대명사처럼 쓰였습니다. 이후 튀르키예 측의 항의로 일본에서는 '소프랜드(Soapland)'로 명칭이 바뀌었고, 국내에서는 풍속영업 규제 및 집중 단속으로 사실상 사라진 구시대 불법 업태로 기록되어 있습니다.",
        example: "1980년대 사회면 기사나 풍속사 자료에서 과거 변종 목욕 업소를 가리킬 때 터키탕이라는 명칭이 등장하곤 해.",
        status: ContentStatus.APPROVED,
        authorId: admin.id,
        reviewerId: admin.id,
        likeCount: 8,
        viewCount: 54,
        approvedAt: new Date(),
      },
    });
    console.log(`Inserted: ${created.id} ${created.word}`);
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
