import { PrismaClient, QuizDifficulty } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existingCount = await prisma.quizSet.count();
  if (existingCount > 0) {
    console.log(`QuizSets already exist (${existingCount}). Skipping seed.`);
    return;
  }

  const quizData = [
    {
      title: "어른들의 은어 · 연애 신조어 능력고사",
      description: "소개팅 앱 약어부터 메신저·성인 커뮤니티 은어까지! 20문항으로 내 어른력(?)을 테스트해 보세요.",
      difficulty: QuizDifficulty.MEDIUM,
      sortOrder: 1,
      gradeTitles: [
        { minScore: 90, title: "인간 백과사전", subtitle: "신조어부터 은어까지 못 뚫는 암호가 없군요! 친구들에게 성적표를 자랑해 보세요." },
        { minScore: 75, title: "눈치 100단 밤의 고수", subtitle: "요즘 연애 트렌드와 시그널을 아주 정확히 읽어내는 편이에요." },
        { minScore: 55, title: "센스 있는 어른이", subtitle: "기본은 탄탄하지만 가끔 헷갈리는 신조어가 있어요!" },
        { minScore: 30, title: "순수한 밤산책러", subtitle: "세상 물정보다는 순수한 마음이 먼저 앞서네요." },
        { minScore: 0, title: "천연기념물 순애보", subtitle: "은어? 그게 뭐죠? 놀라울 정도로 순수 그 자체입니다!" },
      ],
      questions: [
        {
          question: "소개팅 앱 프로필에 적힌 'FWB'의 정확한 의미는?",
          options: ["감정적 구속 없이 친구처럼 지내며 성적 관계만 나누는 사이", "결혼을 전제로 진지하게 만나는 장기 연애", "첫눈에 반해 바로 사귀는 관계", "장거리 연애 중인 커플"],
          answerIndex: 0,
          explanation: "FWB(Friends With Benefits)는 연인으로서의 독점·책임 없이 친구처럼 지내며 성적 관계를 나누는 사이를 뜻합니다.",
        },
        {
          question: "아무런 설명이나 이별 통보 없이 어느 날 갑자기 모든 연락을 끊고 잠적하는 행동은?",
          options: ["고스팅 (Ghosting)", "러브 바밍 (Love Bombing)", "밀당", "플러팅 (Flirting)"],
          answerIndex: 0,
          explanation: "유령(Ghost)처럼 흔적 없이 사라진다고 해서 '고스팅'이라고 부릅니다.",
        },
        {
          question: "정식 고백은 하지 않았지만 매일 연락하고 데이트와 스킨십까지 연인처럼 지내는 애매한 관계는?",
          options: ["시추에이션십 (Situationship)", "모노가미 (Monogamy)", "플라토닉 러브", "딩크족 (DINK)"],
          answerIndex: 0,
          explanation: "상황(Situation)과 관계(Relationship)의 합성어로, 정의되지 않은 애매한 연인 유사 관계를 뜻합니다.",
        },
        {
          question: "진심은 없으면서 희망 고문하듯 가끔씩만 짧은 연락이나 칭찬을 던져주는 행동은?",
          options: ["브레드크러밍 (Breadcrumbing)", "애프터케어 (Aftercare)", "필로우 토크", "그린라이트"],
          answerIndex: 0,
          explanation: "새에게 빵 부스러기(Breadcrumb)를 조금씩 던져주듯 희망만 주며 묶어두는 태도를 말합니다.",
        },
        {
          question: "사귀지는 않지만 완전히 놓치기는 아까워 후보 선수처럼 옆에 대기시켜 두는 관계 방식은?",
          options: ["벤칭 (Benching)", "스위치 (Switch)", "자만추", "환승연애"],
          answerIndex: 0,
          explanation: "스포츠 경기 벤치에 후보 선수를 대기시켜 두는 것에 빗대어 '벤칭'이라고 합니다.",
        },
        {
          question: "소개팅 앱 약어 'NSA (No Strings Attached)'가 뜻하는 만남의 성격은?",
          options: ["감정적 조건이나 미래 약속 없이 가볍게 만나는 관계", "반드시 1년 이상 만나는 진지한 관계", "부모님께 인사드리는 상견례 전제 만남", "온라인 채팅만 하고 절대 만나지 않는 관계"],
          answerIndex: 0,
          explanation: "NSA는 '끈(조건)이 없다'는 뜻으로, 감정적 책임 없이 만나는 관계를 의미합니다.",
        },
        {
          question: "만남 초기에 과할 정도로 애정 공세와 선물을 쏟아부어 상대를 빠르게 의존하게 만드는 심리 패턴은?",
          options: ["러브 바밍 (Love Bombing)", "리바운드 관계", "쿨링 타임", "오비팅 (Orbiting)"],
          answerIndex: 0,
          explanation: "폭격(Bombing)하듯 사랑을 쏟아붓는 '러브 바밍'은 초기 과몰입 후 돌변하는 패턴으로 주의가 필요합니다.",
        },
        {
          question: "성관계 후 서로 안고 누워 다정하게 대화를 나누며 여운을 정리하는 시간은?",
          options: ["필로우 토크 (Pillow Talk)", "쇼타임", "오프닝", "드라이 험핑"],
          answerIndex: 0,
          explanation: "베개(Pillow) 위에서 나누는 다정한 정담이라는 뜻으로 정서적 유대감을 높여줍니다.",
        },
        {
          question: "삽입 자극과 클리토리스 자극을 동시에 진행해 만족도를 높이는 플레이는?",
          options: ["페어링 (Pairing)", "섈로잉 (Shallowing)", "에징 (Edging)", "스팽킹"],
          answerIndex: 0,
          explanation: "두 가지 자극을 짝지어(Pairing) 동시에 수행하는 것을 말합니다.",
        },
        {
          question: "깊이 삽입하지 않고 민감한 질 입구 주변부를 얕게 자극하는 테크닉은?",
          options: ["섈로잉 (Shallowing)", "딥스롯 (Deep Throat)", "로킹 (Rocking)", "앵글링"],
          answerIndex: 0,
          explanation: "'얕다(Shallow)'에서 유래한 용어로 전희나 삽입 초반에 만족도를 높이는 데 쓰입니다.",
        },
        {
          question: "관계 직후 급격히 찾아오는 허무감이나 차분히 식어버리는 현상을 뜻하는 신조어는?",
          options: ["현자타임", "도파민 디톡스", "그린 플래그", "바이브"],
          answerIndex: 0,
          explanation: "사정 후 불응기와 함께 갑작스레 이성적·무덤덤해지는 현상을 일컫는 신조어입니다.",
        },
        {
          question: "BDSM에서 '언제든 멈출 수 있도록 미리 약속해 두는 암호 단어'는?",
          options: ["세이프워드 (Safe Word)", "키워드", "패스코드", "그린라이트"],
          answerIndex: 0,
          explanation: "상황극 속 '안 돼'와 실제 중단을 구분하기 위해 정해두는 절대 정지 암호입니다.",
        },
        {
          question: "상대방의 동의 없이 메신저나 DM으로 성적 수치심을 유발하는 말이나 사진을 보낼 때 성립하는 죄는?",
          options: ["통매음 (통신매체이용음란죄)", "노쇼", "블랙리스트", "콜키지"],
          answerIndex: 0,
          explanation: "성폭력처벌법상 통신매체이용음란죄(통매음)로 형사 처벌 대상입니다.",
        },
        {
          question: "소개팅이나 데이팅 앱을 통한 만남을 뜻하는 '인만추'의 반대말로, 일상 속 우연한 만남을 뜻하는 말은?",
          options: ["자만추", "아만추", "선섹후사", "모쏠"],
          answerIndex: 0,
          explanation: "'자연스러운 만남 추구'의 줄임말입니다.",
        },
        {
          question: "이별 직후의 공허함과 외로움을 달래기 위해 빠르게 시작하는 일시적 대체 관계는?",
          options: ["리바운드 관계", "폴리아모리", "모노가미", "플라토닉"],
          answerIndex: 0,
          explanation: "농구에서 튕겨 나온 공을 잡는 것처럼 이별 직후 급히 시작하는 관계를 뜻합니다.",
        },
        {
          question: "성관계 시 남녀의 흥분 속도와 오르가즘 도달률 차이를 이르는 성의학 용어는?",
          options: ["오르가즘 갭 (Orgasm Gap)", "성홍조", "불응기", "케겔"],
          answerIndex: 0,
          explanation: "충분한 전희와 클리토리스 자극을 통해 이 격차를 줄일 수 있습니다.",
        },
        {
          question: "다음 중 '콘돔을 착용하지 않고 관계하는 것'을 뜻하는 은어는?",
          options: ["노콘", "노팁", "노쇼", "노터치"],
          answerIndex: 0,
          explanation: "No Condom의 줄임말로, 임신 및 성매개 감염병 위험이 높습니다.",
        },
        {
          question: "관계 중 상대방의 흥분을 돋우기 위해 나누는 직설적이고 자극적인 대화는?",
          options: ["더티토크 (Dirty Talk)", "스몰토크", "미러링", "백허그"],
          answerIndex: 0,
          explanation: "상호 합의하에 분위기 수위를 높이는 대화 기법입니다.",
        },
        {
          question: "관련자 전원의 솔직한 동의 아래 두 사람 이상과 동시에 진지한 연애를 이어가는 관계 형태는?",
          options: ["폴리아모리 (Polyamory)", "모노가미 (Monogamy)", "어장관리", "원나잇"],
          answerIndex: 0,
          explanation: "다자간 합의된 비독점 연애를 뜻하며, 1:1 독점 연애는 모노가미입니다.",
        },
        {
          question: "관계가 끝난 뒤 포옹·대화·물 챙겨주기 등으로 상대를 정서적·신체적으로 보살피는 행동은?",
          options: ["애프터케어 (Aftercare)", "비포케어", "스퀴즈", "에징"],
          answerIndex: 0,
          explanation: "관계 직후 소외감을 줄이고 신뢰를 높이는 중요한 마무리 과정입니다.",
        },
      ],
    },
    {
      title: "피임 · 성건강 · 속설 팩트체크 퀴즈",
      description: "손이 크면 정말 그럴까? 질외사정은 안전할까? 다들 헷갈리는 성건강 상식 10가지를 팩트체크합니다.",
      difficulty: QuizDifficulty.LOW,
      sortOrder: 2,
      gradeTitles: [
        { minScore: 90, title: "걸어 다니는 성의학 박사", subtitle: "카더라 속설에 절대 속지 않는 완벽한 지식 보유자입니다!" },
        { minScore: 75, title: "안전 제일 프로 배려러", subtitle: "피임과 위생 상식이 아주 탄탄하네요." },
        { minScore: 55, title: "반쯤 아는 실전파", subtitle: "중요한 핵심은 아는데 몇 가지 속설에 깜빡 속았어요!" },
        { minScore: 30, title: "위험천만 카더라 신봉자", subtitle: "잘못된 속설은 위험할 수 있어요! 지식 가이드를 꼭 읽어보세요." },
        { minScore: 0, title: "긴급 보건실 호출 대상", subtitle: "지금 당장 밤의 백과 건강 가이드를 정독해야 합니다!" },
      ],
      questions: [
        {
          question: "콘돔을 두 개 겹쳐 착용하면 피임 효과가 두 배로 높아진다?",
          options: ["거짓: 라텍스끼리 마찰로 오히려 찢어지거나 벗겨질 위험이 커진다", "사실: 두께가 두꺼워져 2배 안전하다", "사실: 초박형일 때만 겹쳐 써야 한다", "경우에 따라 다르다"],
          answerIndex: 0,
          explanation: "콘돔은 반드시 본인 폭(mm)에 맞는 정사이즈 1개만 착용해야 합니다.",
        },
        {
          question: "사정 전 분비되는 쿠퍼액만으로도 임신 가능성이 있을까?",
          options: ["있다: 쿠퍼액에 소량의 정자나 잔여 정자가 섞여 나올 수 있다", "없다: 쿠퍼액에는 정자가 절대 없다", "첫 관계에서는 불가능하다", "하루 1번만 가능하다"],
          answerIndex: 0,
          explanation: "질외사정 실패의 주원인 중 하나가 바로 사정 전 분비되는 쿠퍼액입니다.",
        },
        {
          question: "내 몸에 맞는 콘돔을 고를 때 가장 중요하게 봐야 할 기준은?",
          options: ["가로 폭(mm) / 둘레 사이즈", "콘돔의 전체 길이(cm)", "무조건 가장 얇은 초박형", "포장 색상"],
          answerIndex: 0,
          explanation: "길이는 대부분 여유 있게 제작되므로 둘레에 맞는 가로 폭(49mm / 52~54mm / 56mm+) 선택이 핵심입니다.",
        },
        {
          question: "실리콘 소재의 성인용품과 함께 절대 사용하면 안 되는 윤활제 타입은?",
          options: ["실리콘 베이스 윤활제", "수용성 윤활제", "미지근한 물", "토이 전용 클리너"],
          answerIndex: 0,
          explanation: "실리콘 토이에 실리콘 베이스 윤활제를 쓰면 표면이 녹거나 변형되므로 수용성 윤활제를 써야 합니다.",
        },
        {
          question: "라텍스 콘돔과 함께 사용하면 콘돔이 부식·파손될 수 있는 것은?",
          options: ["베이비오일 · 바셀린 등 오일 베이스 제품", "수용성 러브젤", "실리콘 베이스 러브젤", "정제수"],
          answerIndex: 0,
          explanation: "오일 성분은 라텍스를 빠르게 부식시키므로 콘돔 사용 시 절대 피해야 합니다.",
        },
        {
          question: "성관계 후 '허니문 방광염'을 예방하는 데 가장 효과적인 직후 습관은?",
          options: ["15~30분 이내에 소변 보기", "비누로 질 내부 깊숙이 세척하기", "찬물 마시고 바로 잠들기", "꽉 끼는 보정 속옷 입기"],
          answerIndex: 0,
          explanation: "관계 후 배뇨를 통해 요도 주변 세균을 씻어내는 것이 방광염 예방의 핵심입니다.",
        },
        {
          question: "손이나 발의 크기가 크면 성기 크기도 비례해서 크다는 속설의 진실은?",
          options: ["거짓: 의학 연구상 통계적으로 유의미한 상관관계가 없다", "사실: 100% 비례한다", "손가락 길이만 비례한다", "발 사이즈만 정확히 일치한다"],
          answerIndex: 0,
          explanation: "여러 의학 논문에서 신장·손·발 크기와 음경 크기 간 의미 있는 상관관계는 확인되지 않았습니다.",
        },
        {
          question: "성매개 감염병(STI) 중 상당수가 무증상으로 진행될 수 있으므로 가장 안전한 확인 방법은?",
          options: ["증상이 없더라도 정기적인 PCR 및 혈액 검사 받기", "겉으로 깨끗해 보이면 검사할 필요 없다", "관계 직후 소변을 보면 다 예방된다", "자신만 약을 먹고 파트너는 안 알려준다"],
          answerIndex: 0,
          explanation: "클라미디아, 유레아플라즈마, HPV 등은 무증상인 경우가 많아 정기 검사가 필수입니다.",
        },
        {
          question: "사후피임약(응급피임약) 복용에 대한 올바른 설명은?",
          options: ["관계 후 빠를수록 효과가 높으며, 반드시 의사 처방을 받아 복용한다", "매일 먹는 일상 피임약 대신 먹어도 된다", "관계 후 일주일 뒤에 먹어도 효과가 같다", "약국에서 처방전 없이 바로 살 수 있다"],
          answerIndex: 0,
          explanation: "사후피임약은 고용량 호르몬제로 빠를수록(24시간 이내 권장) 효과가 높으며 처방전이 필요합니다.",
        },
        {
          question: "생리 중 성관계는 절대 임신할 가능성이 없다?",
          options: ["거짓: 정자가 체내에서 최대 3~5일 생존해 배란일과 겹칠 수 있다", "사실: 생리 중에는 100% 임신이 불가능하다", "첫날에만 가능하다", "생리 마지막 날만 100% 안전하다"],
          answerIndex: 0,
          explanation: "생리 주기가 짧거나 불규칙한 경우 생리 후반부 관계로도 임신 가능성이 존재합니다.",
        },
      ],
    },
    {
      title: "밤문화 · 클럽 · 업소 은어 해독 테스트",
      description: "MD, 게스트, 조각부터 뉴스 사회면에 등장하는 변종 은어까지! 15문항으로 당신의 눈썰미를 확인하세요.",
      difficulty: QuizDifficulty.HIGH,
      sortOrder: 3,
      gradeTitles: [
        { minScore: 90, title: "네온사인 마스터", subtitle: "어디 가서 호구 잡힐 일 절대 없는 완벽한 눈썰미를 가졌군요!" },
        { minScore: 75, title: "화려한 밤의 베테랑", subtitle: "현장 용어와 주의해야 할 법적 기준을 꽤 정확히 꿰뚫고 있네요." },
        { minScore: 55, title: "주말 라운지 탐험가", subtitle: "기본 클럽 용어는 아는데 딥한 업계 은어는 아직 낯선 편이에요." },
        { minScore: 30, title: "호기심 많은 밤손님", subtitle: "뉴스나 커뮤니티 보다가 궁금해서 들어오신 게 분명합니다!" },
        { minScore: 0, title: "집돌이 · 집순이 명예회원", subtitle: "밤문화와는 거리가 먼 아주 평화로운 일상파시네요!" },
      ],
      questions: [
        {
          question: "클럽이나 라운지에서 테이블 비용을 여러 명이 1/N로 나누어 함께 잡는 모임을 뜻하는 말은?",
          options: ["조각", "바틀 킵", "콜키지", "초이스"],
          answerIndex: 0,
          explanation: "비용을 조각내어 분담한다는 의미에서 '조각(테이블 조각)'이라고 부릅니다.",
        },
        {
          question: "클럽에서 입장료를 내지 않고 MD 명단을 통해 특정 시간대 무료 또는 할인 입장하는 방식은?",
          options: ["게스트 입장", "VIP 프리패스", "조각 입장", "노쇼"],
          answerIndex: 0,
          explanation: "MD의 게스트 리스트에 이름을 올려 입장하는 방식을 '게스트 입장'이라고 합니다.",
        },
        {
          question: "외부에서 가져온 술을 업소에서 마실 때 지불하는 잔·얼음 세팅 비용은?",
          options: ["콜키지 (Corkage)", "티시 (T/C)", "주대", "와리"],
          answerIndex: 0,
          explanation: "코르크(Cork)를 따는 비용에서 유래한 정상적인 요식·바 용어입니다.",
        },
        {
          question: "마시다 남은 양주를 업소에 보관해 두고 다음 방문 때 이어서 마시는 서비스는?",
          options: ["바틀 킵 (Keep)", "콜키지", "로테이션", "선불제"],
          answerIndex: 0,
          explanation: "남은 병(Bottle)을 보관(Keep)해 주는 서비스를 뜻합니다.",
        },
        {
          question: "유흥업소에서 접객원의 테이블 동석 시간에 따라 부과되는 봉사료 약어는?",
          options: ["T/C (티시)", "MD", "VIP", "B2B"],
          answerIndex: 0,
          explanation: "Table Charge의 약자로, 시간당 또는 병당 책정되는 봉사료를 뜻합니다.",
        },
        {
          question: "유흥업소에서 매출액 중 담당 실장·마담에게 돌아가는 수수료 몫을 뜻하는 은어는?",
          options: ["와리", "꽁비", "오봉", "빠꾸"],
          answerIndex: 0,
          explanation: "일본어 '와리아이(비율)'에서 유래한 업계 정산 은어입니다.",
        },
        {
          question: "초이스에 선택되지 못해 실제 테이블에 들어가지 못하고 귀가할 때 지급하는 최소 교통·대기비 은어는?",
          options: ["꽁비", "병티", "완티", "지명비"],
          answerIndex: 0,
          explanation: "대기만 하고 일을 못 했을 때 보전해 주는 소액 경비를 '꽁비'라고 부릅니다.",
        },
        {
          question: "유흥업소에서 술자리 이후 연계된 숙박시설로 이동해 불법 성매매를 하는 장소를 뜻하는 은어는?",
          options: ["구장 / 야구장", "스테이지", "부스", "라운지"],
          answerIndex: 0,
          explanation: "단속과 필터링을 피하기 위해 스포츠 용어로 위장한 불법 성매매 장소 은어입니다.",
        },
        {
          question: "1990~2000년대 경북 구미 지역 유흥가에서 유래해, 외부 이동 없이 방 안에서 직접 성적 서비스를 제공하던 불법 변칙 영업 은어는?",
          options: ["구미식", "요시와라 시스템", "오모테나시", "스웨디시"],
          answerIndex: 0,
          explanation: "서울의 '북창동식'과 함께 룸 내부 하드코어 불법 영업을 가리키던 은어입니다.",
        },
        {
          question: "기대했던 분위기나 퀄리티에 비해 실제 경험이 크게 실망스러웠을 때 쓰는 후기 은어는?",
          options: ["내상", "에이스", "메이드", "뉴페"],
          answerIndex: 0,
          explanation: "마음에 입은 상처에 빗대어 기대 이하의 경험을 '내상 입었다'고 표현합니다.",
        },
        {
          question: "온라인에서 출장 마사지 등을 미끼로 '예약금·안전 보증금'을 먼저 송금하게 한 뒤 잠적하는 범죄 수법은?",
          options: ["선입금 사기", "노쇼", "바틀 킵", "드레스 코드"],
          answerIndex: 0,
          explanation: "피해자가 신고를 망설이는 심리를 악용하는 대표적인 사기 범죄입니다.",
        },
        {
          question: "순수 피로 회복을 제공하는 정상 마사지 숍을 불법 퇴폐 업소와 구분해 부르는 줄임말은?",
          options: ["건마 (건전 마사지)", "오피", "립카페", "휴게텔"],
          answerIndex: 0,
          explanation: "'건전 마사지'의 줄임말이지만, 일부 불법 업소가 홍보 키워드로 악용하기도 해 주의해야 합니다.",
        },
        {
          question: "한 명의 접객원이 한 방에 고정되지 않고 여러 방을 정해진 간격으로 순환하며 접객하는 방식은?",
          options: ["로테 (로테이션)", "독방", "단타", "고정"],
          answerIndex: 0,
          explanation: "Rotation의 줄임말로 상위 업소에서 여러 테이블을 번갈아 들어가는 시스템입니다.",
        },
        {
          question: "업소 내에서 술과 안주를 쟁반에 담아 룸으로 나르는 행위나 쟁반 자체를 뜻하는 일본어 잔재 은어는?",
          options: ["오봉", "사까시", "빠꾸", "진상"],
          answerIndex: 0,
          explanation: "일본어로 쟁반을 뜻하는 '오봉'이 유흥가 서빙 은어로 남아 쓰입니다.",
        },
        {
          question: "대한민국 성매매알선법상 직접적인 성교가 아닌 금전 대가의 유사성행위(핸플·립 등)는 처벌 대상일까?",
          options: ["그렇다: 업주·알선자·이용자 모두 성매매로 형사 처벌 대상이다", "아니다: 직접 성교만 처벌된다", "이용자는 처벌받지 않는다", "건전 간판을 달면 합법이다"],
          answerIndex: 0,
          explanation: "현행법상 금전을 매개로 한 유사성교행위 역시 명백한 성매매 처벌 대상입니다.",
        },
      ],
    },
    {
      title: "커플 소통 · 취향 · 센스 입문 퀴즈",
      description: "파트너와 더 깊고 편안한 시간을 보내기 위한 소통 센스! 8문항으로 가볍게 체크해 보세요.",
      difficulty: QuizDifficulty.LOW,
      sortOrder: 4,
      gradeTitles: [
        { minScore: 90, title: "궁합 100점 커플 멘토", subtitle: "배려와 소통, 텐션까지 모두 갖춘 이상적인 파트너입니다!" },
        { minScore: 75, title: "다정한 센스쟁이", subtitle: "상대의 마음을 잘 읽고 편안한 분위기를 만들 줄 아는 스타일!" },
        { minScore: 55, title: "노력하는 로맨티스트", subtitle: "마음은 진심이지만 조금 더 솔직한 대화가 필요해요." },
        { minScore: 30, title: "눈치 챙겨야 할 연애 초보", subtitle: "밤의 백과 지식 가이드로 센스를 업그레이드해 보세요!" },
        { minScore: 0, title: "솔직함이 무기인 직진러", subtitle: "일단 파트너와 대화 카드부터 꺼내서 이야기를 시작해 봐요!" },
      ],
      questions: [
        {
          question: "파트너에게 민망하지 않게 새로운 성적 취향을 제안할 때 가장 좋은 타이밍과 방식은?",
          options: ["관계 직전이 아닌 일상 대화에서 제3자 이야기처럼 가볍게 꺼내기", "관계 도중 갑자기 말없이 시도해 보기", "왜 못 맞추냐고 지적하며 요구하기", "화났을 때 감정적으로 꺼내기"],
          answerIndex: 0,
          explanation: "침대 밖 편안한 일상에서 Yes/No/Maybe 리스트 등을 활용해 가볍게 대화하는 것이 좋습니다.",
        },
        {
          question: "세이프워드(Safe Word)에서 '노랑(Yellow)' 신호가 의미하는 바는?",
          options: ["조금 세거나 불편하니 속도와 강도를 낮춰달라", "좋으니 계속 진행해 달라", "즉시 모든 행동을 중단해 달라", "조명을 꺼달라"],
          answerIndex: 0,
          explanation: "초록(계속), 노랑(속도/강도 조절), 빨강(즉시 중단)으로 신호를 나눕니다.",
        },
        {
          question: "연인과 스킨십이 줄어들어 어색할 때 '센세이트 포커스(Sensate Focus)'가 권장하는 방법은?",
          options: ["성적 결합 목표 없이 서로의 몸을 천천히 만져주며 감각에 집중하기", "무조건 매일 정해진 횟수로 관계하기", "서로 대화 없이 각자 시간 보내기", "자극적인 이벤트만 바로 시도하기"],
          answerIndex: 0,
          explanation: "'해야 한다'는 성과 불안을 내려놓고 순수한 터치와 친밀감을 회복하는 기법입니다.",
        },
        {
          question: "관계 중 파트너가 삽입 통증(성교통)을 호소할 때 가장 올바른 첫 번째 대처는?",
          options: ["즉시 멈추고 상태를 살핀 뒤 윤활·각도·긴장 상태를 점검한다", "원래 처음엔 아픈 거라며 계속 진행한다", "아무 말 없이 조명을 끈다", "속도를 더 빠르게 올린다"],
          answerIndex: 0,
          explanation: "통증을 참으면 골반저근이 더 경직되므로 즉시 멈추고 원인을 확인해야 합니다.",
        },
        {
          question: "전희를 시작할 때 상대방의 긴장을 푸는 가장 효과적인 접근 순서는?",
          options: ["목선·등·허벅지 등 외곽 부위부터 천천히 터치하며 중심으로 이동하기", "처음부터 가장 민감한 부위만 집중 자극하기", "말없이 바로 본게임으로 들어가기", "강한 압력으로 빠르게 문지르기"],
          answerIndex: 0,
          explanation: "외곽에서 중심으로 천천히 접근해야 심리적 경계가 풀리고 흥분이 자연스럽게 올라옵니다.",
        },
        {
          question: "정상위에서 허리 부담을 줄이고 G스팟 방향 자극을 돕기 위한 간단한 아이템 활용법은?",
          options: ["받는 쪽 엉덩이 아래에 얇고 단단한 쿠션을 받쳐 각도를 살짝 올린다", "베개를 치우고 바닥에서 진행한다", "침대 끝에서 무릎을 90도로 꺾는다", "두꺼운 이불을 얼굴까지 덮는다"],
          answerIndex: 0,
          explanation: "엉덩이 아래 쿠션을 받치면 골반 각도가 15~20도 올라가 편안하면서도 밀착감이 높아집니다.",
        },
        {
          question: "커플 입문용 성인용품 중 손으로 애무하는 동작에 자연스럽게 진동을 더해 부담이 적은 제품은?",
          options: ["핑거 바이브", "대형 스탠드 머신", "고정형 수갑 세트", "실리콘 슬리브"],
          answerIndex: 0,
          explanation: "손가락에 끼우는 핑거 바이브는 토이에 대한 심리적 거부감이 있는 파트너도 편하게 받아들이기 좋습니다.",
        },
        {
          question: "관계가 끝난 직후 상대방이 정서적 소외감을 느끼지 않도록 돕는 최고의 애프터케어는?",
          options: ["바로 스마트폰 보지 않고 5~10분간 포옹하며 다정한 대화 나누기", "끝나자마자 바로 등 돌리고 잠들기", "아쉬웠던 점부터 바로 지적하기", "조용히 방에서 나가기"],
          answerIndex: 0,
          explanation: "관계 직후 짧은 포옹과 필로우 토크는 옥시토신 분비를 유지해 유대감을 크게 높여줍니다.",
        },
      ],
    },
  ];

  for (const q of quizData) {
    const created = await prisma.quizSet.create({
      data: {
        title: q.title,
        description: q.description,
        difficulty: q.difficulty,
        sortOrder: q.sortOrder,
        gradeTitles: q.gradeTitles,
        isActive: true,
        questions: {
          create: q.questions.map((item, idx) => ({
            question: item.question,
            options: item.options,
            answerIndex: item.answerIndex,
            explanation: item.explanation,
            sortOrder: idx + 1,
          })),
        },
      },
    });
    console.log(`Created QuizSet: ${created.title} (${q.questions.length} questions)`);

    // Add 8 realistic initial attempts so avgScore & distribution graph are immediately lively
    const sampleScores = [45, 60, 65, 70, 75, 80, 85, 95];
    for (let i = 0; i < sampleScores.length; i++) {
      const s = sampleScores[i];
      await prisma.quizAttempt.create({
        data: {
          quizSetId: created.id,
          userId: null,
          guestNickname: `지나가는 ${i + 1}번째 밤손님`,
          score: s,
          correctCount: Math.round((s / 100) * q.questions.length),
          totalCount: q.questions.length,
          gradeTitle: q.gradeTitles[2].title,
        },
      });
    }
  }

  console.log("Quiz seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
