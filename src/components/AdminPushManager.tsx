"use client";

import { useState } from "react";
import { Bell, History, Send } from "lucide-react";
import type { PushBroadcastLog } from "@/lib/push";

function formatKstDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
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

export function AdminPushManager({
  initialSubscriberCount,
  initialHistory,
}: {
  initialSubscriberCount: number;
  initialHistory: PushBroadcastLog[];
}) {
  const [subscriberCount, setSubscriberCount] = useState(initialSubscriberCount);
  const [history, setHistory] = useState<PushBroadcastLog[]>(initialHistory);
  const [title, setTitle] = useState("밤의 백과");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/");
  const [sending, setSending] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setResultMsg(null);
    setSending(true);
    try {
      const res = await fetch("/api/admin/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResultMsg({ type: "err", text: data.error || "발송에 실패했습니다." });
        return;
      }
      setBody("");
      if (typeof data.subscriberCount === "number") {
        setSubscriberCount(data.subscriberCount);
      }
      if (data.log) {
        setHistory((prev) => [data.log as PushBroadcastLog, ...prev]);
      }
      setResultMsg({
        type: "ok",
        text: `발송 완료! 대상 ${data.targetCount ?? data.sent + data.failed}대 / 성공 ${data.sent}건 / 실패 ${data.failed}건 (만료 정리 ${data.cleaned}건)`,
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">푸시 알림 발송</h1>
          <p className="mt-1 text-sm text-zinc-400">
            알림을 허용한 PC 웹 · 모바일 웹 · PWA 구독자에게 웹 푸시 메시지를 발송합니다.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300">
          <Bell className="h-4 w-4" />
          현재 구독 기기: {subscriberCount.toLocaleString()}대
        </div>
      </div>

      <form
        onSubmit={handleSend}
        className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-6"
      >
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
            알림 제목
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={80}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
            알림 내용 *
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            required
            maxLength={250}
            placeholder="예: 오늘의 인기 밤의 칼럼과 새로운 퀴즈가 업데이트되었어요!"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
            클릭 시 이동 경로 (URL)
          </label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="/quiz 또는 /guides"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>

        {resultMsg && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs ${
              resultMsg.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
            }`}
          >
            {resultMsg.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending || subscriberCount === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? "발송 중..." : "전체 구독자에게 발송"}
          </button>
        </div>
      </form>

      {/* Broadcast History */}
      <div className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-bold text-white">
            <History className="h-4 w-4 text-sky-400" />
            발송 히스토리
          </div>
          <span className="text-xs text-zinc-400">총 {history.length}건</span>
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-10 text-center text-xs text-zinc-500">
            아직 발송된 푸시 알림 이력이 없습니다.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-800/80">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 text-zinc-400">
                <tr>
                  <th className="w-[140px] px-4 py-3 font-semibold">발송 일자</th>
                  <th className="w-[130px] px-4 py-3 font-semibold">발송 대상수</th>
                  <th className="px-4 py-3 font-semibold">발송 내용</th>
                  <th className="w-[110px] px-4 py-3 font-semibold">발송인</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 bg-zinc-950/40 text-zinc-200">
                {history.map((item) => (
                  <tr key={item.id} className="align-top transition hover:bg-zinc-900/50">
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-400">
                      {formatKstDateTime(item.sentAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="font-semibold text-white">
                        {item.targetCount.toLocaleString()}대
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                          성공 {item.sentCount}
                        </span>
                        {item.failedCount > 0 && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                            실패 {item.failedCount}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{item.title}</div>
                      <div className="mt-0.5 whitespace-pre-wrap break-words text-zinc-300">
                        {item.body}
                      </div>
                      {item.url && (
                        <div className="mt-1 text-[11px] text-sky-400">{item.url}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-300">
                      {item.senderNickname}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
