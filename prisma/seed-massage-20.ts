import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const MASSAGE_SLANG_TERMS = [
  {
    word: "안마방 (변종 안마 업소)",
    categorySlug: "culture",
    summary: "시각장애인 안마사 자격 없이 일반 마사지 간판으로 운영되거나 불법 성매매·유사성행위를 결합한 업소를 통칭하는 말",
    description:
      "의료법상 안마시술소·안마원은 자격을 갖춘 시각장애인만 개설할 수 있으며, 무자격 마사지나 성매매 알선이 결합된 변종 영업은 의료법 및 성매매알선법 위반으로 형사 처벌 대상이 됩니다.",
    example: "경찰의 풍속 업소 합동 단속 기사에서 무자격 변종 안마방 적발 사례가 자주 보도돼.",
  },
  {
    word: "퇴폐 마사지 (변종 마사지)",
    categorySlug: "culture",
    summary: "피로 회복을 표방하면서 실제로는 신체 접촉이나 유사성행위 등 불법 성적 서비스를 제공하는 변칙 마사지 형태",
    description:
      "정상적인 경락·아로마·스포츠 마사지와 구분해 불법 성매매가 포함된 업태를 일컫는 표현입니다. 금전을 매개로 한 유사성행위 역시 법적으로 성매매에 해당해 업주와 이용자 모두 처벌됩니다.",
    example: "건전한 스파 업소와 퇴폐 마사지 업소를 구별하지 못해 피해를 입는 사례도 보고돼.",
  },
  {
    word: "스페셜 코스 (업소 은어)",
    categorySlug: "culture",
    summary: "기본 마사지 외에 추가 요금을 받고 불법 유사성행위나 성매매를 결합해 제공하는 코스를 뜻하는 은어",
    description:
      "일부 퇴폐 마사지 업소에서 단속을 피하기 위해 불법 서비스 항목을 직접 적지 않고 '스페셜', 'VIP', '풀코스' 등의 모호한 이름으로 안내할 때 쓰는 은어입니다.",
    example: "단속 수사 과정에서 기본 관리 외에 스페셜 코스 명목으로 추가 요금을 받은 정황이 확인됐대.",
  },
  {
    word: "감성 마사지 (은어)",
    categorySlug: "culture",
    summary: "정서적 이완을 내세우지만 실제로는 성감대 자극이나 밀착 접촉을 암시할 때 일부 업소가 악용하는 표현",
    description:
      "원래는 부드러운 터치로 긴장을 푸는 테라피 개념이지만, 온라인 홍보 문구에서는 법적 제재를 피하면서 퇴폐 서비스 여부를 암시하는 은어로 변질되어 쓰이기도 합니다.",
    example: "최근 변종 업소들이 퇴폐라는 말 대신 감성 마사지 같은 우회 표현을 자주 사용하곤 해.",
  },
  {
    word: "림프 마사지 (업소 은어)",
    categorySlug: "culture",
    summary: "본래 림프 순환을 돕는 의학·미용 마사지 기법이나, 일부 불법 업소에서 서혜부(사타구니) 등 민감 부위 자극을 암시할 때 차용하는 말",
    description:
      "정통 림프 드레나지는 부종 완화와 혈액 순환을 위한 건전한 관리 기법입니다. 그러나 일부 변종 업소에서는 '서혜부 림프 관리'라는 표현을 성적 접촉 서비스의 은어로 악용하기도 합니다.",
    example: "정통 림프 마사지는 건강 관리용이지만, 일부 업소 광고에서는 다른 의미로 쓰여 주의가 필요해.",
  },
  {
    word: "로미로미 (업소 은어)",
    categorySlug: "culture",
    summary: "원래 하와이 전통 전신 치유 마사지 기법이지만, 국내 일부 변종 스웨디시 업소에서 밀착 오일 마사지를 지칭할 때 쓰이는 용어",
    description:
      "하와이 원주민의 전통 마사지인 로미로미(LomiLomi)는 손바닥과 팔뚝을 리드미컬하게 사용하는 건전한 테라피입니다. 국내 일부 유흥 커뮤니티에서는 오일을 바른 전신 밀착 기법을 가리키는 말로 차용되기도 합니다.",
    example: "원래 하와이 전통 마사지 이름인데, 국내 업계에서는 특정 오일 코스를 부를 때 쓰기도 한대.",
  },
  {
    word: "바디 투 바디 (B2B)",
    categorySlug: "culture",
    summary: "손이 아닌 관리사의 신체 전면을 이용해 오일이나 젤을 바른 상태로 밀착 마찰하는 변종 마사지 기법 은어",
    description:
      "영어 'Body to Body'의 줄임말로 B2B라고도 표기합니다. 누루마사지 등과 결합되어 유사성행위로 이어지는 경우가 많아 성매매알선법 단속 대상에 해당합니다.",
    example: "일부 변종 마사지 업소의 고가 코스 설명에서 B2B라는 약어가 등장하곤 해.",
  },
  {
    word: "마무리 (유사성행위 은어)",
    categorySlug: "culture",
    summary: "퇴폐 마사지 업소에서 마사지 후반부에 손이나 구강 등을 이용해 사정을 유도하는 불법 유사성행위를 뜻하는 은어",
    description:
      "단속 회피를 위해 직접적인 성적 용어 대신 '마무리'라는 일상 단어를 은어로 사용하는 사례입니다. 금전 대가로 이루어질 경우 명백한 성매매 처벌 대상입니다.",
    example: "변종 마사지 단속 판결문에서 업소 측이 마무리라는 은어로 유사성행위를 안내한 사실이 자주 언급돼.",
  },
  {
    word: "연애 (안마방 은어)",
    categorySlug: "culture",
    summary: "유사성행위 단계를 넘어 직접적인 성교(성매매)를 뜻할 때 안마방·휴게텔 등에서 쓰는 업계 은어",
    description:
      "일상적인 연애와 전혀 다른 뜻으로, 1980~90년대부터 안마시술소·이발소 등지에서 성매매를 완곡하게 지칭하던 은어입니다. 현행법상 명백한 불법 성매매에 해당합니다.",
    example: "과거 단속 기사에서는 손님에게 연애 여부를 묻는 방식으로 성매매를 알선했다고 보도하곤 했어.",
  },
  {
    word: "유사 (유사성행위 약칭)",
    categorySlug: "culture",
    summary: "직접적인 성교는 아니지만 손·입·신체 접촉을 통해 성적 만족을 주는 행위를 통칭하는 법률·업계 약어",
    description:
      "성매매알선 등 행위의 처벌에 관한 법률에서는 성교뿐만 아니라 구강·항문 등 신체의 일부 또는 도구를 이용한 유사성교행위도 동일하게 성매매로 규정해 처벌합니다.",
    example: "법적으로는 직접 성교가 아닌 유사 행위라도 금전이 오가면 성매매로 처벌돼.",
  },
  {
    word: "탕 (안마방 대기 · 샤워실)",
    categorySlug: "culture",
    summary: "전통적인 대형 안마시술소 내부에 마련된 공용 목욕탕·사우나 및 대기 공간을 가리키는 업계 용어",
    description:
      "과거 대형 안마시술소는 입구와 룸 외에 사우나·목욕 시설('탕')을 함께 운영해 이용자가 씻고 대기하는 구조가 많았습니다. 여기서 '탕 치기', '탕 대기' 같은 파생 표현이 생겼습니다.",
    example: "옛날식 대형 안마시술소 구조를 설명할 때 사우나가 있는 탕과 개별 방으로 나뉜다고 해.",
  },
  {
    word: "문지기 (단속 감시)",
    categorySlug: "culture",
    summary: "불법 퇴폐 업소 입구나 건물 밖에서 경찰 단속 여부와 방문객 신원을 감시·통제하는 역할을 뜻하는 은어",
    description:
      "불법 업소들이 수사기관의 급습을 피하기 위해 입구 CCTV를 보거나 계단·주차장에 배치해 출입을 통제하는 인력을 가리킬 때 쓰입니다.",
    example: "단속 뉴스에 보면 문지기를 세워두고 예약된 손님만 들여보내며 영업한 사례가 많아.",
  },
  {
    word: "립서비스 (업소 은어)",
    categorySlug: "culture",
    summary: "일반적인 '빈말·칭찬'과 달리, 퇴폐 업소 맥락에서는 구강을 이용한 불법 유사성행위를 가리키는 은어",
    description:
      "립카페, 안마방 등 변종 업소에서 구강 애무를 완곡하게 부를 때 쓰는 말로, 금전 거래가 수반되면 성매매알선법 위반입니다.",
    example: "일상에서 쓰는 립서비스와 달리 풍속 단속 기사에서는 불법 유사성행위 은어로 등장해.",
  },
  {
    word: "풋플 (풋플레이)",
    categorySlug: "culture",
    summary: "발을 이용해 신체를 밟거나 자극하는 기법, 또는 일부 변종 업소에서 발을 이용한 유사성행위를 뜻하는 은어",
    description:
      "'Foot Play'의 줄임말입니다. 발로 등을 밟아 근육을 푸는 건전한 족욕·발마사지 기법과 구분해, 성적 자극을 동반한 불법 유사성행위를 가리키는 은어로 쓰이기도 합니다.",
    example: "발을 사용하는 성적 플레이나 업소 내 변칙 코스를 줄여서 풋플이라고 부르기도 해.",
  },
  {
    word: "전신 밀착 (밀착 관리 은어)",
    categorySlug: "culture",
    summary: "관리사가 신체 접촉 면적을 넓혀 밀착하는 방식을 강조하며 퇴폐 마사지 업소 홍보에서 자주 쓰는 완곡 표현",
    description:
      "단순 지압이나 건전 오일 관리가 아니라 성적 긴장감이나 유사성행위가 포함될 수 있음을 암시할 때 온라인 광고 문구로 자주 활용됩니다.",
    example: "홍보 글에 전신 밀착 같은 문구가 반복된다면 불법 변종 업소일 가능성을 의심해봐야 해.",
  },
  {
    word: "더블 (2:1 코스 은어)",
    categorySlug: "culture",
    summary: "이용자 1명에 대해 관리사 2명이 동시에 투입되는 코스를 뜻하는 업소 은어",
    description:
      "정상적인 고급 스파에서도 '포핸즈(Four Hands) 마사지'라는 이름으로 2인 동시 케어 프로그램이 존재하지만, 퇴폐 업소에서는 2명이 동시 유사성행위를 하는 고가 불법 코스를 지칭할 때 쓰입니다.",
    example: "건전 스파에서는 포핸즈라고 부르는 2인 동시 관리를 일부 업소에서는 더블이라고 불러.",
  },
  {
    word: "주간조 / 야간조 (교대 근무)",
    categorySlug: "culture",
    summary: "낮 시간대 근무 인력과 밤·심야 시간대 근무 인력을 나누어 운영하는 마사지·유흥 업소의 교대 조 편성",
    description:
      "24시간 또는 장시간 운영하는 업소에서 낮 타임('주간조')과 저녁 이후 타임('야간조')으로 인력을 분리해 배정할 때 쓰는 내부 용어입니다.",
    example: "시간대별로 출근하는 인원이 달라져서 주간조와 야간조 분위기가 다르다고 해.",
  },
  {
    word: "단타 (단시간 코스)",
    categorySlug: "culture",
    summary: "30~40분 내외의 짧은 시간 동안 빠르게 진행되는 마사지 또는 변종 업소 코스를 가리키는 은어",
    description:
      "긴 휴식 코스 대신 짧은 시간 안에 회전율을 높여 운영하는 형태를 뜻하며, 1시간 이상의 '장타'와 대비해 쓰입니다.",
    example: "시간 여유가 없을 때 이용하는 짧은 코스를 업계 은어로 단타라고 표현하곤 해.",
  },
  {
    word: "장타 (장시간 코스)",
    categorySlug: "culture",
    summary: "60~90분 이상 비교적 긴 시간으로 구성된 마사지 또는 업소 코스를 뜻하는 은어",
    description:
      "기본 짧은 코스('단타')보다 이용 시간이 길고 요금이 높은 코스를 가리킬 때 쓰는 업계 표현입니다.",
    example: "단타보다 시간이 두 배 가까이 긴 구성을 업계에서는 장타 코스라고 불러.",
  },
  {
    word: "선입금 사기 (예약금 사기)",
    categorySlug: "culture",
    summary: "출장 마사지나 예약제 업소를 사칭해 예약금·보증금 명목으로 먼저 송금을 요구한 뒤 잠적하는 범죄 수법",
    description:
      "문자·메신저·SNS 광고로 접근해 '노쇼 방지', '안전 보증금', '수수료' 등 명목으로 선입금을 반복 요구한 뒤 연락을 끊는 대표적인 피싱·사기 범죄입니다. 피해자가 불법 업소 이용 시도 때문에 신고를 망설이는 심리를 악용합니다.",
    example: "온라인에서 출장 마사지를 검색하다가 예약금 명목의 선입금 사기 피해를 당하는 경우가 많아.",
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

  for (const item of MASSAGE_SLANG_TERMS) {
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
