"use client";

import { useState } from "react";
import {
  Bot,
  Clock,
  History,
  Loader2,
  Mail,
  MessageSquare,
  PenSquare,
  Play,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type {
  BotProfile,
  BotProfileLog,
  BotProfilesConfig,
} from "@/lib/bot-profiles";
import type { BotAccountItem } from "@/components/AdminBotManager";

const POST_BOARDS: Array<{ key: keyof BotProfile["posts"]; label: string }> = [
  { key: "stories", label: "밤의 이야기" },
  { key: "guides", label: "밤의 칼럼 (Lv.10+)" },
  { key: "consult", label: "밤의 상담소" },
];

const COMMENT_BOARDS: Array<{ key: keyof BotProfile["comments"]; label: string }> = [
  { key: "stories", label: "밤의 이야기" },
  { key: "guides", label: "밤의 칼럼" },
  { key: "consult", label: "밤의 상담소" },
  { key: "terms", label: "용어 사전" },
];

const BOARD_NAME: Record<string, string> = {
  stories: "밤의 이야기",
  guides: "밤의 칼럼",
  consult: "밤의 상담소",
  terms: "용어 사전",
};

function makeDefaultBot(index: number): BotProfile {
  return {
    id: `bot-${index + 1}`,
    name: `봇 ${index + 1}`,
    enabled: false,
    accountId: "",
    persona:
      index % 2 === 0
        ? "30대 초반 직장인 남성. 솔직하고 담백한 커뮤니티 말투. 공감 잘하고 현실적인 조언을 건네는 스타일."
        : "20대 후반~30대 여성. 부드럽고 친근한 말투. 상대 감정에 공감하고 자연스러운 질문을 덧붙이는 스타일.",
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

function getKstDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatKst(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function BotPersonaManager({
  initialConfig,
  initialLogs,
  accounts,
}: {
  initialConfig: BotProfilesConfig;
  initialLogs: BotProfileLog[];
  accounts: BotAccountItem[];
}) {
  const [config, setConfig] = useState<BotProfilesConfig>(initialConfig);
  const [logs, setLogs] = useState<BotProfileLog[]>(initialLogs);
  const [saving, setSaving] = useState(false);
  const [runningBotId, setRunningBotId] = useState<string | "ALL" | null>(null);
  const [selectedLogBotId, setSelectedLogBotId] = useState<string>("ALL");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function handleChangeCount(nextRaw: number) {
    const count = Math.min(Math.max(Math.round(nextRaw || 1), 1), 20);
    setConfig((prev) => {
      const nextBots = [...prev.bots];
      while (nextBots.length < count) {
        nextBots.push(makeDefaultBot(nextBots.length));
      }
      return {
        botCount: count,
        bots: nextBots.slice(0, count),
      };
    });
  }

  function updateBot(index: number, updater: (bot: BotProfile) => BotProfile) {
    setConfig((prev) => ({
      ...prev,
      bots: prev.bots.map((b, i) => (i === index ? updater(b) : b)),
    }));
  }

  async function handleSave() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/bots/profiles", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "봇 설정 저장에 실패했습니다." });
        return;
      }
      setConfig(data.config);
      setMsg({ type: "ok", text: `봇 ${data.config.botCount}개의 페르소나 및 활동 설정을 저장했습니다.` });
    } catch {
      setMsg({ type: "err", text: "저장 요청 중 오류가 발생했습니다." });
    } finally {
      setSaving(false);
    }
  }

  async function handleRun(botId?: string) {
    setRunningBotId(botId || "ALL");
    setMsg(null);
    try {
      // Save latest edits first so immediate execution reflects current UI
      await fetch("/api/admin/bots/profiles", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      const res = await fetch("/api/admin/bots/profiles/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "봇 실행 실패" });
        return;
      }
      if (Array.isArray(data.logs)) setLogs(data.logs);
      const results = Array.isArray(data.results) ? data.results : [];
      const total = results.reduce(
        (sum: number, r: { executedCount?: number }) => sum + (r.executedCount || 0),
        0
      );
      const errList = results.flatMap((r: { errors?: string[] }) => r.errors || []);
      if (total === 0 && errList.length > 0) {
        setMsg({ type: "err", text: errList.join(" / ") });
      } else {
        setMsg({
          type: "ok",
          text:
            errList.length > 0
              ? `실행 완료: ${total}건 등록 (경고: ${errList.join(" / ")})`
              : `실행 완료: 총 ${total}건의 활동이 등록되었습니다.`,
        });
      }
    } finally {
      setRunningBotId(null);
    }
  }

  const filteredLogs =
    selectedLogBotId === "ALL" ? logs : logs.filter((l) => l.botId === selectedLogBotId);

  return (
    <section className="space-y-5 rounded-2xl border border-rose-500/30 bg-zinc-900/60 p-5">
      {/* Header & Bot Count */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Bot className="h-5 w-5 text-rose-400" />
            개별 봇 페르소나 · 활동 설정
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            봇 수량을 설정하면 각 봇별 페르소나·계정·게시판별 1일 글/댓글 수를 개별 지정할 수 있습니다.
            <br />
            댓글 우선순위:{" "}
            <span className="text-zinc-200">
              1순위 최신글(본인글 제외) → 2순위 댓글 없는 글 → 3순위 랜덤
            </span>{" "}
            (기존 주고받은 댓글 맥락 반영)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs">
            <span className="text-zinc-400">봇 수량</span>
            <button
              type="button"
              onClick={() => handleChangeCount(config.botCount - 1)}
              className="rounded bg-zinc-800 px-2 py-0.5 font-bold text-white hover:bg-zinc-700"
            >
              -
            </button>
            <input
              type="number"
              min={1}
              max={20}
              value={config.botCount}
              onChange={(e) => handleChangeCount(Number(e.target.value))}
              className="w-12 rounded bg-zinc-900 py-0.5 text-center font-bold text-white outline-none"
            />
            <button
              type="button"
              onClick={() => handleChangeCount(config.botCount + 1)}
              className="rounded bg-zinc-800 px-2 py-0.5 font-bold text-white hover:bg-zinc-700"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleRun()}
            disabled={runningBotId !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {runningBotId === "ALL" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            활성 봇 전체 실행
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            전체 봇 저장
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            msg.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Per-Bot Cards */}
      <div className="space-y-4">
        {config.bots.map((bot, idx) => {
          const botLogs = logs.filter((l) => l.botId === bot.id);
          const botLogCount = botLogs.length;
          const todayKst = getKstDateKey(new Date());
          const todayLogs = botLogs.filter(
            (l) => getKstDateKey(new Date(l.createdAt)) === todayKst
          );

          const countToday = (
            board: BotProfileLog["board"],
            action: BotProfileLog["action"]
          ) => todayLogs.filter((l) => l.board === board && l.action === action).length;

          const postTarget =
            (bot.posts.stories.enabled ? bot.posts.stories.dailyLimit : 0) +
            (bot.posts.guides.enabled ? bot.posts.guides.dailyLimit : 0) +
            (bot.posts.consult.enabled ? bot.posts.consult.dailyLimit : 0);
          const postDone =
            (bot.posts.stories.enabled ? Math.min(countToday("stories", "POST"), bot.posts.stories.dailyLimit) : 0) +
            (bot.posts.guides.enabled ? Math.min(countToday("guides", "POST"), bot.posts.guides.dailyLimit) : 0) +
            (bot.posts.consult.enabled ? Math.min(countToday("consult", "POST"), bot.posts.consult.dailyLimit) : 0);

          const commentTarget =
            (bot.comments.stories.enabled ? bot.comments.stories.dailyLimit : 0) +
            (bot.comments.guides.enabled ? bot.comments.guides.dailyLimit : 0) +
            (bot.comments.consult.enabled ? bot.comments.consult.dailyLimit : 0) +
            (bot.comments.terms.enabled ? bot.comments.terms.dailyLimit : 0);
          const commentDone =
            (bot.comments.stories.enabled ? Math.min(countToday("stories", "COMMENT"), bot.comments.stories.dailyLimit) : 0) +
            (bot.comments.guides.enabled ? Math.min(countToday("guides", "COMMENT"), bot.comments.guides.dailyLimit) : 0) +
            (bot.comments.consult.enabled ? Math.min(countToday("consult", "COMMENT"), bot.comments.consult.dailyLimit) : 0) +
            (bot.comments.terms.enabled ? Math.min(countToday("terms", "COMMENT"), bot.comments.terms.dailyLimit) : 0);

          const totalRemaining = Math.max(0, postTarget - postDone) + Math.max(0, commentTarget - commentDone);

          return (
            <div
              key={bot.id}
              className={`space-y-4 rounded-2xl border p-4 transition ${
                bot.enabled
                  ? "border-emerald-500/30 bg-zinc-950/80"
                  : "border-zinc-800 bg-zinc-950/40"
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bot.enabled}
                    onClick={() => updateBot(idx, (b) => ({ ...b, enabled: !b.enabled }))}
                    className={`relative inline-flex h-6 w-[52px] items-center rounded-full border px-0.5 text-[9px] font-bold transition ${
                      bot.enabled
                        ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                        : "border-zinc-700 bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition ${
                        bot.enabled ? "translate-x-[26px] bg-emerald-400" : "translate-x-0 bg-zinc-500"
                      }`}
                    />
                  </button>
                  <input
                    type="text"
                    value={bot.name}
                    onChange={(e) => updateBot(idx, (b) => ({ ...b, name: e.target.value }))}
                    className="w-32 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white outline-none focus:border-rose-500"
                  />
                  <select
                    value={bot.accountId}
                    onChange={(e) => updateBot(idx, (b) => ({ ...b, accountId: e.target.value }))}
                    className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 outline-none focus:border-rose-500"
                  >
                    <option value="">연결 계정 선택...</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.nickname} (Lv.{acc.level}
                        {acc.role === "ADMIN" ? " · 관리자" : ""})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLogBotId(bot.id);
                      document.getElementById("bot-profile-logs-panel")?.scrollIntoView({
                        behavior: "smooth",
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:text-white"
                  >
                    <History className="h-3 w-3" />
                    활동 내역 ({botLogCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRun(bot.id)}
                    disabled={runningBotId !== null}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/90 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {runningBotId === bot.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Play className="h-3 w-3" />
                    )}
                    지금 실행
                  </button>
                </div>
              </div>

              {/* Today (KST) Status Summary Bar */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/70 px-3 py-2 text-[11px]">
                <span className="font-semibold text-zinc-400">오늘 현황 (KST)</span>
                <span className="rounded-md bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-200">
                  글 작성 {postDone} / {postTarget}개
                </span>
                <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-200">
                  댓글·답변 {commentDone} / {commentTarget}개
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-bold ${
                    totalRemaining > 0
                      ? "bg-amber-500/15 text-amber-300"
                      : "bg-emerald-500/15 text-emerald-300"
                  }`}
                >
                  {totalRemaining > 0 ? `잔여 ${totalRemaining}개` : "오늘 목표 완료"}
                </span>
                <span className="text-[10px] text-zinc-500">
                  · 쪽지 회신 0 / 발신 0 (연동 대기)
                </span>
              </div>

              {/* Persona */}
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
                  페르소나 (성격 · 연령대 · 말투 · 관심사)
                </label>
                <textarea
                  rows={2}
                  value={bot.persona}
                  onChange={(e) => updateBot(idx, (b) => ({ ...b, persona: e.target.value }))}
                  placeholder="예: 30대 중반 기혼 남성. 현실적이고 공감 잘하는 따뜻한 말투. 육아와 재테크, 결혼생활 이야기에 관심이 많음."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white outline-none focus:border-rose-500"
                />
              </div>

              {/* Posts / Comments / Notes Settings */}
              <div className="grid gap-3 md:grid-cols-3">
                {/* Posts */}
                <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <PenSquare className="h-3.5 w-3.5 text-rose-400" />
                    게시글 작성 (1일)
                  </div>
                  {POST_BOARDS.map(({ key, label }) => {
                    const toggle = bot.posts[key];
                    return (
                      <div key={key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <label className="flex cursor-pointer items-center gap-2 text-zinc-200">
                            <input
                              type="checkbox"
                              checked={toggle.enabled}
                              onChange={(e) =>
                                updateBot(idx, (b) => ({
                                  ...b,
                                  posts: {
                                    ...b.posts,
                                    [key]: { ...b.posts[key], enabled: e.target.checked },
                                  },
                                }))
                              }
                              className="accent-rose-500"
                            />
                            {label}
                          </label>
                          {toggle.enabled && (
                            <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                              <span
                                className={`mr-1 rounded px-1 py-0.5 text-[10px] font-semibold ${
                                  countToday(key, "POST") >= toggle.dailyLimit
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : "bg-zinc-800 text-zinc-300"
                                }`}
                              >
                                {countToday(key, "POST")}/{toggle.dailyLimit}
                              </span>
                              <input
                                type="number"
                                min={0}
                                max={50}
                                value={toggle.dailyLimit}
                                onChange={(e) =>
                                  updateBot(idx, (b) => ({
                                    ...b,
                                    posts: {
                                      ...b.posts,
                                      [key]: {
                                        ...b.posts[key],
                                        dailyLimit: Math.max(0, Number(e.target.value) || 0),
                                      },
                                    },
                                  }))
                                }
                                className="w-12 rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-right text-white"
                              />
                              개
                            </div>
                          )}
                        </div>
                        {toggle.enabled && key === "stories" && (
                          <label className="ml-5 flex cursor-pointer items-center gap-1.5 text-[11px] text-amber-300/90">
                            <input
                              type="checkbox"
                              checked={Boolean(toggle.asGuest)}
                              onChange={(e) =>
                                updateBot(idx, (b) => ({
                                  ...b,
                                  posts: {
                                    ...b.posts,
                                    stories: { ...b.posts.stories, asGuest: e.target.checked },
                                  },
                                }))
                              }
                              className="accent-amber-500"
                            />
                            비 로그인 (익명의 밤손님으로 작성)
                          </label>
                        )}
                        {toggle.enabled && key === "consult" && (
                          <label className="ml-5 flex cursor-pointer items-center gap-1.5 text-[11px] text-sky-300/90">
                            <input
                              type="checkbox"
                              checked={Boolean(toggle.randomNickname)}
                              onChange={(e) =>
                                updateBot(idx, (b) => ({
                                  ...b,
                                  posts: {
                                    ...b.posts,
                                    consult: {
                                      ...b.posts.consult,
                                      randomNickname: e.target.checked,
                                    },
                                  },
                                }))
                              }
                              className="accent-sky-500"
                            />
                            랜덤 닉네임으로 작성
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Comments */}
                <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <MessageSquare className="h-3.5 w-3.5 text-sky-400" />
                    게시글 답글 / 댓글 (1일)
                  </div>
                  {COMMENT_BOARDS.map(({ key, label }) => {
                    const toggle = bot.comments[key];
                    return (
                      <div key={key} className="flex items-center justify-between gap-2 text-xs">
                        <label className="flex cursor-pointer items-center gap-2 text-zinc-200">
                          <input
                            type="checkbox"
                            checked={toggle.enabled}
                            onChange={(e) =>
                              updateBot(idx, (b) => ({
                                ...b,
                                comments: {
                                  ...b.comments,
                                  [key]: { ...b.comments[key], enabled: e.target.checked },
                                },
                              }))
                            }
                            className="accent-sky-500"
                          />
                          {label}
                        </label>
                        {toggle.enabled && (
                          <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                            <span
                              className={`mr-1 rounded px-1 py-0.5 text-[10px] font-semibold ${
                                countToday(key, "COMMENT") >= toggle.dailyLimit
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-zinc-800 text-zinc-300"
                              }`}
                            >
                              {countToday(key, "COMMENT")}/{toggle.dailyLimit}
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={50}
                              value={toggle.dailyLimit}
                              onChange={(e) =>
                                updateBot(idx, (b) => ({
                                  ...b,
                                  comments: {
                                    ...b.comments,
                                    [key]: {
                                      ...b.comments[key],
                                      dailyLimit: Math.max(0, Number(e.target.value) || 0),
                                    },
                                  },
                                }))
                              }
                              className="w-12 rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-right text-white"
                            />
                            개
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Notes (DM) */}
                <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
                  <div className="flex items-center justify-between gap-1 text-xs font-bold text-white">
                    <span className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-amber-400" />
                      쪽지 기능
                    </span>
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
                      연동 대기
                    </span>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={bot.notes.createEnabled}
                      onChange={(e) =>
                        updateBot(idx, (b) => ({
                          ...b,
                          notes: { ...b.notes, createEnabled: e.target.checked },
                        }))
                      }
                      className="accent-amber-500"
                    />
                    신규 쪽지 생성
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={bot.notes.replyEnabled}
                      onChange={(e) =>
                        updateBot(idx, (b) => ({
                          ...b,
                          notes: { ...b.notes, replyEnabled: e.target.checked },
                        }))
                      }
                      className="accent-amber-500"
                    />
                    쪽지 댓글(답장)
                  </label>
                  <p className="pt-1 text-[10px] leading-relaxed text-zinc-500">
                    현재 밤의 백과에는 쪽지(DM) 테이블이 없어 설정만 저장됩니다. (Meetle 연동 시 바로 활용 가능)
                  </p>
                </div>
              </div>

              {/* Per-Bot Schedule Times (KST) */}
              <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    스케줄 (자동 활동 시간대 · KST)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateBot(idx, (b) => ({
                        ...b,
                        scheduleTimes: [...(b.scheduleTimes || []), "12:00"],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-zinc-800"
                  >
                    <Plus className="h-3 w-3" />
                    시간 추가
                  </button>
                </div>

                {(bot.scheduleTimes || []).length === 0 ? (
                  <p className="text-[11px] text-zinc-500">
                    지정된 시간이 없습니다. <strong>+ 시간 추가</strong>를 눌러 원하는 실행 시각(예: 09:00, 14:30, 22:00)을 추가한 뒤 상단 <strong>전체 봇 저장</strong>을 눌러주세요.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(bot.scheduleTimes || []).map((t, tIdx) => (
                      <div
                        key={`${bot.id}-sched-${tIdx}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1"
                      >
                        <input
                          type="time"
                          value={t}
                          onChange={(e) =>
                            updateBot(idx, (b) => {
                              const next = [...(b.scheduleTimes || [])];
                              next[tIdx] = e.target.value;
                              return { ...b, scheduleTimes: next };
                            })
                          }
                          className="bg-transparent text-xs font-medium text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateBot(idx, (b) => ({
                              ...b,
                              scheduleTimes: (b.scheduleTimes || []).filter((_, i) => i !== tIdx),
                            }))
                          }
                          aria-label="시간 삭제"
                          className="rounded p-0.5 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Activity Logs per Bot */}
      <div
        id="bot-profile-logs-panel"
        className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <History className="h-4 w-4 text-sky-400" />
            봇별 활동 내역
          </div>
          <select
            value={selectedLogBotId}
            onChange={(e) => setSelectedLogBotId(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-zinc-200"
          >
            <option value="ALL">전체 봇 ({logs.length}건)</option>
            {config.bots.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({logs.filter((l) => l.botId === b.id).length}건)
              </option>
            ))}
          </select>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-8 text-center text-xs text-zinc-500">
            아직 기록된 개별 봇 활동 내역이 없습니다.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-zinc-800/80">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
                <tr>
                  <th className="px-3 py-2">일시</th>
                  <th className="px-3 py-2">봇 / 계정</th>
                  <th className="px-3 py-2">게시판 / 작업</th>
                  <th className="px-3 py-2">선정 기준</th>
                  <th className="px-3 py-2">대상 · 내용 요약</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {filteredLogs.slice(0, 80).map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-900/50">
                    <td className="whitespace-nowrap px-3 py-2 text-zinc-400">
                      {formatKst(log.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="font-semibold text-white">{log.botName}</span>
                      <span className="ml-1 text-[11px] text-zinc-400">({log.accountNick})</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200">
                        {BOARD_NAME[log.board] || log.board}
                      </span>{" "}
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          log.action === "POST"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-sky-500/20 text-sky-300"
                        }`}
                      >
                        {log.action === "POST" ? "글작성" : "댓글"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-[11px] text-emerald-300">
                      {log.priorityUsed || "-"}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-zinc-100">{log.targetTitle}</div>
                      <div className="text-[11px] text-zinc-400">{log.summary}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
