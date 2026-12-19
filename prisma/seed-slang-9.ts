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
    word: "목까시",
    categorySlug: "slang",
    summary: "구강성교 은어 '사까시'에서 파생된 말로, 성기를 목구멍 깊숙이 넣어 자극하는 '딥스로트(Deep Throat)'를 뜻하는 비속어",
    description:
      "신체 부위 '목'과 구강성교 속어 '사까시'가 결합된 비속어입니다. 구역 반사가 일어날 수 있는 고난도·고수위 행위이므로 상호 합의와 무리하지 않는 호흡 조절이 필수적입니다.",
    example: "성인 커뮤니티에서 딥스로트를 한국식 속어로 표현할 때 목까시라는 단어가 쓰이곤 해.",
  },
  {
    word: "똥까시",
    categorySlug: "slang",
    summary: "항문 부위를 입이나 혀로 애무하는 행위(애닐링구스 · 리밍)를 거칠게 이르는 비속어 · 은어",
    description:
      "정식 성과학·백과 용어로는 '애닐링구스(Anilingus)' 또는 '리밍(Rimming)'이라고 부릅니다. 위생 관리가 매우 중요한 부위이므로 실행 전 철저한 세정과 구강 덴탈댐 등 위생 수칙 준수가 권장됩니다.",
    example: "의학적 용어인 애닐링구스 대신 속어로는 똥까시라고 부르기도 해.",
  },
  {
    word: "뉴페",
    categorySlug: "culture",
    summary: "'뉴페이스(New Face)'의 줄임말로, 업소에 새로 출근하거나 처음 합류한 신규 인원을 뜻하는 은어",
    description:
      "유흥·마사지 업소 홍보나 후기에서 기존 인원과 구분해 갓 들어온 신입 출근자를 지칭할 때 자주 쓰이는 축약어입니다.",
    example: "업소 출근부 안내 문구에서 새로 온 인원을 표시할 때 뉴페라고 줄여 적곤 해.",
  },
  {
    word: "뉴페이스 (New Face)",
    categorySlug: "culture",
    summary: "해당 업소나 업계에 새롭게 합류해 첫 출근을 시작한 신규 인원을 가리키는 업계 용어",
    description:
      "단골 이용자들의 관심을 끌기 위해 업소 측에서 신규 입사자를 강조할 때 사용하는 표현으로, 줄여서 '뉴페'라고도 부릅니다.",
    example: "이번 주에 새로 합류한 뉴페이스 인원이 많다고 공지했더라.",
  },
  {
    word: "쿠퍼액 (요도구선액)",
    categorySlug: "intimacy",
    summary: "남성이 성적으로 흥분할 때 사정 전에 요도구선(쿠퍼선)에서 분비되는 투명하고 미끈한 점액",
    description:
      "요도의 산성을 중화하고 윤활 역할을 하는 생리적 분비물입니다. 정액과 달리 정자가 없기도 하지만, 이전 사정 잔여 정자나 소량의 정자가 섞여 나올 수 있어 콘돔 없이 삽입 시 쿠퍼액만으로도 임신 가능성이 존재합니다.",
    example: "질외사정을 하더라도 사정 전 쿠퍼액 때문에 임신할 수 있으니 처음부터 콘돔을 써야 해.",
  },
  {
    word: "노콘 (No Condom)",
    categorySlug: "slang",
    summary: "콘돔을 사용하지 않고 성관계를 가지는 것을 뜻하는 줄임말 은어",
    description:
      "'No Condom'의 앞 글자를 딴 인터넷·성인 은어입니다. 피임 실패로 인한 원치 않는 임신과 각종 성매개 감염병(STI) 노출 위험을 크게 높이므로 상호 신뢰와 검사 확인 없이는 지양해야 합니다.",
    example: "성병 예방과 안전한 피임을 위해서는 노콘 관계를 피하고 콘돔을 올바르게 착용해야 해.",
  },
  {
    word: "질싸",
    categorySlug: "slang",
    summary: "'질내 사정'을 줄여 부르는 인터넷 · 성인 커뮤니티 비속어 · 은어",
    description:
      "피임 없이 여성의 질 내부에 직접 사정하는 행위를 가리키는 속어입니다. 피임약 복용 등 확실한 피임 대책이 없는 상태에서는 임신 가능성이 매우 높습니다.",
    example: "커뮤니티에서 질내 사정을 줄여서 말할 때 질싸라는 비속어를 쓰곤 해.",
  },
  {
    word: "내상 (업소 은어)",
    categorySlug: "culture",
    summary: "기대했던 것과 달리 실제 접객·서비스·만족도가 크게 떨어져 실망한 경험을 '마음의 상처'에 빗댄 은어",
    description:
      "무협지 등에서 몸 안쪽을 다치는 '내상(內傷)'이라는 단어를 차용해, 업소 이용 후 시간·비용 대비 크게 실망했음을 표현할 때 후기 커뮤니티 등에서 널리 쓰입니다.",
    example: "후기와 너무 다른 분위기 때문에 실망하고 돌아온 상황을 내상 입었다고 표현해.",
  },
  {
    word: "청룡 (청룡열차)",
    categorySlug: "slang",
    summary: "남성이 사정한 직후 극도로 민감해진 성기를 입으로 계속 애무하는 행위, 또는 일부 업소에서 구강청결제 등을 활용한 특수 구강 애무를 뜻하는 은어",
    description:
      "사정 직후의 강한 자극이 놀이기구 청룡열차를 타는 듯한 짜릿함·과자극을 준다고 하여 붙은 은어(일본 속칭 '오소우지 펠라')입니다. 또한 일부 변종 업소에서는 가글 등을 병행하는 특정 구강 서비스를 암시하는 은어로도 쓰입니다.",
    example: "사정 직후 이어지는 민감한 자극을 커뮤니티 은어로 청룡이라고 부르곤 해.",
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

  for (const item of TERMS) {
    const categoryId = catMap.get(item.categorySlug);
    if (!categoryId) throw new Error(`Category '${item.categorySlug}' not found`);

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
        likeCount: Math.floor(Math.random() * 14) + 2,
        viewCount: Math.floor(Math.random() * 110) + 25,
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
