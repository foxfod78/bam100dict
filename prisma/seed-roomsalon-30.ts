import { PrismaClient, CategoryTargetType, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const ROOMSALON_TERMS = [
  {
    word: "텐프로 (10%)",
    categorySlug: "culture",
    summary: "고급 룸살롱 업계에서 업소 매출이나 팁의 일정 비율(과거 10% 수수료 관행 등) 또는 최상위권 접객 업태를 지칭하던 은어",
    description:
      "강남 등 일부 고가 유흥업소에서 유래한 은어로, 과거 정산 시 일정 비율을 공제하거나 상위 10% 수준의 외모·접객을 내세운다는 의미로 불렸습니다. 고액 주대와 폐쇄적인 회원제 성격으로 세무·단속 이슈가 자주 거론됩니다.",
    example: "유흥가 업태를 등급별로 나눌 때 언론 기사에서 텐프로라는 표현이 종종 인용돼.",
  },
  {
    word: "텐카페 (Ten Cafe)",
    categorySlug: "culture",
    summary: "기존 텐프로보다 문턱과 가격대를 낮추고 비교적 가벼운 술자리 위주로 운영된다고 표방하는 유흥업소 은어",
    description:
      "고급 룸살롱 형태를 유지하되 일반 주점과 텐프로의 중간 성격으로 분류되는 업계 은어입니다. 명칭에 '카페'가 들어가지만 실제로는 유흥주점 허가 대상인 경우가 많습니다.",
    example: "업계 분류를 설명할 때 텐프로와 퍼블릭 사이의 업태로 텐카페를 언급하곤 해.",
  },
  {
    word: "쩜오 (.5)",
    categorySlug: "culture",
    summary: "텐프로(10%)의 절반 수준이라는 의미의 0.5에서 유래한 유흥업소 등급 은어",
    description:
      "유흥업계 내부에서 업소의 가격대·접객 형태·수수료 체계를 구분할 때 쓰는 은어입니다. 일반 대중에게는 생소하지만 유흥 관련 뉴스나 다큐멘터리에서 업종 구조를 설명할 때 등장합니다.",
    example: "수수료나 주대 기준에 따라 텐프로 아래 단계를 쩜오라고 부르기도 해.",
  },
  {
    word: "셔츠룸",
    categorySlug: "culture",
    summary: "접객원이 와이셔츠 차림으로 응대하는 콘셉트를 내세운 변형 룸살롱 업태 은어",
    description:
      "일반 퍼블릭 룸살롱에서 차별화 콘셉트로 내세운 변형 업태로, 의상 교체 퍼포먼스('인사' 등)를 결합해 운영되며 수위가 높아질 경우 풍속영업 규제 및 성매매알선법 단속 대상이 됩니다.",
    example: "기존 룸살롱에 특정 복장 콘셉트를 결합한 변형 업태 중 하나가 셔츠룸이야.",
  },
  {
    word: "레깅스룸",
    categorySlug: "culture",
    summary: "접객원이 레깅스 복장을 착용하고 응대하는 콘셉트의 변형 유흥주점 은어",
    description:
      "셔츠룸과 유사하게 특정 복장 콘셉트를 앞세운 변종 룸살롱 형태입니다. 유흥주점 영업 범위를 벗어나 불법 유사성행위가 이루어질 경우 현행법상 형사 처벌 대상입니다.",
    example: "복장 콘셉트를 앞세운 변종 유흥업소 사례로 레깅스룸이 뉴스에 보도되곤 해.",
  },
  {
    word: "란제리룸",
    categorySlug: "culture",
    summary: "접객원이 속옷·란제리 차림으로 응대하는 고수위 변종 룸살롱 은어",
    description:
      "노출 수위가 높은 복장 콘셉트를 표방하는 불법·변종 유흥업태로, 공연음란 또는 성매매알선법 위반으로 집중 단속 대상이 되는 경우가 많습니다.",
    example: "일반 주점의 범위를 넘는 고수위 변종 업태는 대부분 불법 단속 대상이야.",
  },
  {
    word: "북창동식",
    categorySlug: "culture",
    summary: "과거 서울 북창동 유흥가에서 유래해, 룸 안에서 직접적인 노출 쇼와 성적 서비스를 진행하던 변종 룸살롱 방식",
    description:
      "1990~2000년대 서울 중구 북창동 일대에서 성행했던 하드코어 변종 유흥 방식을 일컫는 말입니다. 외부 이동 없이 방 안에서 즉각적인 유사성행위·성매매가 이루어져 대표적인 불법 업태로 단속되었습니다.",
    example: "구미식과 함께 과거 유흥가 변종 영업 방식을 설명할 때 북창동식이라는 표현이 쓰여.",
  },
  {
    word: "인사 (업소 은어)",
    categorySlug: "culture",
    summary: "변종 룸살롱 등에서 초이스 직후 신고식처럼 진행하는 특정 퍼포먼스나 수위 높은 접객 절차를 뜻하는 은어",
    description:
      "일상적인 안부 인사와 달리, 일부 유흥업소에서는 방에 처음 착석할 때 정해진 순서에 따라 복장을 갈아입거나 스킨십을 유도하는 일종의 신고식 루틴을 '인사'라는 은어로 부릅니다.",
    example: "변종 업소에서 첫 착석 직후 진행하는 루틴을 은어로 인사라고 부르기도 해.",
  },
  {
    word: "병티 (병 T/C)",
    categorySlug: "culture",
    summary: "시간 단위가 아니라 주문한 술병 수량에 비례해 접객 비용(T/C)을 산정하는 정산 방식 은어",
    description:
      "보통 시간당 책정되는 T/C(Table Charge)와 달리, 양주 등 병 단위 주류를 추가할 때마다 접객 비용이 함께 올라가는 업소 정산 방식을 가리키는 업계 은어입니다.",
    example: "시간제 계산이 아니라 술병 수에 맞춰 비용이 붙는 구조를 병티라고 해.",
  },
  {
    word: "완티 (완 T/C)",
    categorySlug: "culture",
    summary: "정해진 1타임(보통 1시간 내외)을 온전히 채웠을 때 지급되는 기본 T/C 전액을 뜻하는 은어",
    description:
      "업소에서 접객원의 근무 시간을 기준으로 정산할 때, 중간에 나오거나 짧게 머문 '반티'와 구분해 1타임 전체를 채웠음을 뜻하는 말입니다.",
    example: "정해진 타임 시간을 모두 채우고 정산받는 경우를 완티라고 불러.",
  },
  {
    word: "반티 (반 T/C)",
    categorySlug: "culture",
    summary: "1타임 기준 시간의 절반 이하만 머물거나 중도 교체될 때 절반 수준으로 산정하는 T/C 은어",
    description:
      "업소 내 정산 시 기준 타임이 끝나기 전에 방에서 나오거나 다른 인원으로 교체될 때 절반 단위 비용만 계산하는 관행을 뜻합니다.",
    example: "초반에 자리에서 나오게 되어 절반만 정산되는 상황을 반티라고 표현해.",
  },
  {
    word: "꽁비 (교통비 / 헛걸음비)",
    categorySlug: "culture",
    summary: "초이스에 선택되지 않거나 대기만 하고 실제 방에 들어가지 못했을 때 지급하는 최소 대기·교통비 은어",
    description:
      "'공짜 비용' 또는 '공친 비용'에서 유래한 업계 은어로, 출근 후 실제 테이블에 배정되지 못하고 귀가할 때 보도방이나 업소 측에서 일부 보전해 주는 경비를 뜻합니다.",
    example: "하루 종일 대기만 하고 일을 못 잡으면 꽁비만 받고 돌아가는 경우도 있대.",
  },
  {
    word: "와리 (수수료 / 몫)",
    categorySlug: "culture",
    summary: "일본어 '와리아이(비율)'에서 유래한 말로, 매출액 중 담당 실장·마담·업소가 나누어 갖는 일정 비율의 커미션 은어",
    description:
      "유흥업계뿐 아니라 일부 영업직에서도 쓰이는 일본어 잔재 은어입니다. 주대나 T/C 매출에서 소개·관리를 맡은 담당자에게 돌아가는 수수료 몫을 뜻합니다.",
    example: "담당 실장에게 떨어지는 매출 수수료를 업계에서는 와리라고 부르곤 해.",
  },
  {
    word: "로테 (로테이션)",
    categorySlug: "culture",
    summary: "한 명의 접객원이 한 방에 고정되지 않고 여러 방을 정해진 시간 간격으로 순환하며 접객하는 방식",
    description:
      "'로테이션(Rotation)'의 줄임말로, 주로 텐프로·텐카페 등 상위 업소에서 한 테이블에 여러 방을 번갈아 들어가며 술자리를 맞추는 시스템을 가리킵니다.",
    example: "한 방에만 묶여 있지 않고 여러 테이블을 돌며 접객하는 방식을 로테라고 해.",
  },
  {
    word: "에이스 (Ace)",
    categorySlug: "culture",
    summary: "업소 내에서 지명 횟수나 인기, 매출 기여도가 가장 높은 핵심 인물을 가리키는 은어",
    description:
      "카드 게임의 최고 패(Ace)에서 유래한 말로, 유흥업소에서는 손님들의 선택과 지명이 가장 많이 몰리는 간판급 접객원을 뜻할 때 쓰입니다.",
    example: "어느 업소나 단골 손님들의 지명이 집중되는 에이스가 있기 마련이야.",
  },
  {
    word: "메이드 (Made)",
    categorySlug: "culture",
    summary: "초이스 과정을 거쳐 손님과 접객원 배정이 최종 성사된 상태를 뜻하는 은어",
    description:
      "영어 'Made(만들어졌다, 성사되었다)'에서 온 업계 표현으로, 방 배정이 확정되어 실제 술자리가 시작되는 순간을 가리킵니다.",
    example: "몇 차례 초이스 끝에 겨우 메이드가 되어서 자리에 앉았대.",
  },
  {
    word: "빠꾸 (거절)",
    categorySlug: "culture",
    summary: "일본어 '백(Back)'의 일본식 발음에서 유래한 말로, 초이스 과정에서 선택받지 못하고 되돌아 나오는 것",
    description:
      "일상 속 건설·사무 현장에서도 '반려'라는 뜻으로 쓰이는 일본어 잔재 속어이며, 유흥업소에서는 방에 들어갔다가 선택되지 못하거나 중도 교체되어 나오는 상황을 뜻합니다.",
    example: "초이스에서 선택받지 못하고 대기실로 돌아오는 걸 은어로 빠꾸라고 부른대.",
  },
  {
    word: "출근부",
    categorySlug: "culture",
    summary: "해당 날짜에 업소에 출근해 대기 중인 접객원들의 목록과 인원 현황을 정리한 내부 명단",
    description:
      "실장이나 마담이 당일 근무 가능한 인원을 파악하고 예약 손님에게 인원 규모를 안내할 때 참고하는 일일 근무자 리스트를 말합니다.",
    example: "주말에는 평일보다 출근부 인원이 적거나 많은 편차를 보인다고 해.",
  },
  {
    word: "사이즈 (업소 은어)",
    categorySlug: "culture",
    summary: "유흥업소 맥락에서 접객원의 외모·체형·스타일 등 전반적인 비주얼 수준을 평가할 때 쓰는 업계 은어",
    description:
      "원래 치수·크기를 뜻하는 영어이지만, 룸살롱 등에서는 사람의 외적 조건을 상품화·등급화해 지칭하는 은어로 굳어졌습니다.",
    example: "사람의 외모를 등급처럼 부르는 업소 은어 중 하나가 사이즈야.",
  },
  {
    word: "마인드 (업소 은어)",
    categorySlug: "culture",
    summary: "유흥업소에서 접객원의 친절도, 분위기 호응도, 또는 스킨십 허용 수준을 에둘러 표현할 때 쓰는 은어",
    description:
      "본래 정신 자세를 뜻하는 말이지만, 업계에서는 손님 응대 태도가 적극적이거나 수위 요구에 잘 맞춰준다는 의미의 은어로 사용됩니다.",
    example: "단순 외모보다 분위기를 잘 맞춰주는 태도를 업소에서는 마인드가 좋다고 표현해.",
  },
  {
    word: "터치 (업소 은어)",
    categorySlug: "culture",
    summary: "룸살롱 등 유흥 공간에서 허용되거나 암묵적으로 이루어지는 신체 접촉의 수위를 가리키는 말",
    description:
      "어느 선까지의 스킨십이 허용되는지를 두고 업소 형태(퍼블릭, 셔츠룸, 하드코어 등)에 따라 구분하며, 과도한 강제 접촉은 형법상 강제추행으로 처벌될 수 있습니다.",
    example: "허용 범위를 넘는 일방적 터치는 업소 내에서도 엄격히 제지당하거나 법적 문제가 돼.",
  },
  {
    word: "노터치 (No Touch)",
    categorySlug: "culture",
    summary: "접객원과 손님 간 불필요한 신체 접촉을 금지하고 대화·가창 위주로만 이용하도록 정한 업소 운영 원칙",
    description:
      "일반 토킹바, 건전 노래주점, 일부 정통 퍼블릭 등에서 불법 성추행·변종 영업 시비를 막기 위해 내거는 기본 규칙입니다.",
    example: "노터치 원칙을 어기고 무리한 스킨십을 시도하면 퇴장 조치될 수 있어.",
  },
  {
    word: "2차 (업소 은어)",
    categorySlug: "culture",
    summary: "1차 술자리 이후 업소 외부 숙박시설 등으로 자리를 옮겨 불법 성매매로 이어지는 행위를 가리키는 은어",
    description:
      "일반 회식에서 '2차 간다'고 할 때와 달리, 유흥업소 맥락에서는 술자리 후 금전을 매개로 한 성교(성매매)를 뜻하는 대표적 은어입니다. 현행 성매매알선법 위반으로 업주·알선자·매수자 모두 처벌 대상입니다.",
    example: "수사 기관이나 보도자료에서도 유흥업소 연계 성매매를 설명할 때 2차라는 은어를 인용해.",
  },
  {
    word: "진상 (업소 은어)",
    categorySlug: "culture",
    summary: "과도한 음주 후 폭언·폭행·무리한 스킨십 요구·요금 시비 등을 일으켜 영업을 방해하는 문제 이용자",
    description:
      "서비스업 전반에서 쓰이는 비속어로, 유흥업소에서는 주사를 부리거나 합의되지 않은 행위를 강요해 블랙리스트에 오르는 손님을 지칭합니다.",
    example: "약속된 규정을 무시하고 억지를 부리는 진상 손님은 출입이 제한돼.",
  },
  {
    word: "삐끼 (호객꾼)",
    categorySlug: "culture",
    summary: "유흥가 거리에서 지나가는 행인에게 말을 걸어 업소로 끌어들이는 호객 행위자를 뜻하는 속어",
    description:
      "과거 '호객꾼(객을 끌어들이는 사람)'을 가리키던 속어로, 허가 없이 도로에서 호객 행위를 하는 것은 경범죄 처벌법 및 식품위생법 위반 단속 대상입니다.",
    example: "번화가 골목에서 명함을 돌리며 호객하는 사람을 예전부터 삐끼라고 불렀어.",
  },
  {
    word: "1부 / 2부 (영업 시간대)",
    categorySlug: "culture",
    summary: "초저녁부터 자정 전후까지의 '1부'와 새벽~아침까지 이어지는 '2부'로 나뉘는 유흥업소 시간대 구분",
    description:
      "일부 대형 룸살롱이나 가라오케는 저녁 회식 손님이 많은 1부와, 1부 종료 후 늦은 밤~새벽에 찾아오는 손님을 받는 2부로 인력과 주대 체계를 나누어 운영합니다.",
    example: "늦은 새벽 시간대 영업을 업계에서는 보통 2부 타임이라고 불러.",
  },
  {
    word: "쇼타임 (업소 은어)",
    categorySlug: "culture",
    summary: "일부 변종 유흥업소에서 방 안 조명 등을 바꾸고 특정 퍼포먼스나 노출 이벤트를 진행하는 시간을 일컫는 은어",
    description:
      "원래 공연 시작 시간을 뜻하는 영어이지만, 하드코어 변종 업소에서는 불법적인 노출 쇼나 유사성행위 직전 분위기를 띄우는 단계를 지칭하는 은어로 쓰입니다.",
    example: "단속 뉴스에서 변종 업소의 불법 영업 수법을 설명할 때 쇼타임이라는 용어가 나오곤 해.",
  },
  {
    word: "독방 (단독 룸)",
    categorySlug: "culture",
    summary: "일행 없이 손님 1인이 혼자 룸을 이용하거나, 접객원이 다른 방을 돌지 않고 한 방만 전담하는 형태",
    description:
      "여러 명이 함께 가는 일반 모임과 달리 1인 방문객이 이용하는 방을 뜻하거나, 로테이션 없이 한 테이블에만 전담 배정되는 근무 형태를 가리킬 때 사용합니다.",
    example: "혼자 방문해 조용히 술 한잔하는 손님을 위해 독방 세팅을 해준다고 해.",
  },
  {
    word: "추가 타임 (연장 T/C)",
    categorySlug: "culture",
    summary: "기본 이용 시간이 끝난 뒤 자리를 더 이어가기 위해 시간 단위로 비용을 추가 결제하는 것",
    description:
      "기본 주대와 초기 T/C 시간이 종료될 때쯤 담당 실장이 연장 여부를 확인하며, 연장 시 1시간 단위로 추가 T/C와 주류가 발생할 수 있습니다.",
    example: "이야기가 길어져서 기본 시간이 지나면 추가 타임 비용이 자동으로 붙게 돼.",
  },
  {
    word: "선수 (업소 은어)",
    categorySlug: "culture",
    summary: "호스트바(여성 전용 유흥주점)에서 여성 손님을 접객하는 남성 접대원을 가리키는 은어",
    description:
      "여성 고객을 대상으로 하는 호스트바나 정빠 등에서 남성 접객원을 통칭할 때 쓰는 업계 은어입니다. 룸살롱의 여성 접객원을 부르는 호칭과 대비되어 쓰입니다.",
    example: "호스트바 문화를 다룬 방송이나 기사에서는 남성 접객원을 선수라고 지칭해.",
  },
  {
    word: "고정 (상주 출근)",
    categorySlug: "culture",
    summary: "보도방 등을 통해 여러 업소를 돌지 않고 특정 한 업소에만 소속되어 상주 출근하는 근무 형태",
    description:
      "유흥업소에서 필요할 때마다 외부 인력을 부르는 '보도' 형태와 달리, 특정 룸살롱이나 가라오케에 전속처럼 출근해 대기하는 인력을 가리키는 업계 용어입니다.",
    example: "외부에서 부르는 인력보다 업소에 고정으로 출근하는 인원이 주를 이루는 곳도 있어.",
  },
  {
    word: "캔슬비 (취소 위약금)",
    categorySlug: "culture",
    summary: "초이스가 성사되어 착석한 뒤 짧은 시간 안에 중도 취소하거나 돌려보낼 때 발생하는 최소 비용",
    description:
      "손님 측 변심 등으로 배정 직후 자리를 취소할 경우, 해당 인원이 다른 방에 들어갈 기회를 잃은 것에 대한 보상 차원에서 청구되는 일정 금액을 뜻합니다.",
    example: "방에 들어온 지 얼마 되지 않아 돌려보내면 캔슬비가 청구될 수 있다고 안내하더라.",
  },
  {
    word: "지명비 (지명 비용)",
    categorySlug: "culture",
    summary: "초이스를 거치지 않고 특정 접객원을 미리 지정해 부를 때 기본 T/C 외에 추가로 붙는 비용",
    description:
      "단골 손님이 이전에 보았던 인원을 다시 지정('지명')해 자리에 부를 때 적용되는 추가 요금 체계를 뜻하는 업소 용어입니다.",
    example: "원하는 인원을 미리 예약해 부르면 기본 요금 외에 지명비가 추가되는 곳이 있어.",
  },
  {
    word: "오봉 (쟁반 · 서빙)",
    categorySlug: "culture",
    summary: "일본어 '오봉(쟁반)'에서 유래한 말로, 웨이터가 술과 안주를 쟁반에 담아 룸으로 나르는 행위나 쟁반 자체를 뜻하는 은어",
    description:
      "과거 주점과 유흥업소 홀 서빙 문화에 남아 있는 일본어 잔재 용어입니다. 주로 룸살롱·나이트클럽 등에서 웨이터의 서빙 업무를 가리킬 때 쓰입니다.",
    example: "웨이터들이 술과 얼음을 한꺼번에 쟁반에 받쳐 나르는 걸 오봉 나른다고 표현해.",
  },
  {
    word: "술상 (기본 세팅)",
    categorySlug: "culture",
    summary: "주류 주문 시 기본적으로 함께 제공되는 과일·마른안주·얼음·음료 등의 테이블 구성을 뜻하는 말",
    description:
      "룸살롱이나 노래주점 이용 시 별도 요리 안주 외에 기본 주대에 포함되어 나오는 테이블 세팅을 통칭하는 표현입니다.",
    example: "양주 한 병을 시키면 과일과 얼음이 포함된 기본 술상이 먼저 들어와.",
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

  for (const item of ROOMSALON_TERMS) {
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
