import { PrismaClient, CategoryTargetType, ContentStatus, PolicyStatus, PolicyType, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("admin1234!", 10);
  const userPassword = await bcrypt.hash("user1234!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash: adminPassword,
      nickname: "편집장",
      role: Role.ADMIN,
      xp: 3200,
      level: 35,
      approvedTermCount: 12,
      titleName: "전설의 편찬자",
      isAdultVerified: true,
    },
  });

  const explorer = await prisma.user.upsert({
    where: { email: "user@example.com" },
    update: {},
    create: {
      email: "user@example.com",
      passwordHash: userPassword,
      nickname: "밤산책러",
      role: Role.USER,
      xp: 350,
      level: 5,
      approvedTermCount: 4,
      titleName: "수다쟁이 백과",
      isAdultVerified: true,
    },
  });

  const termCategories = [
    { name: "성관계 / 체위", slug: "intimacy", description: "관계와 관련된 기본 용어와 표현", sortOrder: 1 },
    { name: "성인용품", slug: "toys", description: "용품 명칭, 소재, 사용 관련 용어", sortOrder: 2 },
    { name: "성인업소 / 문화", slug: "culture", description: "업소 형태 및 관련 은어 개념 풀이", sortOrder: 3 },
    { name: "은어 / 신조어", slug: "slang", description: "커뮤니티와 일상에서 쓰이는 성인 은어", sortOrder: 4 },
  ];

  const articleCategories = [
    { name: "용품 선택 & 관리", slug: "toy-guide", description: "소재별 세척·보관·입문 가이드", sortOrder: 1 },
    { name: "안전 & 위생 상식", slug: "safety", description: "피임, 위생, 합의 등 실용 정보", sortOrder: 2 },
    { name: "커플 커뮤니케이션", slug: "communication", description: "서로의 취향과 경계를 나누는 법", sortOrder: 3 },
  ];

  const qnaCategories = [
    { name: "용품 추천 & 사용법", slug: "qna-toys", description: "성인용품 입문 및 사용 관련 질문", sortOrder: 1 },
    { name: "관계 & 고민 상담", slug: "qna-relationship", description: "관계, 취향, 소통 관련 질문", sortOrder: 2 },
    { name: "용어 & 문화 질문", slug: "qna-terms", description: "궁금한 은어나 문화에 대한 질문", sortOrder: 3 },
  ];

  for (const cat of termCategories) {
    await prisma.category.upsert({
      where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: cat.slug } },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: { targetType: CategoryTargetType.TERM, ...cat },
    });
  }

  for (const cat of articleCategories) {
    await prisma.category.upsert({
      where: { targetType_slug: { targetType: CategoryTargetType.ARTICLE, slug: cat.slug } },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: { targetType: CategoryTargetType.ARTICLE, ...cat },
    });
  }

  for (const cat of qnaCategories) {
    await prisma.category.upsert({
      where: { targetType_slug: { targetType: CategoryTargetType.QNA, slug: cat.slug } },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: { targetType: CategoryTargetType.QNA, ...cat },
    });
  }

  const toysCat = await prisma.category.findUnique({
    where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: "toys" } },
  });
  const slangCat = await prisma.category.findUnique({
    where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: "slang" } },
  });
  const intimacyCat = await prisma.category.findUnique({
    where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: "intimacy" } },
  });

  if (toysCat && slangCat && intimacyCat) {
    const existingCount = await prisma.term.count();
    if (existingCount === 0) {
      await prisma.term.createMany({
        data: [
          {
            word: "에어석션",
            categoryId: toysCat.id,
            summary: "공기 진동(음압) 파동으로 직접 마찰 없이 자극을 전달하는 성인용품 방식",
            description:
              "실리콘 노즐을 통해 미세한 공기 압력 변화를 만들어 직접적인 피부 마찰 없이도 부드럽고 깊은 자극을 주는 기구 형태를 말합니다. 자극 강도가 세밀하게 조절되어 입문자도 부담 없이 접하기 좋습니다.",
            example: "자극이 너무 센 진동기보다 에어석션 타입이 훨씬 부드럽고 편하더라.",
            status: ContentStatus.APPROVED,
            authorId: explorer.id,
            reviewerId: admin.id,
            likeCount: 24,
            viewCount: 185,
            approvedAt: new Date(),
          },
          {
            word: "러브젤 (워터베이스)",
            categoryId: toysCat.id,
            summary: "물 기반으로 만들어 세척이 쉽고 콘돔·실리콘 용품과 함께 쓰기 안전한 윤활제",
            description:
              "수용성 성분이 주를 이루는 윤활제로, 미온수로 쉽게 씻겨 나가며 라텍스 콘돔이나 실리콘 재질의 성인용품을 손상시키지 않아 가장 널리 권장되는 타입입니다.",
            example: "실리콘 토이를 쓸 때는 꼭 워터베이스 러브젤을 사용해야 표면이 상하지 않아.",
            status: ContentStatus.APPROVED,
            authorId: admin.id,
            reviewerId: admin.id,
            likeCount: 31,
            viewCount: 240,
            approvedAt: new Date(),
          },
          {
            word: "애프터케어",
            categoryId: intimacyCat.id,
            summary: "관계가 끝난 뒤 서로의 신체적·정서적 안정감을 챙겨주는 배려 과정",
            description:
              "관계 직후 갑작스럽게 각자 핸드폰을 보거나 떨어지기보다, 포옹·대화·수분 섭취·가벼운 스킨십 등을 통해 여운을 나누고 정서적 유대감을 유지하는 시간을 뜻합니다.",
            example: "관계 자체보다도 끝나고 해주는 애프터케어 덕분에 훨씬 더 가까워진 느낌이야.",
            status: ContentStatus.APPROVED,
            authorId: explorer.id,
            reviewerId: admin.id,
            likeCount: 42,
            viewCount: 310,
            approvedAt: new Date(),
          },
          {
            word: "세이프워드",
            categoryId: slangCat.id,
            summary: "플레이나 관계 중 즉시 중단을 요청하기 위해 사전에 약속해 두는 암호 단어",
            description:
              "분위기상 거절 표현이 애매해질 수 있는 상황에서, '그만'이나 '잠깐'이라는 뜻을 명확하게 전달하기 위해 미리 정해 두는 신호(예: 신호등 색깔인 노랑/빨강 등)입니다.",
            example: "새로운 시도를 해보기 전에는 항상 세이프워드를 먼저 정해두는 게 안전해.",
            status: ContentStatus.APPROVED,
            authorId: explorer.id,
            reviewerId: admin.id,
            likeCount: 19,
            viewCount: 142,
            approvedAt: new Date(),
          },
        ],
      });
    }
  }

  const noticeCount = await prisma.notice.count();
  if (noticeCount === 0) {
    await prisma.notice.create({
      data: {
        title: "성인 지식사전 베타 오픈 및 이용 수칙 안내",
        content:
          "누구나 궁금했지만 물어보기 어려웠던 성인 용어와 지식을 쉽고 건강하게 나누는 공간입니다. 특정 업소 홍보·알선, 불법 정보, 노골적 음란물은 승인되지 않으며 발견 시 즉시 삭제됩니다.",
        isPinned: true,
        authorId: admin.id,
      },
    });
  }

  const termsV10 = `제1조 (목적)
본 약관은 밤의 백과(이하 "서비스")가 제공하는 성인 용어·지식 오픈 사전 및 커뮤니티(지식 가이드, 성인 지식인 등) 서비스의 이용 조건과 절차, 회원과 운영자 간의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.

제2조 (이용 자격 및 연령 제한)
1. 본 서비스는 대한민국 기준 만 19세 이상의 성인만 이용할 수 있습니다.
2. 만 19세 미만 미성년자는 회원가입 및 서비스 이용이 제한되며, 연령을 허위로 기재하여 발생한 책임은 이용자 본인에게 있습니다.

제3조 (회원가입 및 계정 관리)
1. 회원가입은 이용자가 본 약관과 개인정보처리방침에 동의하고, 이메일·닉네임·비밀번호를 등록함으로써 성립합니다.
2. 회원은 닉네임을 기반으로 활동하며, 타인에게 불쾌감을 주거나 사칭 우려가 있는 닉네임은 제한될 수 있습니다.

제4조 (오픈 사전 및 게시물 승인제)
1. 회원이 등록한 용어, 설명 수정 제안, 지식 가이드는 운영자의 검토 및 승인 절차를 거쳐 정식 공개됩니다.
2. 승인된 콘텐츠에 따라 경험치(XP), 레벨, 호칭이 부여될 수 있으며, 부정한 방법(도배, 어뷰징)으로 획득한 경험치는 회수될 수 있습니다.

제5조 (금지 행위)
회원은 서비스 내에서 다음 각 호의 행위를 하여서는 안 됩니다.
1. 특정 성인업소의 상호, 위치, 연락처, 가격, 이용 후기 및 성매매 알선·홍보성 게시물 작성
2. 아동·청소년 관련 성적 표현, 불법 촬영물, 비동의 성적 콘텐츠 등 법령에 위반되는 내용의 게시
3. 노골적인 음란 이미지·영상 또는 음란물 유포에 해당하는 표현
4. 전문의약품의 불법 거래·구매처 문의 또는 의학적 진단·처방을 사칭하는 행위
5. 타인의 명예를 훼손하거나 욕설, 비방, 스팸 광고를 게시하는 행위

제6조 (책임 제한 및 면책)
1. 본 서비스에 수록된 용어, 지식 가이드, Q&A 답변은 일반적인 정보 및 참고용이며, 의학적·법률적 자문을 대신하지 않습니다.
2. 회원이 작성한 게시물의 정확성 및 적법성에 대한 1차적 책임은 작성자 본인에게 있습니다.`;

  const termsV11 = `${termsV10}

제7조 (약관의 개정 및 버전 안내)
1. 서비스는 관련 법령을 위배하지 않는 범위에서 본 약관을 개정할 수 있으며, 개정 시 적용 일자와 변경 사유를 공지합니다.
2. 공개된 이전 버전의 약관은 약관 열람 페이지의 버전 선택 기능을 통해 확인할 수 있습니다.`;

  const privacyV10 = `1. 개인정보의 수집 및 이용 목적
밤의 백과(이하 "서비스")는 회원가입, 성인 연령 확인, 오픈 사전·커뮤니티 운영, 경험치·레벨 관리 및 부정 이용 방지를 위해 최소한의 개인정보를 수집합니다.

2. 수집하는 개인정보 항목
- 필수 항목: 이메일 주소, 비밀번호(암호화 저장), 닉네임, 만 19세 이상 확인 여부, 약관 동의 버전
- 자동 수집 항목: 서비스 이용 기록, 검색 키워드 로그, 접속 IP 및 쿠키(성인 확인 게이트 유지 및 로그인 세션 유지 목적)

3. 개인정보의 보유 및 이용 기간
- 회원 탈퇴 시까지 보유하며, 탈퇴 요청 시 지체 없이 파기합니다.
- 단, 관계 법령에 따라 보존할 필요가 있는 경우 해당 법령에서 정한 기간 동안 보관합니다.

4. 개인정보의 안전성 확보 조치
- 비밀번호는 단방향 해시(bcrypt)로 암호화하여 저장하며, 운영자도 원문을 확인할 수 없습니다.
- 관리자 기능으로 비밀번호를 초기화할 경우 임시 비밀번호가 생성되어 가입 이메일로 발송됩니다.

5. 이용자의 권리
- 회원은 언제든지 자신의 개인정보를 조회·수정하거나 회원 탈퇴(삭제)를 요청할 수 있습니다.

6. 개인정보 보호 문의
- 서비스 내 공지사항 및 관리자 문의 채널을 통해 개인정보 관련 문의를 접수할 수 있습니다.`;

  await prisma.policyDocument.upsert({
    where: { type_version: { type: PolicyType.TERMS, version: "1.0" } },
    update: {},
    create: {
      type: PolicyType.TERMS,
      version: "1.0",
      title: "밤의 백과 서비스 이용약관 (초기 제정)",
      content: termsV10,
      status: PolicyStatus.PUBLISHED,
      publishedAt: new Date("2026-12-01T00:00:00Z"),
    },
  });

  await prisma.policyDocument.upsert({
    where: { type_version: { type: PolicyType.TERMS, version: "1.1" } },
    update: {},
    create: {
      type: PolicyType.TERMS,
      version: "1.1",
      title: "밤의 백과 서비스 이용약관 (약관 버전 안내 조항 추가)",
      content: termsV11,
      status: PolicyStatus.PUBLISHED,
      publishedAt: new Date("2026-12-17T00:00:00Z"),
    },
  });

  await prisma.policyDocument.upsert({
    where: { type_version: { type: PolicyType.PRIVACY, version: "1.0" } },
    update: {},
    create: {
      type: PolicyType.PRIVACY,
      version: "1.0",
      title: "밤의 백과 개인정보처리방침",
      content: privacyV10,
      status: PolicyStatus.PUBLISHED,
      publishedAt: new Date("2026-12-17T00:00:00Z"),
    },
  });

  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({
      data: [
        {
          sortOrder: 1,
          title: "밤의 백과 오픈 안내 배너",
          imageUrl: "/banners/banner-1.svg",
          linkUrl: "/?category=toys",
          isActive: true,
        },
        {
          sortOrder: 2,
          title: "회원가입 및 레벨·호칭 안내 배너",
          imageUrl: "/banners/banner-2.svg",
          linkUrl: "/register",
          isActive: true,
        },
      ],
    });
  }

  await prisma.siteConfig.upsert({
    where: { key: "banner_slot_mode" },
    update: {},
    create: { key: "banner_slot_mode", value: "IMAGE_SLIDER" },
  });

  await prisma.siteConfig.upsert({
    where: { key: "banner_ad_code" },
    update: {},
    create: { key: "banner_ad_code", value: "" },
  });

  const faqCount = await prisma.faq.count();
  if (faqCount === 0) {
    await prisma.faq.createMany({
      data: [
        {
          question: "용어를 새로 등록하면 바로 사전에 올라가나요?",
          answer:
            "회원이 등록한 용어는 불법·홍보성·음란물 여부를 확인하는 관리자 검토를 거친 뒤 승인되면 사전에 정식 등록됩니다. 승인 시 +50 XP와 레벨이 자동으로 올라갑니다.",
          sortOrder: 1,
          isVisible: true,
        },
        {
          question: "경험치(XP)와 호칭은 어떻게 올릴 수 있나요?",
          answer:
            "신규 용어 등록 승인(+50 XP), 설명 수정 승인(+30 XP), 댓글 작성(+5 XP), 댓글/단어 좋아요 받음(+5~10 XP) 등으로 경험치를 쌓으면 호칭과 레벨이 자동으로 승급됩니다.",
          sortOrder: 2,
          isVisible: true,
        },
        {
          question: "제휴나 광고, 오류 제보는 어디로 문의하나요?",
          answer:
            "고객센터 > 문의하기 메뉴를 통해 접수하시면 관리자 확인 및 biz@bam100.xyz 로 전달되어 빠르게 답변드립니다.",
          sortOrder: 3,
          isVisible: true,
        },
      ],
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
