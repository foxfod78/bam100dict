import { prisma } from "./prisma";
import {
  generateAiText,
  getAiConfigRaw,
  parseJsonPost,
  stripHtmlTags,
} from "./ai-client";
import { checkAndMarkScheduleSlotDue } from "./bot-times";

const STORY_POST_POOL: Array<{ title: string; content: string }> = [
  {
    title: "처음 만나는 사람이랑 대화할 때 제일 호감 가는 포인트가 뭔가요?",
    content:
      "소개팅이든 모임이든 첫인상에서 결국 오래 기억에 남는 건 외모보다 대화 태도인 것 같아요.\n\n1. 내 말을 끊지 않고 잘 들어주는 리액션\n2. 가벼운 유머와 센스 있는 말투\n3. 지나치게 선 넘지 않는 매너\n4. 솔직하고 담백한 자기 표현\n\n다들 몇 번에 제일 끌리시나요? 댓글로 번호 남겨주세요!",
  },
  {
    title: "연애할 때 연락 빈도, 하루 몇 번이 적당하다고 생각하세요?",
    content:
      "어떤 사람은 1시간마다 안부를 궁금해하고, 어떤 사람은 퇴근 후 자기 전 한 통이면 충분하다고 하더라고요.\n\n1. 틈날 때마다 수시로 카톡\n2. 아침·점심·퇴근·자기 전 3~4번\n3. 하루에 자기 전 통화 1번이면 충분\n4. 각자 바쁠 땐 굳이 안 해도 OK\n\n여러분은 몇 번 스타일인가요?",
  },
  {
    title: "밤에 잠 안 올 때 다들 주로 뭐 하시나요?",
    content:
      "새벽 1시 넘어가면 이상하게 머리가 맑아지면서 괜히 폰만 붙잡고 있게 되네요.\n\n오늘 밤은 밤의 백과 용어 사전이랑 밤의 칼럼 정독하다가 시간 가는 줄 몰랐습니다.\n다들 불면의 밤을 보내는 나만의 루틴이 있으신가요?",
  },
  {
    title: "오래 만난 커플에게 설렘을 유지하는 비결이 있을까요?",
    content:
      "편안함이 커질수록 처음 같은 긴장감이나 설렘은 조금씩 줄어드는 게 자연스럽긴 하죠.\n\n그래도 가끔은 낯선 동네로 데이트 가거나 평소와 다른 분위기 만들어 보는 게 효과가 크더라고요.\n장기 연애 중인 분들, 여러분만의 노하우가 궁금합니다!",
  },
  {
    title: "썸 탈 때 '이건 확실히 그린라이트다' 싶은 행동",
    content:
      "괜히 혼자 착각했다가 민망해질까 봐 조심스러울 때가 많죠.\n\n1. 바쁜데도 먼저 약속 날짜를 구체적으로 잡는다\n2. 사소한 취향을 기억했다가 챙겨준다\n3. 단둘이 만났을 때 눈을 피하지 않고 잘 웃는다\n4. 집에 잘 들어갔는지 먼저 연락한다\n\n여러분이 확신했던 결정적 시그널은 몇 번이었나요?",
  },
  {
    title: "솔직히 연인 사이에 '하얀 거짓말'은 필요하다 vs 절대 안 된다",
    content:
      "기분 상하지 말라고 살짝 돌려 말하는 배려와, 나중에 들통나면 더 크게 싸우는 거짓말 사이가 늘 어렵습니다.\n\n1. 분위기 망치지 않는 선의의 거짓말은 필요하다\n2. 아무리 사소해도 사실대로 말하는 게 낫다\n\n다들 어느 쪽을 더 선호하시나요?",
  },
  {
    title: "호캉스 vs 글램핑, 커플 여행으로 더 끌리는 곳은?",
    content:
      "기념일이나 주말에 1박 2일로 다녀오려고 고민 중인데 선택지가 딱 두 개로 좁혀졌습니다.\n\n1. 시원한 에어컨 + 조식 + 룸서비스 완벽한 호캉스\n2. 불멍 + 바베큐 + 밤하늘 감성 충만한 글램핑\n\n댓글로 1번/2번 골라주세요!",
  },
];

const STORY_COMMENT_POOL = [
  "공감합니다! 결국 서로 편하게 이야기할 수 있는 게 제일 중요하더라고요.",
  "저는 개인적으로 2번에 한 표 던집니다. 적당한 선을 지키는 게 오래 가요.",
  "은근히 고민되는 주제네요. 다른 분들 의견도 궁금합니다!",
  "맞아요, 사소한 배려 하나가 분위기를 완전히 바꾸는 것 같아요.",
  "저도 비슷한 경험이 있어서 한참 고개 끄덕이면서 읽었습니다.",
  "좋은 질문이네요! 이런 얘기 편하게 나눌 수 있는 공간이 있어 반갑습니다.",
];

const GUIDE_POST_POOL: Array<{ title: string; content: string }> = [
  {
    title: "성인 관계에서 호감도를 높이는 대화 습관 5가지",
    content:
      "상대방과의 친밀감은 화려한 말솜씨보다 편안한 호흡과 경청에서 시작됩니다.\n\n1. 닫힌 질문 대신 열린 질문 쓰기\n'밥 먹었어요?'보다 '오늘 하루 중 제일 좋았던 순간이 뭐예요?'처럼 상대의 감정을 끌어내는 질문이 대화를 깊게 만듭니다.\n\n2. 속도 맞추기(미러링)\n상대가 차분하고 조용한 톤이면 내 목소리 크기도 살짝 낮춰 안정감을 주는 것이 좋습니다.\n\n3. 적절한 여백 두기\n어색함을 피하려고 쉴 새 없이 말하기보다, 짧은 침묵을 여유롭게 받아들이는 태도가 훨씬 매력적으로 보입니다.\n\n4. 구체적인 칭찬 건네기\n막연한 외모 칭찬보다 '설명하는 방식이 참 다정하시네요'처럼 태도와 센스를 짚어주는 칭찬이 오래 기억에 남습니다.\n\n5. 존중하는 거절의 태도\n상대가 원치 않는 주제나 속도를 보일 때 쿨하게 수용해 주는 모습이 가장 큰 신뢰를 만듭니다.",
  },
  {
    title: "분위기 좋은 첫 데이트 장소 고르는 현실적인 체크리스트",
    content:
      "첫 만남의 성패는 서로 얼마나 부담 없이 눈을 맞추고 대화에 집중할 수 있는지에 달려 있습니다.\n\n1. 테이블 간격과 소음 수준\n너무 조용해 옆 테이블에 다 들리는 곳도, 음악이 너무 커 소리쳐야 하는 곳도 피하세요. 잔잔한 배경음악이 깔린 라운지나 바가 이상적입니다.\n\n2. 1차 이후 자연스러운 2차 동선\n식사 후 도보 5~10분 이내에 가벼운 산책코스나 칵테일 바가 있으면 흐름이 끊기지 않습니다.\n\n3. 조명의 힘\n강한 형광등보다는 은은한 전구색 간접 조명이 훨씬 편안하고 호감 가는 인상을 만듭니다.\n\n4. 예약 가능 여부 확인\n주말 저녁 웨이팅은 서로의 에너지를 빠르게 소진시킵니다. 미리 예약 가능한 곳을 준비해 두는 센스가 큰 점수를 줍니다.",
  },
  {
    title: "건강한 성생활을 위한 수면 · 식단 · 스트레스 관리 기본기",
    content:
      "몸의 컨디션과 호르몬 균형은 평소 생활 습관에서 그대로 드러납니다.\n\n1. 숙면 7시간 이상 확보\n수면이 부족하면 피로물질이 쌓이고 활력과 호르몬 분비가 눈에 띄게 떨어집니다. 잠들기 전 스마트폰 사용을 줄이는 것만으로도 수면의 질이 달라집니다.\n\n2. 혈액순환을 돕는 식습관\n과도한 나트륨과 야식, 지나친 음주는 미세 혈관 기능을 저하시킵니다. 채소, 견과류, 충분한 수분 섭취를 꾸준히 유지하세요.\n\n3. 가벼운 유산소와 하체 근력\n일주일에 3번 30분 빠르게 걷기와 스쿼트·브릿지 같은 하체 운동은 골반 혈류 개선에 큰 도움이 됩니다.\n\n4. 스트레스 신호 인식하기\n심리적 긴장이 높아지면 의욕과 집중력이 함께 떨어집니다. 완벽하게 잘해야 한다는 부담감을 내려놓고 편안한 교감에 집중해 보세요.",
  },
];

const GUIDE_COMMENT_POOL = [
  "핵심만 깔끔하게 정리되어 있어서 읽기 아주 편하네요. 잘 참고하겠습니다!",
  "평소 놓치고 있던 부분이 있었는데 덕분에 다시 점검해 봅니다.",
  "이런 실용적인 칼럼 자주 올라왔으면 좋겠어요. 좋아요 누르고 갑니다!",
  "차분하고 객관적으로 설명해 주셔서 도움이 많이 됐습니다.",
];

const TERM_COMMENT_POOL = [
  "뉴스나 커뮤니티에서 보고 궁금했던 표현인데 깔끔하게 이해됐어요!",
  "뜻이랑 예문이 같이 있으니까 맥락 파악하기 훨씬 쉽네요.",
  "헷갈리기 쉬운 개념인데 객관적으로 잘 정리되어 있어 좋았습니다.",
  "어디 물어보기 애매했던 단어였는데 덕분에 정확히 알고 갑니다.",
  "좋은 정보 감사합니다! 주변 친구들이 물어보면 공유해 줘야겠네요.",
];

function getKstStartOfDay(date: Date): Date {
  const kstMs = date.getTime() + 9 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  kstDate.setUTCHours(0, 0, 0, 0);
  return new Date(kstDate.getTime() - 9 * 60 * 60 * 1000);
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export interface BotRunSummary {
  scheduleId: string;
  scheduleName: string;
  executed: Array<{
    board: string;
    action: string;
    accountNick: string;
    targetTitle: string;
  }>;
  skippedReason?: string;
}

async function generateStoryPostWithAi(
  existingTitles: string[]
): Promise<{ title: string; content: string } | null> {
  const recentSample = existingTitles.slice(0, 15).join(" / ");
  const prompt = [
    "성인 커뮤니티 '밤의 이야기' 자유게시판에 올릴 새 게시글 1개를 작성해 주세요.",
    "주제 예시: 연애 심리, 소개팅/데이트 에피소드, 성인들의 소소한 고민, 밸런스 게임, 밤의 라이프스타일, 인간관계 팁.",
    recentSample ? `아래 기존 제목과 겹치지 않게 새 주제로 작성하세요: ${recentSample}` : "",
    "조건:",
    "- 분량: 250~700자, 자연스러운 커뮤니티 말투(줄바꿈 적극 활용, HTML 금지)",
    "- 댓글을 유도하는 질문이나 선택지(1~3번) 포함",
    '- 반드시 아래 JSON 형식으로만 응답하세요: {"title":"제목","content":"본문"}',
  ]
    .filter(Boolean)
    .join("\n");

  const raw = await generateAiText({ prompt, maxTokens: 900, temperature: 0.9 });
  return parseJsonPost(raw);
}

async function generateGuidePostWithAi(
  existingTitles: string[]
): Promise<{ title: string; content: string } | null> {
  const recentSample = existingTitles.slice(0, 15).join(" / ");
  const prompt = [
    "성인 정보 칼럼 게시판 '밤의 칼럼'에 올릴 실용적인 칼럼 1편을 작성해 주세요.",
    "주제 예시: 건강한 관계 소통법, 성건강·위생·수면 관리, 데이트·분위기 연출 팁, 심리 및 커뮤니케이션.",
    recentSample ? `아래 기존 제목과 겹치지 않게 새 주제로 작성하세요: ${recentSample}` : "",
    "조건:",
    "- 분량: 900~1,800자, 친근하지만 신뢰감 있는 설명체(소제목/번호 목록 활용, HTML 금지)",
    "- 선정적·불법적 표현 없이 객관적이고 유익하게 작성",
    '- 반드시 아래 JSON 형식으로만 응답하세요: {"title":"제목","content":"본문"}',
  ]
    .filter(Boolean)
    .join("\n");

  const raw = await generateAiText({ prompt, maxTokens: 1600, temperature: 0.75 });
  return parseJsonPost(raw);
}

async function generateCommentWithAi({
  kind,
  title,
  snippet,
}: {
  kind: "story" | "guide" | "term";
  title: string;
  snippet?: string;
}): Promise<string | null> {
  const label =
    kind === "story"
      ? "자유게시판(밤의 이야기) 글"
      : kind === "guide"
        ? "정보 칼럼(밤의 칼럼) 글"
        : "성인 용어 사전 항목";
  const prompt = [
    `아래 ${label}에 어울리는 자연스러운 한국어 댓글을 딱 1개만 작성해 주세요.`,
    `제목/용어: ${title}`,
    snippet ? `내용 일부: ${snippet.slice(0, 350)}` : "",
    "조건: 1~2문장(20~90자), HTML/따옴표 없이 댓글 본문만 출력, 너무 광고 같거나 딱딱하지 않게 자연스러운 말투.",
  ]
    .filter(Boolean)
    .join("\n");

  const raw = await generateAiText({ prompt, maxTokens: 180, temperature: 0.85 });
  const cleaned = stripHtmlTags(raw).replace(/^["']|["']$/g, "").trim();
  return cleaned ? cleaned.slice(0, 200) : null;
}

export async function runBotSchedules({
  scheduleId,
  force = false,
}: {
  scheduleId?: string;
  force?: boolean;
} = {}): Promise<BotRunSummary[]> {
  const now = new Date();
  const kstTodayStart = getKstStartOfDay(now);
  const aiConfig = await getAiConfigRaw();
  const useAi = Boolean(aiConfig?.isEnabled && aiConfig?.apiKey?.trim());

  const schedules = await prisma.botSchedule.findMany({
    where: scheduleId
      ? { id: scheduleId }
      : {
          isActive: true,
          startAt: { lte: now },
          endAt: { gte: now },
        },
  });

  const results: BotRunSummary[] = [];

  for (const sched of schedules) {
    const summary: BotRunSummary = {
      scheduleId: sched.id,
      scheduleName: sched.name,
      executed: [],
    };

    if (!force && (!sched.isActive || now < sched.startAt || now > sched.endAt)) {
      summary.skippedReason = "비활성 상태이거나 활동 기간 외입니다.";
      results.push(summary);
      continue;
    }

    if (!force) {
      const slotCheck = await checkAndMarkScheduleSlotDue(sched.id, now);
      if (!slotCheck.due) {
        summary.skippedReason = slotCheck.reason || "지정된 활동 시간이 아닙니다.";
        results.push(summary);
        continue;
      }
    }

    const accountIds = Array.isArray(sched.accountIds)
      ? (sched.accountIds as string[]).filter((id) => typeof id === "string" && id.trim())
      : [];

    if (accountIds.length === 0) {
      summary.skippedReason = "지정된 활동 계정이 없습니다.";
      results.push(summary);
      continue;
    }

    const accounts = await prisma.user.findMany({
      where: { id: { in: accountIds }, status: "ACTIVE" },
      select: { id: true, nickname: true, role: true, level: true },
    });

    if (accounts.length === 0) {
      summary.skippedReason = "사용 가능한 활성 계정이 없습니다.";
      results.push(summary);
      continue;
    }

    // Preserve configured order for round-robin rotation
    const orderedAccounts = accountIds
      .map((id) => accounts.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));

    let nextIdx = sched.nextAccountIdx || 0;
    const pickNextAccount = (requireGuideEligible = false) => {
      if (requireGuideEligible) {
        const eligible = orderedAccounts.filter((a) => a.role === "ADMIN" || a.level >= 10);
        if (eligible.length > 0) {
          const chosen = eligible[nextIdx % eligible.length];
          nextIdx++;
          return chosen;
        }
        return null;
      }
      const chosen = orderedAccounts[nextIdx % orderedAccounts.length];
      nextIdx++;
      return chosen;
    };

    const todayLogs = await prisma.botExecutionLog.groupBy({
      by: ["board"],
      where: {
        scheduleId: sched.id,
        createdAt: { gte: kstTodayStart },
      },
      _count: { board: true },
    });
    const countMap = new Map(todayLogs.map((l) => [l.board, l._count.board]));

    // 1. 밤의 이야기 (stories)
    const storiesDoneToday = countMap.get("stories") ?? 0;
    if (
      (sched.storiesWrite || sched.storiesComment) &&
      storiesDoneToday < sched.storiesDailyLimit
    ) {
      const doPost =
        sched.storiesWrite && (!sched.storiesComment || Math.random() < 0.5);

      if (doPost) {
        const allTitles = (
          await prisma.storyPost.findMany({
            orderBy: { seqNo: "desc" },
            take: 50,
            select: { title: true },
          })
        ).map((p) => p.title.trim());
        const existingTitles = new Set(allTitles);
        let sourceTag = "기본풀";
        let chosenContent: { title: string; content: string } | null = null;
        if (useAi) {
          try {
            chosenContent = await generateStoryPostWithAi(allTitles);
            if (chosenContent) sourceTag = "AI";
          } catch (err) {
            console.error("AI story post generation failed, falling back:", err);
          }
        }
        if (!chosenContent) {
          const candidates = STORY_POST_POOL.filter((p) => !existingTitles.has(p.title.trim()));
          chosenContent =
            candidates.length > 0
              ? pickRandom(candidates)
              : {
                  title: `${pickRandom(STORY_POST_POOL).title} (${now.getMonth() + 1}/${now.getDate()})`,
                  content: pickRandom(STORY_POST_POOL).content,
                };
        }
        const account = pickNextAccount(false);
        if (account) {
          const post = await prisma.storyPost.create({
            data: {
              title: chosenContent.title,
              content: chosenContent.content,
              authorId: account.id,
              isVisible: true,
              isPinned: false,
            },
          });
          await prisma.botExecutionLog.create({
            data: {
              scheduleId: sched.id,
              board: "stories",
              action: "POST",
              targetId: post.id,
              targetTitle: post.title,
              accountId: account.id,
              accountNick: account.nickname,
              summary: `밤의 이야기 새 글 등록 (${sourceTag})`,
            },
          });
          summary.executed.push({
            board: "stories",
            action: "POST",
            accountNick: account.nickname,
            targetTitle: post.title,
          });
        }
      } else if (sched.storiesComment) {
        const recentPosts = await prisma.storyPost.findMany({
          where: { isVisible: true },
          orderBy: { seqNo: "desc" },
          take: 15,
          select: { id: true, title: true, content: true },
        });
        const target = recentPosts.length > 0 ? pickRandom(recentPosts) : null;
        const account = pickNextAccount(false);
        if (target && account) {
          let sourceTag = "기본풀";
          let text: string | null = null;
          if (useAi) {
            try {
              text = await generateCommentWithAi({
                kind: "story",
                title: target.title,
                snippet: target.content,
              });
              if (text) sourceTag = "AI";
            } catch (err) {
              console.error("AI story comment generation failed, falling back:", err);
            }
          }
          if (!text) text = pickRandom(STORY_COMMENT_POOL);
          await prisma.storyComment.create({
            data: {
              postId: target.id,
              authorId: account.id,
              content: text,
              isVisible: true,
            },
          });
          await prisma.botExecutionLog.create({
            data: {
              scheduleId: sched.id,
              board: "stories",
              action: "COMMENT",
              targetId: target.id,
              targetTitle: target.title,
              accountId: account.id,
              accountNick: account.nickname,
              summary: `[${sourceTag}] ${text.slice(0, 55)}`,
            },
          });
          summary.executed.push({
            board: "stories",
            action: "COMMENT",
            accountNick: account.nickname,
            targetTitle: target.title,
          });
        }
      }
    }

    // 2. 밤의 칼럼 (guides)
    const guidesDoneToday = countMap.get("guides") ?? 0;
    if (
      (sched.guidesWrite || sched.guidesComment) &&
      guidesDoneToday < sched.guidesDailyLimit
    ) {
      const doPost =
        sched.guidesWrite && (!sched.guidesComment || Math.random() < 0.45);

      if (doPost) {
        const account = pickNextAccount(true);
        if (account) {
          const allTitles = (
            await prisma.guidePost.findMany({
              orderBy: { seqNo: "desc" },
              take: 50,
              select: { title: true },
            })
          ).map((p) => p.title.trim());
          const existingTitles = new Set(allTitles);
          let sourceTag = "기본풀";
          let chosenContent: { title: string; content: string } | null = null;
          if (useAi) {
            try {
              chosenContent = await generateGuidePostWithAi(allTitles);
              if (chosenContent) sourceTag = "AI";
            } catch (err) {
              console.error("AI guide post generation failed, falling back:", err);
            }
          }
          if (!chosenContent) {
            const candidates = GUIDE_POST_POOL.filter(
              (p) => !existingTitles.has(p.title.trim())
            );
            chosenContent =
              candidates.length > 0
                ? pickRandom(candidates)
                : {
                    title: `${pickRandom(GUIDE_POST_POOL).title} (${now.getMonth() + 1}/${now.getDate()})`,
                    content: pickRandom(GUIDE_POST_POOL).content,
                  };
          }

          const post = await prisma.guidePost.create({
            data: {
              title: chosenContent.title,
              content: chosenContent.content,
              authorId: account.id,
              isVisible: true,
              isPinned: false,
            },
          });
          await prisma.botExecutionLog.create({
            data: {
              scheduleId: sched.id,
              board: "guides",
              action: "POST",
              targetId: post.id,
              targetTitle: post.title,
              accountId: account.id,
              accountNick: account.nickname,
              summary: `밤의 칼럼 새 글 등록 (${sourceTag})`,
            },
          });
          summary.executed.push({
            board: "guides",
            action: "POST",
            accountNick: account.nickname,
            targetTitle: post.title,
          });
        }
      } else if (sched.guidesComment) {
        const recentGuides = await prisma.guidePost.findMany({
          where: { isVisible: true },
          orderBy: { seqNo: "desc" },
          take: 20,
          select: { id: true, title: true, content: true },
        });
        const target = recentGuides.length > 0 ? pickRandom(recentGuides) : null;
        const account = pickNextAccount(false);
        if (target && account) {
          let sourceTag = "기본풀";
          let text: string | null = null;
          if (useAi) {
            try {
              text = await generateCommentWithAi({
                kind: "guide",
                title: target.title,
                snippet: target.content,
              });
              if (text) sourceTag = "AI";
            } catch (err) {
              console.error("AI guide comment generation failed, falling back:", err);
            }
          }
          if (!text) text = pickRandom(GUIDE_COMMENT_POOL);
          await prisma.guideComment.create({
            data: {
              postId: target.id,
              authorId: account.id,
              content: text,
              isVisible: true,
            },
          });
          await prisma.botExecutionLog.create({
            data: {
              scheduleId: sched.id,
              board: "guides",
              action: "COMMENT",
              targetId: target.id,
              targetTitle: target.title,
              accountId: account.id,
              accountNick: account.nickname,
              summary: `[${sourceTag}] ${text.slice(0, 55)}`,
            },
          });
          summary.executed.push({
            board: "guides",
            action: "COMMENT",
            accountNick: account.nickname,
            targetTitle: target.title,
          });
        }
      }
    }

    // 3. 용어 사전 댓글 (terms)
    const termsDoneToday = countMap.get("terms") ?? 0;
    if (sched.termsComment && termsDoneToday < sched.termsDailyLimit) {
      const recentTerms = await prisma.term.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
        take: 40,
        select: { id: true, word: true, summary: true },
      });
      const target = recentTerms.length > 0 ? pickRandom(recentTerms) : null;
      const account = pickNextAccount(false);
      if (target && account) {
        let sourceTag = "기본풀";
        let text: string | null = null;
        if (useAi) {
          try {
            text = await generateCommentWithAi({
              kind: "term",
              title: target.word,
              snippet: target.summary ?? undefined,
            });
            if (text) sourceTag = "AI";
          } catch (err) {
            console.error("AI term comment generation failed, falling back:", err);
          }
        }
        if (!text) text = pickRandom(TERM_COMMENT_POOL);
        await prisma.comment.create({
          data: {
            termId: target.id,
            userId: account.id,
            content: text,
            isBlinded: false,
          },
        });
        await prisma.botExecutionLog.create({
          data: {
            scheduleId: sched.id,
            board: "terms",
            action: "COMMENT",
            targetId: target.id,
            targetTitle: target.word,
            accountId: account.id,
            accountNick: account.nickname,
            summary: `[${sourceTag}] ${text.slice(0, 55)}`,
          },
        });
        summary.executed.push({
          board: "terms",
          action: "COMMENT",
          accountNick: account.nickname,
          targetTitle: target.word,
        });
      }
    }

    await prisma.botSchedule.update({
      where: { id: sched.id },
      data: { nextAccountIdx: nextIdx, lastRunAt: now },
    });

    results.push(summary);
  }

  return results;
}
