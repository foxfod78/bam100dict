import { prisma } from "./prisma";
import {
  generateAiText,
  getAiConfigRaw,
  parseJsonPost,
  stripHtmlTags,
} from "./ai-client";
import { normalizeTimeList } from "./bot-times";

const BOT_PROFILES_KEY = "bot_profiles_config";
const BOT_PROFILE_LOGS_KEY = "bot_profile_logs";
const MAX_LOGS = 300;

export interface DailyBoardToggle {
  enabled: boolean;
  dailyLimit: number;
  asGuest?: boolean;
  randomNickname?: boolean;
}

export interface BotProfile {
  id: string;
  name: string;
  enabled: boolean;
  accountId: string;
  persona: string;
  posts: {
    stories: DailyBoardToggle;
    guides: DailyBoardToggle;
    consult: DailyBoardToggle;
  };
  comments: {
    stories: DailyBoardToggle;
    guides: DailyBoardToggle;
    consult: DailyBoardToggle;
    terms: DailyBoardToggle;
  };
  notes: {
    createEnabled: boolean;
    replyEnabled: boolean;
  };
  scheduleTimes: string[];
}

export interface BotProfilesConfig {
  botCount: number;
  bots: BotProfile[];
}

export interface BotProfileLog {
  id: string;
  botId: string;
  botName: string;
  accountNick: string;
  board: "stories" | "guides" | "consult" | "terms";
  action: "POST" | "COMMENT";
  targetId: string;
  targetTitle: string;
  priorityUsed: string;
  summary: string;
  createdAt: string;
}

export function createDefaultBotProfile(index: number): BotProfile {
  return {
    id: `bot-${index + 1}`,
    name: `봇 ${index + 1}`,
    enabled: false,
    accountId: "",
    persona:
      index % 2 === 0
        ? "30대 초반 직장인 남성. 솔직하고 담백한 반말/존댓말 혼용 커뮤니티 말투. 공감 잘하고 현실적인 조언을 건네는 스타일."
        : "20대 후반~30대 여성. 부드럽고 친근한 말투. 상대의 감정에 잘 공감하고 부드러운 질문을 덧붙이는 스타일.",
    posts: {
      stories: { enabled: false, dailyLimit: 1 },
      guides: { enabled: false, dailyLimit: 1 },
      consult: { enabled: false, dailyLimit: 1 },
    },
    comments: {
      stories: { enabled: true, dailyLimit: 2 },
      guides: { enabled: false, dailyLimit: 1 },
      consult: { enabled: true, dailyLimit: 1 },
      terms: { enabled: false, dailyLimit: 1 },
    },
    notes: {
      createEnabled: false,
      replyEnabled: false,
    },
    scheduleTimes: [],
  };
}

function clampToggle(raw: unknown, fallbackLimit = 1): DailyBoardToggle {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const limitNum = Number(obj.dailyLimit);
  return {
    enabled: Boolean(obj.enabled),
    dailyLimit: Number.isFinite(limitNum)
      ? Math.min(Math.max(Math.round(limitNum), 0), 50)
      : fallbackLimit,
    ...(obj.asGuest !== undefined ? { asGuest: Boolean(obj.asGuest) } : {}),
    ...(obj.randomNickname !== undefined
      ? { randomNickname: Boolean(obj.randomNickname) }
      : {}),
  };
}

export function normalizeBotProfilesConfig(raw: unknown): BotProfilesConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawCount = Number(obj.botCount);
  const botCount = Number.isFinite(rawCount)
    ? Math.min(Math.max(Math.round(rawCount), 1), 20)
    : 1;
  const rawBots = Array.isArray(obj.bots) ? obj.bots : [];

  const bots: BotProfile[] = [];
  for (let i = 0; i < botCount; i++) {
    const fallback = createDefaultBotProfile(i);
    const b =
      rawBots[i] && typeof rawBots[i] === "object"
        ? (rawBots[i] as Record<string, unknown>)
        : {};
    const postsObj =
      b.posts && typeof b.posts === "object" ? (b.posts as Record<string, unknown>) : {};
    const commentsObj =
      b.comments && typeof b.comments === "object"
        ? (b.comments as Record<string, unknown>)
        : {};
    const notesObj =
      b.notes && typeof b.notes === "object" ? (b.notes as Record<string, unknown>) : {};

    bots.push({
      id: typeof b.id === "string" && b.id.trim() ? b.id.trim() : fallback.id,
      name: typeof b.name === "string" && b.name.trim() ? b.name.trim() : fallback.name,
      enabled: Boolean(b.enabled),
      accountId: typeof b.accountId === "string" ? b.accountId.trim() : "",
      persona: typeof b.persona === "string" ? b.persona.slice(0, 2000) : fallback.persona,
      posts: {
        stories: clampToggle(postsObj.stories, 1),
        guides: clampToggle(postsObj.guides, 1),
        consult: clampToggle(postsObj.consult, 1),
      },
      comments: {
        stories: clampToggle(commentsObj.stories, 2),
        guides: clampToggle(commentsObj.guides, 1),
        consult: clampToggle(commentsObj.consult, 1),
        terms: clampToggle(termsFallback(commentsObj.terms), 1),
      },
      notes: {
        createEnabled: Boolean(notesObj.createEnabled),
        replyEnabled: Boolean(notesObj.replyEnabled),
      },
      scheduleTimes: normalizeTimeList(b.scheduleTimes),
    });
  }

  return { botCount, bots };
}

function termsFallback(val: unknown) {
  return val && typeof val === "object" ? val : { enabled: false, dailyLimit: 1 };
}

export async function getBotProfilesConfig(): Promise<BotProfilesConfig> {
  try {
    const row = await prisma.siteConfig.findUnique({ where: { key: BOT_PROFILES_KEY } });
    if (!row) {
      return normalizeBotProfilesConfig({ botCount: 1, bots: [createDefaultBotProfile(0)] });
    }
    return normalizeBotProfilesConfig(JSON.parse(row.value));
  } catch {
    return normalizeBotProfilesConfig({ botCount: 1, bots: [createDefaultBotProfile(0)] });
  }
}

export async function saveBotProfilesConfig(raw: unknown): Promise<BotProfilesConfig> {
  const normalized = normalizeBotProfilesConfig(raw);
  await prisma.siteConfig.upsert({
    where: { key: BOT_PROFILES_KEY },
    update: { value: JSON.stringify(normalized) },
    create: { key: BOT_PROFILES_KEY, value: JSON.stringify(normalized) },
  });
  return normalized;
}

export async function getBotProfileLogs(): Promise<BotProfileLog[]> {
  try {
    const row = await prisma.siteConfig.findUnique({ where: { key: BOT_PROFILE_LOGS_KEY } });
    if (!row) return [];
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? (parsed as BotProfileLog[]) : [];
  } catch {
    return [];
  }
}

async function appendBotProfileLogs(newEntries: BotProfileLog[]): Promise<void> {
  if (newEntries.length === 0) return;
  const current = await getBotProfileLogs();
  const next = [...newEntries, ...current].slice(0, MAX_LOGS);
  await prisma.siteConfig.upsert({
    where: { key: BOT_PROFILE_LOGS_KEY },
    update: { value: JSON.stringify(next) },
    create: { key: BOT_PROFILE_LOGS_KEY, value: JSON.stringify(next) },
  });
}

function getKstDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Selects a comment target following exact priority:
 * 1) Latest post (excluding own posts)
 * 2) Posts with zero comments (excluding own posts)
 * 3) Random post (excluding own posts)
 */
function pickCommentTarget<
  T extends { id: string; authorId: string | null; commentCount: number }
>(
  candidates: T[],
  botAccountId: string
): { target: T; priorityLabel: string } | null {
  const eligible = candidates.filter((c) => c.authorId !== botAccountId);
  if (eligible.length === 0) return null;

  // Priority 1: Latest post (excluding own) - candidates are sorted newest first
  const latest = eligible[0];
  // Priority 2: Unanswered / zero-comment posts
  const zeroComments = eligible.filter((c) => c.commentCount === 0);

  // Use deterministic priority ordering with a check:
  // If latest itself has 0 comments, it satisfies both #1 and #2.
  if (latest && latest.commentCount === 0) {
    return { target: latest, priorityLabel: "1순위 최신글(무댓글)" };
  }
  if (latest) {
    return { target: latest, priorityLabel: "1순위 최신글" };
  }
  if (zeroComments.length > 0) {
    const picked = zeroComments[Math.floor(Math.random() * zeroComments.length)];
    return { target: picked, priorityLabel: "2순위 무댓글" };
  }
  const picked = eligible[Math.floor(Math.random() * eligible.length)];
  return { target: picked, priorityLabel: "3순위 랜덤" };
}

function pickNextTargetAvoidingRepeats<
  T extends { id: string; authorId: string | null; commentCount: number }
>(
  candidates: T[],
  botAccountId: string,
  alreadyCommentedIds: Set<string>
): { target: T; priorityLabel: string } | null {
  const eligible = candidates.filter((c) => c.authorId !== botAccountId);
  if (eligible.length === 0) return null;

  const fresh = eligible.filter((c) => !alreadyCommentedIds.has(c.id));
  const pool = fresh.length > 0 ? fresh : eligible;

  // Priority 1: Latest fresh post
  if (fresh.length > 0) {
    const latest = fresh[0];
    if (latest.commentCount === 0) {
      return { target: latest, priorityLabel: "1순위 최신글(무댓글)" };
    }
    return { target: latest, priorityLabel: "1순위 최신글" };
  }

  // Priority 2: Zero-comment post
  const zeroComments = pool.filter((c) => c.commentCount === 0);
  if (zeroComments.length > 0) {
    const picked = zeroComments[Math.floor(Math.random() * zeroComments.length)];
    return { target: picked, priorityLabel: "2순위 무댓글" };
  }

  // Priority 3: Random post
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return { target: picked, priorityLabel: "3순위 랜덤" };
}

function pickRandomConsultNickname(): string {
  const prefixes = [
    "고민많은",
    "잠못드는",
    "새벽의",
    "조용한",
    "솔직한",
    "망설이는",
    "피곤한",
    "평범한",
    "익명의",
    "궁금한",
    "현실적인",
    "걱정많은",
  ];
  const nouns = [
    "직장인",
    "30대남자",
    "20대여자",
    "유부남",
    "유부녀",
    "자취생",
    "야근러",
    "밤손님",
    "커피러버",
    "올빼미",
    "회사원",
    "집순이",
    "산책러",
  ];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const n = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.random() < 0.45 ? String(Math.floor(Math.random() * 89 + 10)) : "";
  return `${p}${n}${num}`;
}

export interface BotProfileRunResult {
  botId: string;
  botName: string;
  executedCount: number;
  skippedReason?: string;
  errors: string[];
  logs: BotProfileLog[];
}

function getKstDateAndMinutes(now: Date): { dateKey: string; minutesOfDay: number } {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  return {
    dateKey: `${y}-${m}-${d}`,
    minutesOfDay: kst.getUTCHours() * 60 + kst.getUTCMinutes(),
  };
}

async function checkAndMarkBotProfileSlotDue(
  botId: string,
  scheduleTimes: string[],
  now: Date
): Promise<{ due: boolean; reason?: string }> {
  const times = normalizeTimeList(scheduleTimes);
  if (times.length === 0) return { due: true };

  const { dateKey, minutesOfDay } = getKstDateAndMinutes(now);
  const firedKey = `bot_profile_fired:${botId}`;
  const firedRow = await prisma.siteConfig.findUnique({ where: { key: firedKey } });
  let firedSlots: string[] = [];
  try {
    const parsed = firedRow ? JSON.parse(firedRow.value) : [];
    if (Array.isArray(parsed)) firedSlots = parsed.filter((s) => typeof s === "string");
  } catch {
    firedSlots = [];
  }

  const todayPrefix = `${dateKey}@`;
  const todayFired = new Set(firedSlots.filter((s) => s.startsWith(todayPrefix)));

  for (const hhmm of times) {
    const [h, m] = hhmm.split(":").map(Number);
    const diff = minutesOfDay - (h * 60 + m);
    const slotToken = `${dateKey}@${hhmm}`;
    if (diff >= 0 && diff <= 14 && !todayFired.has(slotToken)) {
      todayFired.add(slotToken);
      await prisma.siteConfig.upsert({
        where: { key: firedKey },
        update: { value: JSON.stringify(Array.from(todayFired)) },
        create: { key: firedKey, value: JSON.stringify(Array.from(todayFired)) },
      });
      return { due: true };
    }
  }

  return {
    due: false,
    reason: `지정된 스케줄(${times.join(", ")} KST)이 아닙니다.`,
  };
}

export async function runBotProfiles({
  botId,
  force = false,
}: {
  botId?: string;
  force?: boolean;
} = {}): Promise<BotProfileRunResult[]> {
  const config = await getBotProfilesConfig();
  const allLogs = await getBotProfileLogs();
  const aiConfig = await getAiConfigRaw();
  const useAi = Boolean(aiConfig?.isEnabled && aiConfig?.apiKey?.trim());
  const todayKst = getKstDateKey(new Date());

  const targets = botId
    ? config.bots.filter((b) => b.id === botId)
    : config.bots.filter((b) => b.enabled);

  const results: BotProfileRunResult[] = [];
  const createdLogs: BotProfileLog[] = [];

  for (const bot of targets) {
    const res: BotProfileRunResult = {
      botId: bot.id,
      botName: bot.name,
      executedCount: 0,
      errors: [],
      logs: [],
    };

    if (!force && !bot.enabled) {
      res.skippedReason = "봇이 비활성화(OFF) 상태입니다.";
      results.push(res);
      continue;
    }

    if (!force) {
      const slotCheck = await checkAndMarkBotProfileSlotDue(
        bot.id,
        bot.scheduleTimes || [],
        new Date()
      );
      if (!slotCheck.due) {
        res.skippedReason = slotCheck.reason || "지정된 활동 시간이 아닙니다.";
        results.push(res);
        continue;
      }
    }

    if (!bot.accountId) {
      res.skippedReason = "연결된 회원 계정이 없습니다.";
      results.push(res);
      continue;
    }

    const account = await prisma.user.findUnique({
      where: { id: bot.accountId },
      select: { id: true, nickname: true, role: true, level: true, status: true },
    });
    if (!account || account.status !== "ACTIVE") {
      res.skippedReason = "연결된 계정이 존재하지 않거나 비활성 상태입니다.";
      results.push(res);
      continue;
    }

    const todayBotLogs = allLogs.filter(
      (l) => l.botId === bot.id && getKstDateKey(new Date(l.createdAt)) === todayKst
    );
    const countDone = (board: BotProfileLog["board"], action: BotProfileLog["action"]) =>
      todayBotLogs.filter((l) => l.board === board && l.action === action).length;

    const alreadyCommented = (board: BotProfileLog["board"]) =>
      new Set(
        allLogs
          .filter((l) => l.botId === bot.id && l.board === board && l.action === "COMMENT")
          .map((l) => l.targetId)
      );

    const personaSystem = [
      "당신은 성인 커뮤니티 '밤의 백과'에서 실제로 활동하는 일반 회원입니다.",
      `당신의 페르소나: ${bot.persona || "친근하고 솔직한 30대 직장인"}`,
      "절대 AI처럼 말하지 말고 실제 사람이 쓴 것처럼 자연스러운 구어체·감정·현실감을 담아 작성하세요. HTML 태그 금지.",
    ].join("\n");

    const recordLog = (
      board: BotProfileLog["board"],
      action: BotProfileLog["action"],
      targetId: string,
      targetTitle: string,
      priorityUsed: string,
      summary: string
    ) => {
      const entry: BotProfileLog = {
        id: `blog_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        botId: bot.id,
        botName: bot.name,
        accountNick: account.nickname,
        board,
        action,
        targetId,
        targetTitle,
        priorityUsed,
        summary,
        createdAt: new Date().toISOString(),
      };
      createdLogs.push(entry);
      res.logs.push(entry);
      res.executedCount++;
    };

    // --- POSTS ---
    // 1) Stories POST
    if (bot.posts.stories.enabled && countDone("stories", "POST") < bot.posts.stories.dailyLimit) {
      if (!useAi) {
        res.errors.push("밤의 이야기 글 작성: AI 연동이 꺼져 있거나 API 키가 없습니다.");
      } else {
        try {
          const recentTitles = (
            await prisma.storyPost.findMany({
              orderBy: { seqNo: "desc" },
              take: 15,
              select: { title: true },
            })
          ).map((p) => p.title);
          const raw = await generateAiText({
            systemPrompt: personaSystem,
            prompt: [
              "밤의 이야기 자유게시판에 올릴 새 글 1편을 작성하세요.",
              "주제: 연애, 결혼, 직장, 일상, 성인 고민, 소개팅, 인간관계 중 자연스러운 주제 1개.",
              `기존 제목과 겹치지 않게 작성: ${recentTitles.join(" / ")}`,
              "분량: 250~650자, 마지막에 댓글을 부르는 자연스러운 질문 포함.",
              'JSON 형식으로만 응답: {"title":"제목","content":"본문"}',
            ].join("\n"),
            maxTokens: 900,
            temperature: 0.9,
          });
          const parsed = parseJsonPost(raw);
          if (parsed) {
            const postAsGuest = Boolean(bot.posts.stories.asGuest);
            const post = await prisma.storyPost.create({
              data: {
                title: parsed.title,
                content: parsed.content,
                authorId: postAsGuest ? null : account.id,
                isVisible: true,
                isPinned: false,
              },
            });
            recordLog(
              "stories",
              "POST",
              post.id,
              post.title,
              "-",
              postAsGuest ? "AI 새 글 등록 (비 로그인)" : "AI 새 글 등록"
            );
          }
        } catch (err) {
          res.errors.push(`밤의 이야기 글 작성 실패: ${err instanceof Error ? err.message : "오류"}`);
        }
      }
    }

    // 2) Guides POST (requires ADMIN or Lv.10+)
    if (bot.posts.guides.enabled && countDone("guides", "POST") < bot.posts.guides.dailyLimit) {
      if (account.role !== "ADMIN" && account.level < 10) {
        res.errors.push("밤의 칼럼 글 작성: 연결 계정이 Lv.10 이상 또는 관리자여야 합니다.");
      } else if (!useAi) {
        res.errors.push("밤의 칼럼 글 작성: AI 연동이 꺼져 있거나 API 키가 없습니다.");
      } else {
        try {
          const recentTitles = (
            await prisma.guidePost.findMany({
              orderBy: { seqNo: "desc" },
              take: 15,
              select: { title: true },
            })
          ).map((p) => p.title);
          const raw = await generateAiText({
            systemPrompt: personaSystem,
            prompt: [
              "밤의 칼럼 게시판에 올릴 유익한 정보 칼럼 1편을 작성하세요.",
              "주제: 연애 소통법, 성건강·위생·수면 관리, 데이트·매너, 재테크·인간관계 팁.",
              `기존 제목과 겹치지 않게 작성: ${recentTitles.join(" / ")}`,
              "분량: 800~1500자, 소제목과 번호 목록 활용(순수 텍스트).",
              'JSON 형식으로만 응답: {"title":"제목","content":"본문"}',
            ].join("\n"),
            maxTokens: 1500,
            temperature: 0.75,
          });
          const parsed = parseJsonPost(raw);
          if (parsed) {
            const post = await prisma.guidePost.create({
              data: {
                title: parsed.title,
                content: parsed.content,
                authorId: account.id,
                isVisible: true,
                isPinned: false,
              },
            });
            recordLog("guides", "POST", post.id, post.title, "-", "AI 새 칼럼 등록");
          }
        } catch (err) {
          res.errors.push(`밤의 칼럼 글 작성 실패: ${err instanceof Error ? err.message : "오류"}`);
        }
      }
    }

    // 3) Consult POST
    if (bot.posts.consult.enabled && countDone("consult", "POST") < bot.posts.consult.dailyLimit) {
      if (!useAi) {
        res.errors.push("밤의 상담소 질문 작성: AI 연동이 꺼져 있거나 API 키가 없습니다.");
      } else {
        try {
          const raw = await generateAiText({
            systemPrompt: personaSystem,
            prompt: [
              "밤의 상담소(Q&A)에 올릴 현실적인 고민 질문 1편을 작성하세요.",
              "카테고리: love, intimacy, health, work-life, finance, etc 중 하나.",
              "분량: 200~500자.",
              'JSON 형식으로만 응답: {"title":"제목","content":"본문"}',
            ].join("\n"),
            maxTokens: 700,
            temperature: 0.85,
          });
          const parsed = parseJsonPost(raw);
          if (parsed) {
            const useRandomNick = Boolean(bot.posts.consult.randomNickname);
            const displayNick = useRandomNick ? pickRandomConsultNickname() : account.nickname;
            const q = await prisma.consultQuestion.create({
              data: {
                category: "love",
                title: parsed.title,
                content: parsed.content,
                authorId: account.id,
                displayNickname: displayNick,
                isVisible: true,
                isPinned: false,
              },
            });
            recordLog(
              "consult",
              "POST",
              q.id,
              q.title,
              "-",
              useRandomNick ? `AI 새 질문 등록 (랜덤: ${displayNick})` : "AI 새 질문 등록"
            );
          }
        } catch (err) {
          res.errors.push(`밤의 상담소 질문 실패: ${err instanceof Error ? err.message : "오류"}`);
        }
      }
    }

    // --- COMMENTS (1 per run per enabled board, context-aware!) ---
    // 1) Stories COMMENT
    if (
      bot.comments.stories.enabled &&
      countDone("stories", "COMMENT") < bot.comments.stories.dailyLimit
    ) {
      const candidates = await prisma.storyPost.findMany({
        where: { isVisible: true },
        orderBy: { seqNo: "desc" },
        take: 30,
        select: {
          id: true,
          authorId: true,
          title: true,
          content: true,
          _count: { select: { comments: { where: { isVisible: true } } } },
        },
      });
      const picked = pickNextTargetAvoidingRepeats(
        candidates.map((c) => ({ ...c, commentCount: c._count.comments })),
        account.id,
        alreadyCommented("stories")
      );
      if (picked && useAi) {
        try {
          const prevComments = await prisma.storyComment.findMany({
            where: { postId: picked.target.id, isVisible: true },
            orderBy: { createdAt: "desc" },
            take: 6,
            include: { author: { select: { id: true, nickname: true } } },
          });
          const threadContext = prevComments
            .reverse()
            .map((c) => {
              const who =
                c.authorId === account.id
                  ? "나(봇)"
                  : c.author?.nickname || "익명의 밤손님";
              return `- ${who}: ${c.content}`;
            })
            .join("\n");

          const raw = await generateAiText({
            systemPrompt: personaSystem,
            prompt: [
              `게시글 제목: ${picked.target.title}`,
              `게시글 본문:\n${picked.target.content.slice(0, 700)}`,
              threadContext
                ? `\n기존 댓글 대화 맥락 (내가 보낸 내용과 상대가 보낸 내용):\n${threadContext}`
                : "\n기존 댓글 없음 (첫 댓글로 자연스럽게 작성)",
              "\n위 글과 기존 댓글 맥락을 바탕으로 자연스러운 댓글 1개를 1~3문장으로 작성하세요. HTML/따옴표 없이 본문만 출력.",
            ].join("\n"),
            maxTokens: 220,
            temperature: 0.85,
          });
          const text = stripHtmlTags(raw).replace(/^["']|["']$/g, "").trim().slice(0, 500);
          if (text) {
            await prisma.storyComment.create({
              data: {
                postId: picked.target.id,
                authorId: account.id,
                content: text,
                isVisible: true,
              },
            });
            recordLog(
              "stories",
              "COMMENT",
              picked.target.id,
              picked.target.title,
              picked.priorityLabel,
              text.slice(0, 70)
            );
          }
        } catch (err) {
          res.errors.push(`밤의 이야기 댓글 실패: ${err instanceof Error ? err.message : "오류"}`);
        }
      }
    }

    // 2) Guides COMMENT
    if (
      bot.comments.guides.enabled &&
      countDone("guides", "COMMENT") < bot.comments.guides.dailyLimit
    ) {
      const candidates = await prisma.guidePost.findMany({
        where: { isVisible: true },
        orderBy: { seqNo: "desc" },
        take: 30,
        select: {
          id: true,
          authorId: true,
          title: true,
          content: true,
          _count: { select: { comments: { where: { isVisible: true } } } },
        },
      });
      const picked = pickNextTargetAvoidingRepeats(
        candidates.map((c) => ({ ...c, commentCount: c._count.comments })),
        account.id,
        alreadyCommented("guides")
      );
      if (picked && useAi) {
        try {
          const prevComments = await prisma.guideComment.findMany({
            where: { postId: picked.target.id, isVisible: true },
            orderBy: { createdAt: "desc" },
            take: 6,
            include: { author: { select: { id: true, nickname: true } } },
          });
          const threadContext = prevComments
            .reverse()
            .map((c) => `- ${c.authorId === account.id ? "나(봇)" : c.author.nickname}: ${c.content}`)
            .join("\n");

          const raw = await generateAiText({
            systemPrompt: personaSystem,
            prompt: [
              `칼럼 제목: ${picked.target.title}`,
              `칼럼 일부:\n${stripHtmlTags(picked.target.content).slice(0, 700)}`,
              threadContext ? `\n기존 댓글 맥락:\n${threadContext}` : "\n기존 댓글 없음",
              "\n위 칼럼과 맥락에 맞는 자연스러운 댓글 1개를 1~2문장으로 작성하세요. HTML/따옴표 없이 본문만 출력.",
            ].join("\n"),
            maxTokens: 200,
            temperature: 0.8,
          });
          const text = stripHtmlTags(raw).replace(/^["']|["']$/g, "").trim().slice(0, 400);
          if (text) {
            await prisma.guideComment.create({
              data: {
                postId: picked.target.id,
                authorId: account.id,
                content: text,
                isVisible: true,
              },
            });
            recordLog(
              "guides",
              "COMMENT",
              picked.target.id,
              picked.target.title,
              picked.priorityLabel,
              text.slice(0, 70)
            );
          }
        } catch (err) {
          res.errors.push(`밤의 칼럼 댓글 실패: ${err instanceof Error ? err.message : "오류"}`);
        }
      }
    }

    // 3) Consult COMMENT (Answer)
    if (
      bot.comments.consult.enabled &&
      countDone("consult", "COMMENT") < bot.comments.consult.dailyLimit
    ) {
      const candidates = await prisma.consultQuestion.findMany({
        where: { isVisible: true },
        orderBy: { seqNo: "desc" },
        take: 30,
        select: {
          id: true,
          authorId: true,
          title: true,
          content: true,
          _count: { select: { answers: { where: { isVisible: true } } } },
        },
      });
      const picked = pickNextTargetAvoidingRepeats(
        candidates.map((c) => ({ ...c, commentCount: c._count.answers })),
        account.id,
        alreadyCommented("consult")
      );
      if (picked && useAi) {
        try {
          const prevAnswers = await prisma.consultAnswer.findMany({
            where: { questionId: picked.target.id, isVisible: true },
            orderBy: { createdAt: "desc" },
            take: 6,
            include: { author: { select: { id: true, nickname: true } } },
          });
          const threadContext = prevAnswers
            .reverse()
            .map((a) => `- ${a.authorId === account.id ? "나(봇)" : a.author.nickname}: ${a.content}`)
            .join("\n");

          const raw = await generateAiText({
            systemPrompt: personaSystem,
            prompt: [
              `질문 제목: ${picked.target.title}`,
              `질문 내용:\n${picked.target.content.slice(0, 700)}`,
              threadContext ? `\n기존 답변/댓글 맥락:\n${threadContext}` : "\n아직 답변 없음",
              "\n위 질문과 기존 답변 맥락을 참고해서 진솔하고 도움이 되는 답변 1개를 2~4문장으로 작성하세요. HTML/따옴표 없이 본문만 출력.",
            ].join("\n"),
            maxTokens: 350,
            temperature: 0.8,
          });
          const text = stripHtmlTags(raw).replace(/^["']|["']$/g, "").trim().slice(0, 700);
          if (text) {
            await prisma.consultAnswer.create({
              data: {
                questionId: picked.target.id,
                authorId: account.id,
                content: text,
                isVisible: true,
              },
            });
            recordLog(
              "consult",
              "COMMENT",
              picked.target.id,
              picked.target.title,
              picked.priorityLabel,
              text.slice(0, 70)
            );
          }
        } catch (err) {
          res.errors.push(`밤의 상담소 답변 실패: ${err instanceof Error ? err.message : "오류"}`);
        }
      }
    }

    // 4) Terms COMMENT
    if (
      bot.comments.terms.enabled &&
      countDone("terms", "COMMENT") < bot.comments.terms.dailyLimit
    ) {
      const candidates = await prisma.term.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
        take: 40,
        select: {
          id: true,
          authorId: true,
          word: true,
          summary: true,
          _count: { select: { comments: { where: { isBlinded: false } } } },
        },
      });
      const picked = pickNextTargetAvoidingRepeats(
        candidates.map((c) => ({ ...c, commentCount: c._count.comments })),
        account.id,
        alreadyCommented("terms")
      );
      if (picked && useAi) {
        try {
          const prevComments = await prisma.comment.findMany({
            where: { termId: picked.target.id, isBlinded: false },
            orderBy: { createdAt: "desc" },
            take: 6,
            include: { user: { select: { id: true, nickname: true } } },
          });
          const threadContext = prevComments
            .reverse()
            .map((c) => `- ${c.userId === account.id ? "나(봇)" : c.user.nickname}: ${c.content}`)
            .join("\n");

          const raw = await generateAiText({
            systemPrompt: personaSystem,
            prompt: [
              `용어명: ${picked.target.word}`,
              `요약: ${picked.target.summary}`,
              threadContext ? `\n기존 댓글 맥락:\n${threadContext}` : "\n기존 댓글 없음",
              "\n위 용어와 기존 댓글 맥락에 어울리는 자연스러운 댓글 1개를 1~2문장으로 작성하세요. HTML/따옴표 없이 본문만 출력.",
            ].join("\n"),
            maxTokens: 180,
            temperature: 0.85,
          });
          const text = stripHtmlTags(raw).replace(/^["']|["']$/g, "").trim().slice(0, 300);
          if (text) {
            await prisma.comment.create({
              data: {
                termId: picked.target.id,
                userId: account.id,
                content: text,
                isBlinded: false,
              },
            });
            recordLog(
              "terms",
              "COMMENT",
              picked.target.id,
              picked.target.word,
              picked.priorityLabel,
              text.slice(0, 70)
            );
          }
        } catch (err) {
          res.errors.push(`용어 사전 댓글 실패: ${err instanceof Error ? err.message : "오류"}`);
        }
      }
    }

    results.push(res);
  }

  await appendBotProfileLogs(createdLogs);
  return results;
}
