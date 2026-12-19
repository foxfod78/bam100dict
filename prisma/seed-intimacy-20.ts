import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const INTIMACY_TERMS = [
  {
    word: "아마조네스 체위 (Amazon Position)",
    categorySlug: "intimacy",
    summary: "남성이 다리를 들어 올리거나 구부린 상태에서 여성이 위에서 리드하며 결합하는 역전형 상위 체위",
    description:
      "일반적인 여성상위와 달리 남성의 무릎과 골반이 들려 있어 여성이 리듬과 깊이를 주도적으로 조절하기 좋으며, 삽입과 동시에 클리토리스 및 회음부 압박 자극이 함께 이루어지는 체위입니다.",
    example: "여성이 주도권을 쥐고 리듬을 조절하고 싶을 때 아마조네스 체위를 시도하기도 해.",
  },
  {
    word: "CAT 체위 (Coital Alignment Technique)",
    categorySlug: "intimacy",
    summary: "정상위에서 남성이 몸을 위쪽으로 조금 더 올려 치골 부위로 여성의 클리토리스를 지속 밀착 자극하는 체위 기법",
    description:
      "성교 정렬 기법(CAT)으로 불리며, 왕복 피스톤 운동보다 골반을 맞댄 채 위아래로 미끄러지듯 움직여 삽입 자극과 외음부 마찰 자극을 동시에 극대화하는 데 목적이 있습니다.",
    example: "정상위에서 삽입만으로는 오르가즘이 어렵다면 CAT 체위로 각도를 살짝 올려보는 게 좋아.",
  },
  {
    word: "프론 본 체위 (Prone Bone)",
    categorySlug: "intimacy",
    summary: "한 파트너가 침대에 평평하게 엎드린 상태에서 다른 파트너가 뒤에서 결합하는 후배위 변형 체위",
    description:
      "무릎을 꿇는 일반 후배위보다 허리와 무릎 부담이 적고, 전신이 맞닿아 포근한 밀착감과 깊은 삽입감을 동시에 느낄 수 있는 자세입니다. 골반 아래에 쿠션을 받치면 각도가 더 편안해집니다.",
    example: "무릎이 아플 때는 엎드려서 하는 프론 본 체위가 훨씬 편하고 밀착감도 높아.",
  },
  {
    word: "폴디드 체위 (Folded Position)",
    categorySlug: "intimacy",
    summary: "정상위 상태에서 받는 쪽의 다리를 가슴 쪽으로 접어 올려 깊이와 각도를 높이는 체위",
    description:
      "골반 각도가 열리면서 G스팟과 질 안쪽 자극이 강해지지만 삽입 깊이가 깊어지므로, 상대의 표정과 통증 여부를 살피며 천천히 속도를 맞추는 것이 중요합니다.",
    example: "폴디드 체위는 깊이가 깊게 들어가는 편이라 처음에는 천천히 각도를 맞추는 게 좋아.",
  },
  {
    word: "휠배로우 체위 (Wheelbarrow)",
    categorySlug: "intimacy",
    summary: "앞쪽 파트너가 손으로 바닥이나 침대를 짚고 뒤쪽 파트너가 다리를 들어 받쳐 결합하는 고난도 입위 체위",
    description:
      "손수레 자세에 빗대어 이름 붙은 체위로, 팔과 코어 근력이 많이 필요해 장시간 유지보다는 짧은 이벤트성 자세로 활용됩니다. 낙상이나 손목 부상에 주의해야 합니다.",
    example: "체력 소모가 큰 편이지만 색다른 분위기를 낼 때 휠배로우 체위가 언급되곤 해.",
  },
  {
    word: "질외사정 (Pull-Out Method)",
    categorySlug: "intimacy",
    summary: "성관계 중 사정 직전에 음경을 질 밖으로 빼내어 체외에 사정하는 방식",
    description:
      "흔히 피임법으로 오해되지만, 사정 전 분비되는 쿠퍼액에 정자가 포함될 수 있고 타이밍 조절 실패율도 높아 실패율이 매우 높은 불안전한 방식입니다. 확실한 피임을 위해서는 콘돔이나 의학적 피임법을 사용해야 합니다.",
    example: "질외사정은 피임 성공률이 낮아서 의학적으로 권장되는 피임법이 아니야.",
  },
  {
    word: "케겔 운동 (Kegel Exercise)",
    categorySlug: "intimacy",
    summary: "골반저근(소변을 참을 때 쓰는 근육)을 수축·이완해 성 기능과 배뇨 조절 능력을 강화하는 운동",
    description:
      "남녀 모두에게 도움이 되는 운동으로, 여성은 질 수축력과 오르가즘 감각 향상에, 남성은 사정 조절력과 발기 유지에 긍정적인 도움을 줄 수 있습니다.",
    example: "꾸준히 케겔 운동을 하면 골반저근이 튼튼해져서 건강과 만족도 모두에 도움이 돼.",
  },
  {
    word: "발기부전 (Erectile Dysfunction)",
    categorySlug: "intimacy",
    summary: "성관계에 충분한 발기가 이루어지지 않거나 유지되지 않는 상태가 반복·지속되는 증상",
    description:
      "일시적인 피로·스트레스·긴장(심인성)으로 나타날 수도 있고, 혈관·호르몬·신경계 문제(기질성)가 원인일 수도 있습니다. 지속될 경우 비뇨의학과 전문의 상담을 통해 원인을 파악하고 안전하게 치료하는 것이 좋습니다.",
    example: "컨디션 난조로 일시적일 수도 있지만, 계속 반복된다면 혼자 고민하지 말고 병원을 찾는 게 좋아.",
  },
  {
    word: "성홍조 (Sex Flush)",
    categorySlug: "intimacy",
    summary: "성적 흥분이 고조될 때 혈류량이 증가하면서 목·가슴·얼굴 등 피부가 붉게 달아오르는 생리적 현상",
    description:
      "매스터스와 존슨의 성반응 연구에서도 관찰된 정상적인 자율신경계 반응으로, 혈관 확장과 심박수 상승에 따라 나타났다가 오르가즘 이후 서서히 사라집니다.",
    example: "흥분이 올라오면서 목과 가슴 쪽 피부가 자연스럽게 붉어지는 현상을 성홍조라고 해.",
  },
  {
    word: "유두 자극 (Nipple Play)",
    categorySlug: "intimacy",
    summary: "가슴과 유두 주변의 민감한 신경 말단을 손가락이나 입술·혀로 애무해 성적 쾌감을 높이는 행위",
    description:
      "유두 자극은 옥시토신 분비를 촉진하고 성기 부위 감각과도 신경학적으로 연결되어 있어, 남녀 모두에게 효과적인 전희 수단이 됩니다. 개인별 민감도 차이가 크므로 강도 조절이 필요합니다.",
    example: "삽입 전 유두 자극만으로도 흥분도가 크게 올라가는 사람이 많아.",
  },
  {
    word: "A스팟 (Anterior Fornix)",
    categorySlug: "intimacy",
    summary: "질 앞벽 위쪽, 자궁경부 앞부분의 원개(Anterior Fornix) 부위에 위치한 고감도 성감대",
    description:
      "G스팟보다 더 깊은 위치에 있어 긴 손가락이나 깊은 각도의 체위에서 자극되기 쉬우며, 자극 시 질 윤활액 분비가 급격히 늘어나고 깊은 오르가즘을 유발할 수 있습니다.",
    example: "G스팟보다 안쪽에 있는 A스팟이 자극되면 윤활액이 풍부해지면서 색다른 쾌감을 느끼기도 한대.",
  },
  {
    word: "U스팟 (Urethral Sponge)",
    categorySlug: "intimacy",
    summary: "요도 입구 바로 위쪽, 클리토리스와 질 입구 사이에 위치한 민감한 해면 조직 부위",
    description:
      "요도 주변의 민감한 신경이 모여 있는 영역으로, 혀나 손가락 끝으로 부드럽게 쓸어주듯 자극할 때 강한 흥분을 느끼는 경우가 많습니다.",
    example: "전희할 때 클리토리스 주변과 U스팟을 함께 부드럽게 자극하면 반응이 좋은 편이야.",
  },
  {
    word: "바르톨린샘 (Bartholin's Gland)",
    categorySlug: "intimacy",
    summary: "여성의 질 입구 양측에 위치해 성적 흥분 시 점액질 윤활액을 분비하는 분비샘",
    description:
      "성교 시 마찰을 줄여주는 자연 윤활액의 주요 공급원 중 하나입니다. 간혹 분비관이 막혀 붓고 통증이 생기는 '바르톨린샘 낭종/농양'이 발생할 수 있어 이상 시 산부인과 진료가 필요합니다.",
    example: "흥분이 올라오면 바르톨린샘에서 자연스럽게 윤활액이 분비되어 관계를 부드럽게 해줘.",
  },
  {
    word: "회음부 (Perineum)",
    categorySlug: "intimacy",
    summary: "생식기(음낭 또는 질 입구)와 항문 사이에 위치한 피부 및 근육 부위",
    description:
      "골반저근과 성 신경이 지나가는 민감한 지대로, 남녀 모두 부드러운 손가락 압박이나 마사지 자극에 반응하는 숨은 성감대로 꼽힙니다.",
    example: "전립선이나 골반 주변 긴장을 풀 때 회음부를 부드럽게 마사지하는 방법이 쓰이기도 해.",
  },
  {
    word: "성적 흥분 주기 (Sexual Response Cycle)",
    categorySlug: "intimacy",
    summary: "성적 자극에 따른 인체 반응을 흥분기 · 고원기 · 오르가즘기 · 해소기 4단계로 나눈 성의학 모델",
    description:
      "미국의 성의학자 매스터스와 존슨이 정립한 모델로, 성별에 따라 각 단계에 도달하는 속도와 회복 곡선(불응기 유무 등)이 다름을 이해하면 파트너와 템포를 맞추는 데 큰 도움이 됩니다.",
    example: "성적 흥분 주기를 이해하면 전희와 후희가 왜 중요한지 자연스럽게 알게 돼.",
  },
  {
    word: "사정 조절 (Ejaculation Control)",
    categorySlug: "intimacy",
    summary: "성관계나 자위 중 흥분도를 스스로 인식하고 호흡·속도 조절을 통해 사정 시점을 조율하는 기술",
    description:
      "스톱 앤 스타트(Stop & Start) 기법이나 스퀴즈 기법, 골반저근 이완 호흡 등을 통해 조급함을 낮추고 파트너와 충분한 시간 동안 교감할 수 있도록 돕는 훈련입니다.",
    example: "흥분이 정점에 다다르기 전에 잠깐 멈추고 호흡을 가다듬는 게 사정 조절의 기본이야.",
  },
  {
    word: "티백킹 (Teabagging)",
    categorySlug: "intimacy",
    summary: "파트너의 얼굴이나 입 주변에 남성의 고환(음낭)을 가볍게 대거나 입에 머금게 하는 구강 애무 플레이",
    description:
      "찻잎 티백을 컵에 담갔다 빼는 모습에 빗대어 붙은 영어권 성인 은어입니다. 위생과 파트너의 명확한 동의가 전제되어야 하는 취향 플레이 중 하나입니다.",
    example: "서양 성인물이나 슬랭에서 고환 애무 장면을 가리킬 때 티백킹이라는 표현을 쓰곤 해.",
  },
  {
    word: "페이셜 (Facial)",
    categorySlug: "intimacy",
    summary: "구강성교나 핸드잡 마무리 단계에서 파트너의 얼굴 위에 사정하는 행위를 뜻하는 성인용어",
    description:
      "성인 영상물 등에서 자주 등장하는 표현으로, 실제 관계에서는 눈에 정액이 들어가면 따갑거나 염증을 유발할 수 있고 선호도가 크게 갈리므로 반드시 사전 동의가 필요합니다.",
    example: "영상물에서 흔히 보는 페이셜은 실제 연인 간에는 호불호가 크니 꼭 합의가 필요해.",
  },
  {
    word: "크림파이 (Creampie)",
    categorySlug: "intimacy",
    summary: "피임 없이 질내 또는 항문 내 사정한 뒤 정액이 밖으로 흘러나오는 모습을 지칭하는 성인물 은어",
    description:
      "생크림 파이에 빗대어 만들어진 영어권 성인 산업 은어입니다. 실제 생활에서는 확실한 피임 대책(경구피임약, 루프 등)과 성병 검사 확인 없이는 원치 않는 임신 위험이 매우 큽니다.",
    example: "성인물 카테고리에서 자주 보이는 크림파이라는 단어는 체내 사정 후 장면을 뜻해.",
  },
  {
    word: "부카케 (Bukkake)",
    categorySlug: "intimacy",
    summary: "일본어 '붓카케루(끼얹다)'에서 유래한 말로, 여러 명이 한 사람의 얼굴이나 신체에 번갈아 사정하는 성인물 장르 · 은어",
    description:
      "본래 일본 우동 등에서 국물이나 고명을 끼얹는다는 뜻의 일상어였으나, 일본 성인 영상 산업을 통해 다수 인원이 참여하는 특정 성적 연출을 뜻하는 외래어 은어로 전 세계에 알려졌습니다.",
    example: "원래 일본 음식 용어였는데 성인물 장르명으로 굳어진 대표적인 단어가 부카케야.",
  },
  {
    word: "버터플라이 체위 (Butterfly Position)",
    categorySlug: "intimacy",
    summary: "한 파트너가 침대 가장자리에 등을 대고 누워 다리를 올리고, 다른 파트너가 침대 아래에 서서 결합하는 체위",
    description:
      "침대 높이를 활용해 허리 부담을 줄이면서 깊은 결합과 시선 교환(아이 컨택)을 동시에 할 수 있는 인기 체위입니다. 손으로 클리토리스를 함께 자극하기도 쉽습니다.",
    example: "침대 끝에 걸터누워 서서 맞추는 버터플라이 체위는 각도가 편해서 많이들 선호해.",
  },
  {
    word: "오버 더 엣지 체위 (Over the Edge)",
    categorySlug: "intimacy",
    summary: "침대나 소파 끝자락에 골반을 걸친 상태에서 각도를 조절하며 결합하는 응용 체위",
    description:
      "가구 높이를 이용해 무릎이나 허리를 과도하게 꺾지 않고도 삽입 각도를 다양하게 바꿀 수 있어, 체력 소모를 줄이면서 새로운 자극을 느끼고 싶을 때 활용됩니다.",
    example: "침대 높이가 적당할 때 오버 더 엣지 체위로 하면 허리가 훨씬 편해.",
  },
  {
    word: "애프터글로우 (Afterglow)",
    categorySlug: "intimacy",
    summary: "성관계와 오르가즘이 끝난 뒤 온몸에 퍼지는 따뜻하고 나른한 정서적 · 신체적 여운",
    description:
      "관계 직후 분비되는 옥시토신과 엔도르핀 덕분에 느끼는 깊은 안정감과 친밀감의 상태를 뜻합니다. 이 시간 동안 포옹이나 필로우 토크를 나누면 관계 만족도가 오래 유지됩니다.",
    example: "관계 후 서로 안고 누워 느끼는 포근한 여운을 애프터글로우라고 불러.",
  },
  {
    word: "스퀴즈 기법 (Squeeze Technique)",
    categorySlug: "intimacy",
    summary: "사정 직전 단계에서 귀두 아래 부위를 엄지와 검지로 부드럽게 눌러 사정 반사를 늦추는 성의학 행동 기법",
    description:
      "매스터스와 존슨이 제안한 사정 조절 훈련법으로, 사정이 임박했을 때 삽입을 잠시 멈추고 압박을 가해 흥분을 가라앉힌 뒤 다시 진행하는 방식입니다.",
    example: "조루 고민이 있을 때 비뇨의학과에서 스퀴즈 기법 훈련을 권하는 경우가 많아.",
  },
  {
    word: "스톱 앤 스타트 (Stop-and-Start)",
    categorySlug: "intimacy",
    summary: "흥분이 정점에 도달하기 직전 움직임을 잠시 멈춰 가라앉힌 뒤 다시 시작하는 사정 조절 훈련법",
    description:
      "자신의 성적 흥분 신호를 정확히 인지하고 조절력을 키우는 대표적인 행동 요법으로, 파트너와 함께 속도를 늦추고 호흡을 고르는 방식으로도 활용됩니다.",
    example: "너무 빨라질 것 같을 때 잠깐 멈췄다가 다시 이어가는 게 스톱 앤 스타트 기법이야.",
  },
  {
    word: "아프로디지악 (Aphrodisiac)",
    categorySlug: "intimacy",
    summary: "사랑의 여신 아프로디테에서 유래한 말로, 성적 욕구와 감각을 돋운다고 알려진 음식 · 향기 · 물질을 뜻하는 용어",
    description:
      "다크초콜릿, 굴, 향신료, 특정 아로마 향 등이 대표적으로 언급되지만, 의학적 효능보다는 감각적인 분위기 조성과 심리적 이완 효과가 큰 역할을 합니다.",
    example: "와인이나 다크초콜릿처럼 로맨틱한 무드를 돋우는 음식을 아프로디지악이라고 부르기도 해.",
  },
];

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Admin not found");

  const cat = await prisma.category.findUnique({
    where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: "intimacy" } },
  });
  if (!cat) throw new Error("Category 'intimacy' not found");

  const existingTerms = await prisma.term.findMany({ select: { word: true } });
  const existingExact = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));
  const existingNorm = new Set(existingTerms.map((t) => normalizeWord(t.word)));

  let inserted = 0;
  let skipped = 0;

  for (const item of INTIMACY_TERMS) {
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
        likeCount: Math.floor(Math.random() * 16) + 3,
        viewCount: Math.floor(Math.random() * 130) + 30,
        approvedAt: new Date(),
      },
    });
    existingExact.add(item.word.toLowerCase());
    existingNorm.add(norm);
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
