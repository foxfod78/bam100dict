import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Admin user not found");

  const guides = [
    {
      title: "[안내] 지식 가이드 작성 및 이용 가이드",
      content:
        "안녕하세요, 밤의 백과입니다.\n\n지식 가이드는 레벨 10 이상 회원이 경험과 검증된 성인 지식을 깊이 있게 정리해 공유하는 공간입니다.\n\n1. 게시글 작성은 로그인 후 레벨 10 이상부터 가능하며, 댓글은 로그인한 모든 회원이 자유롭게 참여할 수 있습니다.\n2. 의학적·건강 관련 내용은 개인차가 크므로 참고용으로 활용하시고, 지속적인 증상은 전문의 상담을 권장합니다.\n3. 상호 존중과 건전한 성인 문화 조성을 위해 불법 홍보 및 비방 글은 비노출 처리됩니다.",
      isPinned: true,
      likeCount: 18,
      viewCount: 145,
    },
    {
      title: "사정 지연하는 법: 호흡과 페이스를 조절하는 실전 가이드",
      content:
        "사정 시점을 원하는 만큼 조금 더 늦추고 싶다면 무조건 참기보다 흥분 곡선을 완만하게 관리하는 연습이 중요합니다.\n\n1. 흥분도 자가 체크(1~10단계)\n자신의 흥분 상태를 1(평온)부터 10(사정 직전)까지 단계로 인식해 보세요. 보통 7~8단계에 도달하기 전에 잠시 속도를 늦추는 것이 핵심입니다.\n\n2. 복식 호흡과 골반 이완\n사정이 가까워지면 무의식적으로 숨을 참고 허벅지와 엉덩이 근육에 힘을 주게 됩니다. 오히려 숨을 길게 내쉬면서 하체와 항문 주변 힘을 빼면 교감신경 과흥분을 낮추는 데 도움이 됩니다.\n\n3. 체위와 각도 전환\n자극이 너무 강한 체위만 유지하기보다, 움직임을 잠깐 멈추고 키스나 애무로 전환하거나 마찰이 적은 각도로 바꾸며 리듬을 조절해 보세요.\n\n4. 콘돔 두께 및 윤활 활용\n마찰 자극이 과도하면 사정이 빨라질 수 있습니다. 본인 사이즈에 맞는 일반 두께 콘돔을 사용하거나, 과도한 조임을 줄이기 위해 충분한 윤활제를 사용하는 것도 좋은 방법입니다.",
      isPinned: false,
      likeCount: 29,
      viewCount: 264,
    },
    {
      title: "조루 단련법: 스톱 앤 스타트 · 스퀴즈 · 케겔 운동 정리",
      content:
        "조루는 성인 남성이 매우 흔하게 겪는 고민 중 하나이며, 기질적 원인이 아닌 심인성·습관성 요인이 크다면 꾸준한 행동 훈련으로 개선되는 경우가 많습니다.\n\n1. 스톱 앤 스타트(Stop & Start) 훈련\n자위나 관계 중 사정감이 올라오는 시점(약 70~80% 흥분)에서 모든 자극을 멈추고 20~30초간 심호흡을 합니다. 흥분이 가라앉으면 다시 시작하는 과정을 3~4회 반복한 뒤 마무리하는 연습입니다.\n\n2. 스퀴즈 기법(Squeeze Technique)\n사정이 임박했다고 느껴질 때 멈춘 상태에서 귀두 바로 아래 부위를 엄지와 검지로 3~5초간 부드럽지만 단단하게 지그시 눌러 사정 반사를 진정시키는 방법입니다.\n\n3. 케겔 운동(골반저근 강화)\n소변을 참을 때 사용하는 골반저근을 5초간 수축하고 5초간 완전히 이완하는 동작을 하루 10~15회씩 3세트 꾸준히 반복합니다. 수축만큼 '완전한 이완'을 익히는 것이 사정 조절에 중요합니다.\n\n* 참고: 6개월 이상 지속되거나 심리적 압박이 심하다면 비뇨의학과 전문의와 상담해 원인에 맞는 치료를 병행하는 것이 가장 안전합니다.",
      isPinned: false,
      likeCount: 34,
      viewCount: 312,
    },
    {
      title: "여성 흥분 이끌어 내는 방법: 심리적 안정감과 전희의 단계",
      content:
        "여성의 성적 흥분은 단순히 신체 특정 부위를 자극하는 것보다 심리적 안정감, 분위기, 그리고 점진적인 전신 애무가 조화를 이룰 때 훨씬 깊고 자연스럽게 올라옵니다.\n\n1. 긴장 풀기와 정서적 교감\n몸이 춥거나 피곤하거나 '빨리 해야 한다'는 압박이 있으면 흥분이 올라오기 어렵습니다. 따뜻한 조명과 편안한 온도, 가벼운 대화와 스킨십으로 긴장을 먼저 풀어주세요.\n\n2. 외곽에서 중심으로(전신 탐색)\n처음부터 민감 부위에 직접 손을 대면 오히려 간지럽거나 부담스러울 수 있습니다. 목선, 쇄골, 등, 허벅지 안쪽처럼 주변 부위부터 천천히 터치하며 호흡이 깊어지는 지점을 살피는 것이 좋습니다.\n\n3. 클리토리스와 윤활의 중요성\n여성의 대부분은 삽입 자극만보다 클리토리스 및 외음부 자극이 동반될 때 흥분도가 크게 높아집니다. 마찰로 따갑지 않도록 충분한 윤활액이 형성되거나 윤활제를 사용한 상태에서 부드럽게 리듬을 유지해 주세요.\n\n4. 피드백 읽기 및 소통\n상대의 호흡 속도, 손의 힘, 골반 움직임을 살피고 '이 느낌 어때?'처럼 가볍게 확인하며 맞춰가는 과정 자체가 가장 큰 흥분 요소가 됩니다.",
      isPinned: false,
      likeCount: 41,
      viewCount: 358,
    },
    {
      title: "성인용품 입문 및 위생 관리 가이드: 소재별 세척 · 보관법",
      content:
        "성인용품을 안전하고 오래 사용하려면 기능보다 '소재'와 '세척·보관' 기준을 먼저 확인하는 것이 중요합니다.\n\n1. 권장 소재 고르기\n피부와 점막에 직접 닿는 만큼 의료용 실리콘(Medical-grade Silicone), ABS 플라스틱, 강화유리, 스테인리스 등 무공성(Non-porous) 안전 소재 제품을 선택하세요. 특유의 강한 고무 냄새가 나거나 표면이 끈적이는 저가 PVC·TPR 소재는 피하는 것이 좋습니다.\n\n2. 사용 전후 세척 원칙\n사용 전후에는 미지근한 물과 순한 토이 전용 클리너 또는 무향 중성 비누로 깨끗이 씻고 물기를 완전히 말려야 합니다. 방수 등급(IPX7 등)을 확인해 충전 단자에 물이 들어가지 않도록 주의하세요.\n\n3. 윤활제 궁합 확인\n실리콘 소재 제품에 실리콘 베이스 윤활제를 사용하면 표면이 녹거나 손상될 수 있으므로 반드시 '수용성 윤활제'를 사용해야 합니다.\n\n4. 보관 방법\n실리콘 제품끼리 서로 닿아 있으면 소재 변형이 생길 수 있으니 개별 파우치에 담아 직사광선과 습기를 피해 보관하세요.",
      isPinned: false,
      likeCount: 16,
      viewCount: 139,
    },
  ];

  const existing = await prisma.guidePost.findMany({ select: { title: true } });
  const existingTitles = new Set(existing.map((e) => e.title.trim()));

  let inserted = 0;
  let skipped = 0;

  for (let i = guides.length - 1; i >= 0; i--) {
    const item = guides[i];
    if (existingTitles.has(item.title.trim())) {
      console.log(`Skipped duplicate: ${item.title}`);
      skipped++;
      continue;
    }

    await prisma.guidePost.create({
      data: {
        title: item.title,
        content: item.content,
        isPinned: item.isPinned,
        isVisible: true,
        authorId: admin.id,
        likeCount: item.likeCount,
        viewCount: item.viewCount,
        createdAt: new Date(Date.now() - i * 1000 * 60 * 55),
      },
    });
    console.log(`Inserted: ${item.title}`);
    inserted++;
  }

  const total = await prisma.guidePost.count();
  console.log(`Done -> Inserted: ${inserted}, Skipped: ${skipped}, Total guides: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
