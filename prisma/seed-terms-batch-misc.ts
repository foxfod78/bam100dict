import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const MISC_TERMS = [
  {
    word: "구미식",
    categorySlug: "culture",
    summary: "1990년대 말~2000년대 경북 구미 유흥가에서 유래한 말로, 외부로 이동하지 않고 업소 방(룸) 안에서 직접 성적 서비스를 제공하는 불법 변칙 영업 방식을 뜻하는 은어",
    description:
      "경상북도 구미시 산업단지 일대 유흥업소에서 유래해 전국으로 퍼진 은어로, 일반적인 술자리나 대화 후 외부 숙박시설로 이동하는 방식과 달리 룸 내부에서 곧바로 노출 쇼나 성매매·유사성행위가 이루어지는 하드코어 영업 형태(서울의 '북창동식'과 유사한 계열)를 가리킵니다. 대한민국 현행법(성매매알선 등 행위의 처벌에 관한 법률)상 명백한 불법 영업 형태입니다.",
    example: "언론 단속 기사에서 룸 안에서 바로 성매매가 이루어지는 변종 유흥업태를 설명할 때 북창동식이나 구미식이라는 표현이 언급돼.",
  },
  {
    word: "요시와라 시스템",
    categorySlug: "culture",
    summary: "일본 도쿄 요시와라 지역의 소프랜드 업소 문화에서 유래한 단계별 서비스 진행 체계를 뜻하는 용어",
    description:
      "에도 시대 유곽에서 시작해 현대 일본 소프랜드 밀집 지역으로 알려진 요시와라의 접객·목욕·마사지 등 정형화된 진행 절차를 가리키는 말입니다. 일본 현지 성인 문화를 다룰 때 참고 용어로 쓰이며, 한국 현행법상 유사 영업은 불법입니다.",
    example: "일본의 유흥 문화사를 다룬 다큐멘터리에서 요시와라 시스템의 유래를 설명하더라.",
  },
  {
    word: "오모테나시",
    categorySlug: "culture",
    summary: "본래 일본어로 '진심을 다한 극진한 환대'를 뜻하나, 성인 유흥업계에서 손님 응대 수준을 강조할 때 차용되는 표현",
    description:
      "일상적으로는 일본식 서비스 정신과 환대 문화를 뜻하는 정상적인 일본어이지만, 일부 유흥·성인업소 맥락에서는 매니저의 친절도나 밀착 응대 태도를 포장해 표현하는 은어로도 사용됩니다.",
    example: "원래는 호텔이나 식당의 친절한 접대를 뜻하는 말인데, 업계 홍보 문구에서도 종종 보이곤 해.",
  },
  {
    word: "성감 에스테",
    categorySlug: "culture",
    summary: "에스테틱·마사지 형태를 표방하면서 성적 자극이나 유사성행위를 결합해 운영하는 업소 형태를 가리키는 은어",
    description:
      "피부 관리나 아로마 마사지 등 일반 에스테틱 간판을 내걸고 실제로는 성감대 자극 등 유사성행위를 제공하는 변종 업태를 말합니다. 국내에서는 성매매알선법 위반으로 단속 및 형사 처벌 대상이 됩니다.",
    example: "자유업 간판을 걸고 불법 영업을 하는 성감 에스테 업소들이 경찰 단속에 적발되곤 해.",
  },
  {
    word: "누루마사지",
    categorySlug: "culture",
    summary: "미끄러운 수용성 젤(누루젤)을 바르고 전신 밀착 마찰을 가하는 마사지 기법 또는 이를 표방한 업소 서비스",
    description:
      "일본어로 '미끄럽다'를 뜻하는 '누루누루'에서 유래한 용어입니다. 해초 추출물 등으로 만든 점성 높은 젤을 이용해 피부 마찰을 극대화하는 방식이며, 퇴폐 업소에서 유사성행위 수단으로 악용되는 경우가 많아 불법 성매매 단속 대상이 되기도 합니다.",
    example: "특수 젤을 이용해 전신 마찰을 하는 방식을 누루마사지라고 부른대.",
  },
  {
    word: "스웨디시",
    categorySlug: "culture",
    summary: "본래 스웨덴에서 유래한 부드러운 아로마 오일 마사지 기법이지만, 국내 일부 변종 업소에서 퇴폐 마사지 간판으로 악용되기도 하는 용어",
    description:
      "정통 스웨디시 마사지는 림프 순환과 근육 이완을 돕는 건전한 웰니스 테라피입니다. 그러나 한국에서는 일부 불법 마사지 업소가 '스웨디시'라는 명칭을 차용해 유사성행위 등을 알선하는 사례가 늘어나면서 주의가 필요한 키워드가 되었습니다.",
    example: "정통 스웨디시는 건전한 아로마 테라피인데, 일부 변종 업소 때문에 오해를 사기도 해.",
  },
  {
    word: "쓰리섬 (Threesome)",
    categorySlug: "intimacy",
    summary: "세 사람이 동시에 참여해 가지는 성관계를 뜻하는 영어권 유래 용어",
    description:
      "성인 세 명이 합의하에 함께 성적 행위를 하는 관계를 말합니다. 성별 구성에 따라 FFM(여성 2명·남성 1명), MMF(남성 2명·여성 1명) 등으로 구분하기도 하며, 참여자 모두의 명확한 동의와 안전 수칙이 전제되어야 합니다.",
    example: "영화나 드라마에서 세 인물이 얽힌 관계를 이야기할 때 쓰리섬이라는 단어가 나오곤 해.",
  },
  {
    word: "포썸 (Foursome)",
    categorySlug: "intimacy",
    summary: "네 사람이 동시에 참여하는 성관계 또는 두 커플이 함께하는 관계를 뜻하는 용어",
    description:
      "주로 두 커플이나 네 명의 성인이 한 공간에서 함께 성관계를 가지는 형태를 지칭합니다. 파트너를 서로 바꾸는 스와핑과 혼용되기도 하지만, 반드시 파트너를 교환하지 않더라도 네 명이 동시에 참여하면 포썸이라고 부릅니다.",
    example: "네 명이 함께하는 관계는 영어 표현 그대로 포썸이라고 불러.",
  },
  {
    word: "사까시",
    categorySlug: "slang",
    summary: "구강성교(펠라티오)를 뜻하는 일본어 유래의 속어·은어",
    description:
      "일본에서 '거꾸로 하다' 등을 뜻하는 속어에서 변형되어 한국 유흥가와 온라인 커뮤니티에 정착한 비속어입니다. 공식적이거나 의학적인 용어로는 '펠라티오' 또는 '구강성교'라고 표현합니다.",
    example: "예전 유흥가 은어에서 구강성교를 사까시라고 부르던 흔적이 남아 있어.",
  },
  {
    word: "알까기",
    categorySlug: "slang",
    summary: "전희나 성관계 과정에서 남성의 고환(음낭) 부위를 입이나 손으로 애무·자극하는 행위를 가리키는 은어",
    description:
      "남성의 고환을 둥근 알에 빗대어 부르는 속어입니다. 해당 부위는 신경이 민감해 부드러운 자극에는 쾌감을 느끼지만 압력이 강할 경우 통증을 유발할 수 있어 세심한 강도 조절이 필요합니다.",
    example: "성인 커뮤니티에서 고환 애무 테크닉을 이야기할 때 알까기라는 은어를 쓰기도 해.",
  },
  {
    word: "역립",
    categorySlug: "slang",
    summary: "상대방이 해준 애무에 보답하듯 반대로 상대방의 신체나 성기를 구강·손 등으로 애무해 주는 행위를 뜻하는 은어",
    description:
      "본래 유흥업소 등에서 '손님이 서비스받는 것'의 반대 개념으로 매니저나 파트너에게 애무를 해주는 상황, 또는 여성이 남성을 상대로 받는 것에서 나아가 남성을 애무하는 방향 전환을 가리킬 때 쓰이던 업계 은어입니다.",
    example: "일방적으로 받기만 하지 않고 서로 번갈아 애무해 주는 상황에서 역립이라는 표현을 쓰곤 해.",
  },
  {
    word: "핸잡 (Handjob)",
    categorySlug: "intimacy",
    summary: "손을 이용해 파트너의 성기를 자극하여 성적 쾌감을 주는 애무 행위",
    description:
      "영어 'Hand'와 'Job'의 합성어로, 주로 손으로 남성의 음경을 쥐고 상하로 움직이거나 마찰을 주어 사정 또는 쾌감에 이르게 하는 전희·성적 행위를 뜻합니다. 성인 간 합의된 스킨십의 일환이며, 윤활제를 함께 사용하면 마찰 자극을 줄이고 부드러움을 높일 수 있습니다.",
    example: "삽입 전 전희 과정에서 핸잡이나 오럴을 통해 충분히 흥분을 높이는 경우가 많아.",
  },
  {
    word: "슬랜더 (Slender)",
    categorySlug: "slang",
    summary: "군살 없이 날씬하고 가냘픈 체형을 가리키는 외모·체형 묘사 용어",
    description:
      "영어 형용사 'Slender(날씬한, 호리호리한)'에서 유래한 말로, 성인 커뮤니티나 대중문화에서 마른 편이면서 균형 잡힌 슬림한 체형을 지칭할 때 널리 쓰입니다.",
    example: "체형 취향을 나눌 때 글래머한 스타일과 대비해서 슬랜더 스타일을 선호하는 사람도 많아.",
  },
  {
    word: "육덕",
    categorySlug: "slang",
    summary: "살집이 적당히 있으면서도 볼륨감 있고 글래머러스한 체형을 일컫는 커뮤니티 은어",
    description:
      "'고기 육(肉)'과 '덕(德)'이 합쳐진 인터넷 신조어·은어로, 단순히 비만인 체형과는 구분하여 굴곡이 뚜렷하고 풍만한 체형을 긍정적·성적 매력의 관점에서 묘사할 때 쓰입니다.",
    example: "슬랜더와 반대되는 풍만한 체형을 흔히 육덕 스타일이라고 표현해.",
  },
];

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Admin not found");

  const categories = await prisma.category.findMany({
    where: { targetType: CategoryTargetType.TERM },
  });
  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  const existingTerms = await prisma.term.findMany({ select: { word: true } });
  const existingExact = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));
  const existingNorm = new Set(existingTerms.map((t) => normalizeWord(t.word)));

  let inserted = 0;
  let skipped = 0;

  for (const item of MISC_TERMS) {
    const categoryId = catMap.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Category '${item.categorySlug}' not found`);
    }

    const norm = normalizeWord(item.word);
    if (existingExact.has(item.word.toLowerCase()) || existingNorm.has(norm)) {
      console.log(`Skipped duplicate: ${item.word}`);
      skipped++;
      continue;
    }

    await prisma.term.create({
      data: {
        word: item.word,
        categoryId,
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
    existingExact.add(item.word.toLowerCase());
    existingNorm.add(norm);
    console.log(`Inserted: ${item.word} (${item.categorySlug})`);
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
