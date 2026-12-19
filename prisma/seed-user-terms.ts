import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const NEW_TERMS = [
  {
    word: "갱뱅 (Gang Bang)",
    categorySlug: "slang",
    summary: "한 명의 대상과 여러 명이 동시에 또는 순차적으로 관계를 갖는 집단 성행위를 뜻하는 은어",
    description:
      "무리를 뜻하는 '갱(Gang)'과 성행위를 뜻하는 '뱅(Bang)'이 합쳐진 은어입니다. 해외 파티 문화나 성인 콘텐츠 등에서 언급되며, 국내에서는 철저한 상호 동의가 없는 경우 중대 성범죄나 성매매 알선 이슈와 직결될 수 있어 엄격히 구분해야 합니다.",
    example: "단어 자체는 집단 성행위를 가리키는 해외 유래 은어로 쓰여.",
  },
  {
    word: "로킹 (Rocking)",
    categorySlug: "intimacy",
    summary: "삽입 후 앞뒤 피스톤 운동 대신, 골반을 앞뒤로 흔들며 클리토리스가 함께 마찰되도록 움직이는 테크닉",
    description:
      "삽입 자극과 외음부(클리토리스) 자극을 동시에 전달하기 위해 남성의 성기 뿌리·치골 부위가 파트너의 클리토리스에 밀착된 상태로 리듬감 있게 흔드는 방식입니다.",
    example: "빠른 피스톤보다 로킹 방식으로 천천히 밀착해 움직일 때 만족도가 높더라.",
  },
  {
    word: "상호자위 (Mutual Masturbation)",
    categorySlug: "intimacy",
    summary: "파트너와 함께 서로의 신체를 손이나 기구로 자극해 주거나 마주 보며 자위하는 친밀한 플레이",
    description:
      "삽입에 대한 부담 없이 서로의 가장 민감한 부위를 어루만지며 반응과 취향을 배울 수 있어, 정서적 친밀감과 애정을 확인하기에 좋은 성적 교감 방식입니다.",
    example: "컨디션상 삽입이 부담스러운 날엔 서로 손으로 챙겨주는 상호자위도 참 좋더라.",
  },
  {
    word: "성교 후 불쾌감 (PCD)",
    categorySlug: "health-safety",
    summary: "성관계 직후 성별과 무관하게 갑작스러운 슬픔, 불안, 공허함이나 울음이 찾아오는 현상",
    description:
      "Postcoital Dysphoria(PCD)라고 하며, 차분하고 멍해지는 '현자타임'과 달리 이유 없이 우울감이나 눈물이 쏟아지는 정서적 반응입니다. 호르몬 급변이나 정서적 과부하 등이 가설로 꼽히며 파트너의 따뜻한 위로가 도움이 됩니다.",
    example: "관계가 좋았는데도 끝나고 갑자기 눈물이 난다면 PCD 현상일 수 있으니 스스로 자책하지 마.",
  },
  {
    word: "솜노필리아 (Somnophilia)",
    categorySlug: "slang",
    summary: "잠들어 있거나 의식이 없는 상태의 상대에게 성적 끌림을 느끼는 성적 도착·취향 용어",
    description:
      "그리스어 'Somnus(잠)'에서 유래해 '잠자는 숲속의 공주 증후군'으로도 불립니다. 단, 현실에서 상대의 사전 명시적 합의 없이 잠든 사람에게 성적 접촉을 하면 대한민국 형법상 명백한 준강간·준강제추행 범죄에 해당합니다.",
    example: "사전 동의 없는 잠든 상대에 대한 접촉은 법적으로 중대한 준강간죄가 돼.",
  },
  {
    word: "스와핑 (Swapping)",
    categorySlug: "slang",
    summary: "두 쌍 이상의 커플이 서로의 파트너를 교환해 관계를 갖는 형태를 가리키는 용어",
    description:
      "합의된 비독점 관계의 극단적 형태로 언급되지만, 감정적 갈등·질투·성병 전파 및 국내 법적 분쟁 위험이 커 매우 신중한 논의가 필요한 개념입니다.",
    example: "영화나 드라마에서 파격적인 부부 갈등 소재로 스와핑이 언급되곤 해.",
  },
  {
    word: "시오후키 (Squirting)",
    categorySlug: "intimacy",
    summary: "강한 성적 자극이나 절정 시 여성의 요도 주변(스킨샘)에서 액체가 뿜어져 나오는 현상을 가리키는 일본어 유래 용어",
    description:
      "고래가 숨을 쉬며 물을 뿜는 모습에서 유래한 표현으로 영어권의 '스퀴팅(Squirting)'과 같은 뜻입니다. 분비액의 성분과 기전에 대해서는 개인차가 크며 모든 여성에게 나타나는 필수 반응은 아닙니다.",
    example: "시오후키나 스퀴팅은 체질에 따라 나타날 수도, 전혀 없을 수도 있는 자연스러운 현상이야.",
  },
  {
    word: "섈로잉 (Shallowing)",
    categorySlug: "intimacy",
    summary: "깊이 삽입하기 전에 질 입구 주변의 예민한 부위를 얕게 스치듯 자극하며 흥분을 끌어올리는 테크닉",
    description:
      "여성의 신경 말단은 주로 질 바깥쪽 1/3과 입구 주변에 집중되어 있어, 전희나 초반 삽입 시 섈로잉을 활용하면 통증을 줄이고 오르가즘 만족도를 크게 높일 수 있습니다.",
    example: "처음부터 깊게 들어가기보다 입구 주변에서 천천히 섈로잉을 해주면 훨씬 부드러워.",
  },
  {
    word: "아닐링구스 (Anilingus)",
    categorySlug: "intimacy",
    summary: "입과 혀를 이용해 항문 주변을 애무하는 행위로, '리밍(Rimming)'과 같은 뜻의 정식 용어",
    description:
      "애닐링구스 또는 림잡(Rim job)이라고도 부릅니다. 항문 부위는 신경이 예민하지만 세균 감염 위험이 높으므로 철저한 위생 세정과 덴탈 댐 등 보호구 사용이 권장됩니다.",
    example: "리밍을 의학·학술 용어로는 아닐링구스라고 불러.",
  },
  {
    word: "앵글링 (Angling)",
    categorySlug: "intimacy",
    summary: "삽입 시 여성이 골반과 엉덩이 각도를 조절해 클리토리스·G스팟 자극과 결합감을 극대화하는 움직임",
    description:
      "여성의 골반이 바닥과 약 30~40도 정도 들린 각도에서 깊은 밀착과 마찰이 잘 이루어지는 것으로 알려져 있으며, 쿠션이나 손으로 각도를 맞추는 것도 도움이 됩니다.",
    example: "수동적으로 누워만 있기보다 골반 각도를 살짝 조절하는 앵글링만으로도 느낌이 확 달라져.",
  },
  {
    word: "필로 토크 (Pillow Talk)",
    categorySlug: "intimacy",
    summary: "성관계가 끝난 뒤 침대 위에서 연인이나 부부가 나른하고 편안하게 나누는 다정한 대화",
    description:
      "애프터케어의 핵심 요소로, 관계 직후 느낄 수 있는 불안감이나 공허함을 달래주고 정서적 유대감을 깊게 만들어 줍니다.",
    example: "관계 후에 서로 껴안고 시시콜콜한 이야기를 나누는 필로 토크 시간이 제일 행복해.",
  },
  {
    word: "페어링 (성적 자극 Pairing)",
    categorySlug: "intimacy",
    summary: "질 내부 삽입 자극과 외부 클리토리스 자극을 동시에 결합해 쾌감을 높이는 플레이 방식",
    description:
      "파트너와의 관계 중 손이나 커플 토이를 함께 사용하거나, 혼자 즐길 때도 내·외부 자극을 동시에 주어 블렌디드 오르가즘을 유도합니다.",
    example: "삽입과 동시에 외장형 토이로 클리토리스를 자극하는 페어링이 가장 만족도가 높아.",
  },
];

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Admin user not found");

  const categories = await prisma.category.findMany({
    where: { targetType: CategoryTargetType.TERM },
  });
  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  const existingTerms = await prisma.term.findMany({ select: { word: true } });
  const existingExact = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));
  const existingNorm = new Set(existingTerms.map((t) => normalizeWord(t.word)));

  let inserted = 0;
  let skipped = 0;

  for (const item of NEW_TERMS) {
    const norm = normalizeWord(item.word);
    if (existingExact.has(item.word.toLowerCase()) || existingNorm.has(norm)) {
      console.log(`Skipped duplicate: ${item.word}`);
      skipped++;
      continue;
    }

    const categoryId = catMap.get(item.categorySlug);
    if (!categoryId) continue;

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
        likeCount: Math.floor(Math.random() * 15) + 5,
        viewCount: Math.floor(Math.random() * 100) + 20,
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
