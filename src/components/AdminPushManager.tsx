"use client";

import { useState } from "react";
import { Bell, Send } from "lucide-react";

export function AdminPushManager({
  initialSubscriberCount,
}: {
  initialSubscriberCount: number;
}) {
  const [subscriberCount] = useState(initialSubscriberCount);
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
      setResultMsg({
        type: "ok",
        text: `발송 완료! 성공 ${data.sent}건 / 실패 ${data.failed}건 (만료 정리 ${data.cleaned}건)`,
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
            알림을 허용한 모바일 · PWA 구독자에게 웹 푸시 메시지를 발송합니다.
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
    </div>
  );
}
