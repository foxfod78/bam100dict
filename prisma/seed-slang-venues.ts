import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const VENUE_SLANG_TERMS = [
  {
    word: "풀싸롱 (Full Salon)",
    categorySlug: "culture",
    summary: "일반 룸살롱 형태에 성매매까지 결합해 운영하는 불법 변종 유흥업소를 가리키는 은어",
    description:
      "음주·유흥과 성매매를 한 공간 또는 연계 시설에서 모두 제공한다는 의미로 붙여진 업계 은어입니다. 대한민국 현행법(성매매알선 등 행위의 처벌에 관한 법률)상 명백한 불법 영업 형태이며 업주와 이용자 모두 형사 처벌 대상이 됩니다.",
    example: "뉴스 사회면이나 단속 기사에서 불법 성매매 업태를 설명할 때 풀싸롱이라는 용어가 종종 등장해.",
  },
  {
    word: "건마 (건전 마사지)",
    categorySlug: "culture",
    summary: "'건전 마사지'의 줄임말로, 성적 서비스 없이 순수 피로 회복·지압·아로마 관리를 제공하는 정상 마사지 숍",
    description:
      "불법 퇴폐 마사지 업소와 구분하기 위해 정상적인 마사지·스파 업소를 가리킬 때 쓰이는 줄임말입니다. 단, 일부 불법 업소가 홍보 시 '건마' 키워드를 악용하는 사례가 있어 주의가 필요합니다.",
    example: "어깨가 너무 뭉쳐서 커플이 같이 갈 수 있는 건마 숍을 알아보고 있어.",
  },
  {
    word: "휴게텔",
    categorySlug: "culture",
    summary: "원래 24시간 휴식·수면 공간을 제공하는 휴게실을 뜻했으나, 일부 변종 불법 유사성행위 업소의 간판으로 악용된 명칭",
    description:
      "자유업 등으로 신고한 뒤 칸막이 방에서 불법 성매매·유사성행위를 알선하는 변칙 업태로 경찰 단속 대상이 되어 왔습니다. 정상적인 수면 카페·만화방 등 휴게 공간과 법적으로 구분해야 합니다.",
    example: "단속 뉴스에서 일반 휴게 공간 간판을 걸고 불법 영업을 하는 사례로 휴게텔이 자주 언급돼.",
  },
  {
    word: "오피 (오피스텔 성매매)",
    categorySlug: "culture",
    summary: "'오피스텔'의 줄임말로, 일반 주거·업무용 오피스텔 호실을 임차해 은밀하게 불법 성매매를 운영하는 형태를 가리키는 은어",
    description:
      "간판 없이 온라인 예약으로만 호실을 안내하며 단속을 피하려 하는 대표적인 불법 성매매 형태입니다. 성매매알선법 위반으로 업주, 건물 임대인, 성매수자 모두 처벌 대상이 됩니다.",
    example: "주거용 오피스텔에서 몰래 불법 영업을 하다가 경찰 단속에 적발되는 사건을 흔히 오피 단속이라고 불러.",
  },
  {
    word: "핸플 (핸드플레이)",
    categorySlug: "culture",
    summary: "'핸드 플레이(Hand Play)'의 줄임말로, 마사지 업소 등에서 손을 이용한 불법 유사성행위를 가리키는 은어",
    description:
      "성인 간 합의된 일상적 스킨십(핸드잡)과 달리, 금전 대가를 받고 행해지는 유사성행위는 현행법상 성매매 처벌 대상에 포함됩니다.",
    example: "법원 판례상 직접적인 성교뿐 아니라 금전이 오가는 유사성행위도 성매매로 처벌돼.",
  },
  {
    word: "립카페",
    categorySlug: "culture",
    summary: "일반 카페 형태를 표방하면서 실제로는 구강을 이용한 불법 유사성행위를 알선하던 변종 업소 은어",
    description:
      "자유업이나 휴게음식점으로 위장 신고해 단속을 피하려 했으나, 성매매알선법 위반으로 집중 단속 및 처벌 대상이 되는 불법 업태입니다.",
    example: "카페라는 이름을 달고 있지만 실상은 불법 변종 업소여서 단속 시 형사 처벌 대상이야.",
  },
  {
    word: "키스방",
    categorySlug: "culture",
    summary: "시간당 요금을 받고 밀폐된 방에서 키스 등 신체 접촉이나 유사성행위를 제공하는 변종 풍속 업소",
    description:
      "자유업으로 등록되어 법의 사각지대를 노렸던 대표적 변종 업태로, 여성가족부 고시상 청소년 출입·고용 금지 업소이며 실제 유사성행위 시 성매매알선법으로 처벌됩니다.",
    example: "청소년 보호법과 성매매처벌법 단속 대상이 되는 대표적인 변종 업종 중 하나가 키스방이야.",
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

  for (const item of VENUE_SLANG_TERMS) {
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
        likeCount: Math.floor(Math.random() * 15) + 3,
        viewCount: Math.floor(Math.random() * 120) + 30,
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
