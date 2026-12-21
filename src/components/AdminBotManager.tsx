"use client";

import { useState } from "react";
import {
  Bot,
  Play,
  Pause,
  Trash2,
  Plus,
  Clock,
  Users,
  Copy,
  Check,
  Loader2,
  RefreshCw,
} from "lucide-react";

export interface BotScheduleItem {
  id: string;
  name: string;
  isActive: boolean;
  storiesWrite: boolean;
  storiesComment: boolean;
  storiesDailyLimit: number;
  guidesWrite: boolean;
  guidesComment: boolean;
  guidesDailyLimit: number;
  termsComment: boolean;
  termsDailyLimit: number;
  accountIds: string[];
  nextAccountIdx: number;
  startAt: string;
  endAt: string;
  lastRunAt: string | null;
  createdAt: string;
}

export interface BotAccountItem {
  id: string;
  nickname: string;
  email: string;
  role: string;
  level: number;
  titleName: string | null;
}

export interface BotLogItem {
  id: string;
  scheduleId: string;
  board: string;
  action: string;
  targetId: string;
  targetTitle: string;
  accountId: string;
  accountNick: string;
  summary: string;
  createdAt: string;
}

function toDatetimeLocal(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatKst(iso: string | null) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
}

const BOARD_LABEL: Record<string, string> = {
  stories: "밤의 이야기",
  guides: "밤의 칼럼",
  terms: "용어 사전",
};

export function AdminBotManager({
  initialSchedules,
  accounts,
  initialLogs,
}: {
  initialSchedules: BotScheduleItem[];
  accounts: BotAccountItem[];
  initialLogs: BotLogItem[];
}) {
  const [schedules, setSchedules] = useState<BotScheduleItem[]>(initialSchedules);
  const [logs, setLogs] = useState<BotLogItem[]>(initialLogs);
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState("일일 콘텐츠 활동 봇");
  const [startAt, setStartAt] = useState(() => toDatetimeLocal(new Date()));
  const [endAt, setEndAt] = useState(() =>
    toDatetimeLocal(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))
  );
  const [storiesWrite, setStoriesWrite] = useState(true);
  const [storiesComment, setStoriesComment] = useState(true);
  const [storiesDailyLimit, setStoriesDailyLimit] = useState(2);
  const [guidesWrite, setGuidesWrite] = useState(false);
  const [guidesComment, setGuidesComment] = useState(true);
  const [guidesDailyLimit, setGuidesDailyLimit] = useState(1);
  const [termsComment, setTermsComment] = useState(true);
  const [termsDailyLimit, setTermsDailyLimit] = useState(3);
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>(() =>
    accounts.slice(0, 1).map((a) => a.id)
  );

  const [saving, setSaving] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const cronUrl = "https://bam100.xyz/api/cron/bots";

  const accountMap = new Map(accounts.map((a) => [a.id, a]));

  async function refreshAll() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/bots");
      if (!res.ok) throw new Error("불러오기 실패");
      const data = await res.json();
      setSchedules(
        (data.schedules || []).map((s: BotScheduleItem) => ({
          ...s,
          accountIds: Array.isArray(s.accountIds) ? s.accountIds : [],
        }))
      );
      setLogs(data.logs || []);
    } catch {
      setMessage({ type: "err", text: "목록을 새로고침하지 못했습니다." });
    } finally {
      setRefreshing(false);
    }
  }

  function toggleAccount(id: string) {
    setSelectedAccountIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleCopyCron() {
    try {
      await navigator.clipboard.writeText(cronUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setMessage({ type: "err", text: "클립보드 복사에 실패했습니다." });
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (selectedAccountIds.length === 0) {
      setMessage({ type: "err", text: "활동 계정을 최소 1개 이상 선택해주세요." });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/bots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          isActive: true,
          storiesWrite,
          storiesComment,
          storiesDailyLimit,
          guidesWrite,
          guidesComment,
          guidesDailyLimit,
          termsComment,
          termsDailyLimit,
          accountIds: selectedAccountIds,
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "스케줄 생성 실패" });
        return;
      }
      setMessage({ type: "ok", text: "자동 활동 봇 스케줄이 등록되었습니다." });
      await refreshAll();
    } catch {
      setMessage({ type: "err", text: "요청 중 오류가 발생했습니다." });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(schedule: BotScheduleItem) {
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/bots/${schedule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !schedule.isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "상태 변경 실패" });
        return;
      }
      setSchedules((prev) =>
        prev.map((s) => (s.id === schedule.id ? { ...s, isActive: !schedule.isActive } : s))
      );
      setMessage({
        type: "ok",
        text: !schedule.isActive ? "봇 스케줄을 활성화했습니다." : "봇 스케줄을 일시정지했습니다.",
      });
    } catch {
      setMessage({ type: "err", text: "상태 변경 중 오류가 발생했습니다." });
    }
  }

  async function handleRunNow(scheduleId: string) {
    setMessage(null);
    setRunningId(scheduleId);
    try {
      const res = await fetch("/api/admin/bots/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleId, force: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "수동 실행 실패" });
        return;
      }
      const results = Array.isArray(data.results) ? data.results : [];
      const total = results.reduce(
        (sum: number, r: { executed?: number }) => sum + (r.executed ?? 0),
        0
      );
      const reasons = results
        .map((r: { skippedReason?: string }) => r.skippedReason)
        .filter(Boolean)
        .join(", ");
      setMessage({
        type: "ok",
        text:
          total > 0
            ? `수동 실행 완료: 총 ${total}건 등록되었습니다.`
            : `실행된 작업이 없습니다.${reasons ? ` (${reasons})` : ""}`,
      });
      await refreshAll();
    } catch {
      setMessage({ type: "err", text: "실행 요청 중 오류가 발생했습니다." });
    } finally {
      setRunningId(null);
    }
  }

  async function handleDelete(scheduleId: string) {
    if (!confirm("이 봇 스케줄을 삭제하시겠습니까? 실행 로그도 함께 삭제됩니다.")) return;
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/bots/${scheduleId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMessage({ type: "err", text: data.error || "삭제 실패" });
        return;
      }
      setSchedules((prev) => prev.filter((s) => s.id !== scheduleId));
      setLogs((prev) => prev.filter((l) => l.scheduleId !== scheduleId));
      setMessage({ type: "ok", text: "봇 스케줄을 삭제했습니다." });
    } catch {
      setMessage({ type: "err", text: "삭제 중 오류가 발생했습니다." });
    }
  }

  function getStatusBadge(s: BotScheduleItem) {
    const now = Date.now();
    const start = new Date(s.startAt).getTime();
    const end = new Date(s.endAt).getTime();
    if (!s.isActive) {
      return (
        <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-400">
          일시정지
        </span>
      );
    }
    if (now > end) {
      return (
        <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-400">
          기간 종료
        </span>
      );
    }
    if (now < start) {
      return (
        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
          시작 대기
        </span>
      );
    }
    return (
      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
        활성 실행중
      </span>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-white">
            <Bot className="h-5 w-5 text-rose-400" />
            자동 활동 봇 관리
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            게시판별 글쓰기/댓글 활동과 1일 활동량, 순환 계정, 활동 기간을 설정합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshAll}
          disabled={refreshing}
          className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          새로고침
        </button>
      </div>

      {/* External Cron Info */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-amber-300">외부 자동 실행 (Cron) 엔드포인트</div>
          <button
            type="button"
            onClick={handleCopyCron}
            className="flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "복사됨" : "URL 복사"}
          </button>
        </div>
        <code className="mt-2 block break-all rounded-lg bg-zinc-950/60 px-3 py-2 text-[11px] text-amber-200">
          GET {cronUrl}
        </code>
        <p className="mt-2 text-[11px] leading-relaxed text-amber-200/80">
          Azure App Service Free(F1) 환경에는 상주 크론 데몬이 없으므로 cron-job.org 또는 GitHub
          Actions에서 1시간~수시간 주기로 위 URL을 호출하면 기간·일일 한도 내에서 자동 실행됩니다.
          서버 환경변수에 <code className="text-amber-100">CRON_SECRET</code>을 설정한 경우{" "}
          <code className="text-amber-100">Authorization: Bearer &lt;SECRET&gt;</code> 또는{" "}
          <code className="text-amber-100">?secret=&lt;SECRET&gt;</code> 파라미터를 함께 보내세요.
        </p>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            message.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Plus className="h-4 w-4 text-rose-400" />새 활동 봇 스케줄 등록
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">스케줄 이름</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-rose-500"
              placeholder="예: 주간 콘텐츠 봇"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              활동 시작 일시
            </label>
            <input
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              활동 종료 일시
            </label>
            <input
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>
        </div>

        {/* Boards */}
        <div>
          <div className="mb-2 text-xs font-semibold text-zinc-300">
            활동 범위 선택 (게시판별 글쓰기/댓글 및 1일 활동량)
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {/* Stories */}
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
              <div className="text-xs font-bold text-white">밤의 이야기</div>
              <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={storiesWrite}
                    onChange={(e) => setStoriesWrite(e.target.checked)}
                    className="accent-rose-500"
                  />
                  글쓰기
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={storiesComment}
                    onChange={(e) => setStoriesComment(e.target.checked)}
                    className="accent-rose-500"
                  />
                  댓글
                </label>
              </div>
              <label className="block text-[11px] text-zinc-400">
                1일 활동량 (0~50)
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={storiesDailyLimit}
                  onChange={(e) => setStoriesDailyLimit(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-rose-500"
                />
              </label>
            </div>

            {/* Guides */}
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
              <div>
                <div className="text-xs font-bold text-white">밤의 칼럼</div>
                <p className="text-[10px] text-zinc-500">글쓰기는 Lv.10+ 또는 ADMIN 계정만 실행</p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={guidesWrite}
                    onChange={(e) => setGuidesWrite(e.target.checked)}
                    className="accent-rose-500"
                  />
                  글쓰기
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={guidesComment}
                    onChange={(e) => setGuidesComment(e.target.checked)}
                    className="accent-rose-500"
                  />
                  댓글
                </label>
              </div>
              <label className="block text-[11px] text-zinc-400">
                1일 활동량 (0~20)
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={guidesDailyLimit}
                  onChange={(e) => setGuidesDailyLimit(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-rose-500"
                />
              </label>
            </div>

            {/* Terms */}
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
              <div>
                <div className="text-xs font-bold text-white">용어 사전</div>
                <p className="text-[10px] text-zinc-500">승인된 용어에 자연스러운 댓글 작성</p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={termsComment}
                    onChange={(e) => setTermsComment(e.target.checked)}
                    className="accent-rose-500"
                  />
                  댓글
                </label>
              </div>
              <label className="block text-[11px] text-zinc-400">
                1일 활동량 (0~50)
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={termsDailyLimit}
                  onChange={(e) => setTermsDailyLimit(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-rose-500"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Account Selection */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <Users className="h-3.5 w-3.5 text-zinc-400" />
              활동 계정 선택 ({selectedAccountIds.length}개 선택 · 여러 개 선택 시 순환 사용)
            </span>
            <div className="flex gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedAccountIds(accounts.map((a) => a.id))}
                className="text-zinc-400 hover:text-white"
              >
                전체 선택
              </button>
              <button
                type="button"
                onClick={() => setSelectedAccountIds([])}
                className="text-zinc-400 hover:text-white"
              >
                선택 해제
              </button>
            </div>
          </div>
          <div className="grid max-h-48 gap-2 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((acc) => {
              const checked = selectedAccountIds.includes(acc.id);
              return (
                <label
                  key={acc.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                    checked
                      ? "border-rose-500/60 bg-rose-500/10 text-white"
                      : "border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAccount(acc.id)}
                    className="accent-rose-500"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate font-semibold">
                      <span className="truncate">{acc.nickname}</span>
                      <span className="shrink-0 rounded bg-zinc-800 px-1 py-0.5 text-[10px] text-zinc-300">
                        Lv.{acc.level}
                      </span>
                      {acc.role === "ADMIN" && (
                        <span className="shrink-0 rounded bg-amber-500/20 px-1 py-0.5 text-[10px] text-amber-300">
                          ADMIN
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[10px] text-zinc-500">{acc.email}</div>
                  </div>
                </label>
              );
            })}
            {accounts.length === 0 && (
              <div className="col-span-full py-4 text-center text-xs text-zinc-500">
                활성 상태의 회원 계정이 없습니다.
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            스케줄 등록
          </button>
        </div>
      </form>

      {/* Schedule List */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white">등록된 봇 스케줄 ({schedules.length})</h2>
        {schedules.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-10 text-center text-xs text-zinc-500">
            등록된 자동 활동 봇 스케줄이 없습니다.
          </div>
        ) : (
          <div className="space-y-3">
            {schedules.map((s) => {
              const selectedNicks = (Array.isArray(s.accountIds) ? s.accountIds : []).map(
                (id) => accountMap.get(id)?.nickname || "(삭제된 계정)"
              );
              return (
                <div
                  key={s.id}
                  className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-white">{s.name}</span>
                        {getStatusBadge(s)}
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-400">
                        기간: {formatKst(s.startAt)} ~ {formatKst(s.endAt)} · 최근 실행:{" "}
                        {formatKst(s.lastRunAt)}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRunNow(s.id)}
                        disabled={runningId === s.id}
                        className="flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                      >
                        {runningId === s.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        지금 1회 실행
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(s)}
                        className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800"
                      >
                        {s.isActive ? (
                          <>
                            <Pause className="h-3 w-3" /> 일시정지
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3" /> 활성화
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-400 hover:border-rose-500/50 hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" /> 삭제
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 text-[11px] text-zinc-300 sm:grid-cols-3">
                    <div className="rounded-lg bg-zinc-950/70 px-3 py-2">
                      <span className="font-semibold text-white">밤의 이야기:</span>{" "}
                      {[s.storiesWrite && "글쓰기", s.storiesComment && "댓글"]
                        .filter(Boolean)
                        .join(", ") || "사용 안 함"}{" "}
                      (일 {s.storiesDailyLimit}건)
                    </div>
                    <div className="rounded-lg bg-zinc-950/70 px-3 py-2">
                      <span className="font-semibold text-white">밤의 칼럼:</span>{" "}
                      {[s.guidesWrite && "글쓰기", s.guidesComment && "댓글"]
                        .filter(Boolean)
                        .join(", ") || "사용 안 함"}{" "}
                      (일 {s.guidesDailyLimit}건)
                    </div>
                    <div className="rounded-lg bg-zinc-950/70 px-3 py-2">
                      <span className="font-semibold text-white">용어 사전:</span>{" "}
                      {s.termsComment ? "댓글" : "사용 안 함"} (일 {s.termsDailyLimit}건)
                    </div>
                  </div>

                  <div className="text-[11px] text-zinc-400">
                    <span className="font-semibold text-zinc-300">순환 계정:</span>{" "}
                    {selectedNicks.join(", ") || "없음"}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Logs */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white">최근 실행 이력 ({logs.length})</h2>
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950/60 text-[11px] text-zinc-400">
              <tr>
                <th className="px-4 py-2.5">일시</th>
                <th className="px-3 py-2.5">게시판</th>
                <th className="px-3 py-2.5">유형</th>
                <th className="px-3 py-2.5">계정</th>
                <th className="px-3 py-2.5">대상</th>
                <th className="px-4 py-2.5">요약</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70 text-zinc-300">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-zinc-500">
                    아직 실행 이력이 없습니다.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-800/30">
                    <td className="whitespace-nowrap px-4 py-2.5 text-[11px] text-zinc-400">
                      {formatKst(log.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {BOARD_LABEL[log.board] || log.board}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          log.action === "POST"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-sky-500/20 text-sky-300"
                        }`}
                      >
                        {log.action === "POST" ? "글쓰기" : "댓글"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium text-white">
                      {log.accountNick}
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-2.5">{log.targetTitle}</td>
                    <td className="max-w-[260px] truncate px-4 py-2.5 text-[11px] text-zinc-400">
                      {log.summary}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
