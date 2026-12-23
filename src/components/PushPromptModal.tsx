"use client";

import { useEffect, useState } from "react";
import { BellRing, X } from "lucide-react";
import {
  getActivePushSubscription,
  isWebPushSupported,
  type PushPromptContext,
  subscribeWebPush,
} from "@/lib/web-push-client";

const SNOOZE_KEY = "push_prompt_snoozed";

const CONTEXT_COPY: Record<PushPromptContext, { title: string; body: string }> = {
  post: {
    title: "작성하신 글의 소식을 놓치지 마세요!",
    body: "푸시 알림을 켜두시면 이 글에 좋아요나 새 댓글·답변이 달릴 때 바로 알려드릴게요.",
  },
  comment: {
    title: "댓글 반응을 바로 알려드릴까요?",
    body: "푸시 알림을 켜두시면 내 댓글에 좋아요나 답글이 달릴 때 실시간으로 알림을 받으실 수 있어요.",
  },
  answer: {
    title: "답변 반응을 바로 알려드릴까요?",
    body: "푸시 알림을 켜두시면 내 답변이 채택되거나 좋아요·댓글이 달릴 때 바로 알려드릴게요.",
  },
};

export function PushPromptModal() {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<PushPromptContext>("comment");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const onOpenPrompt = async (event: Event) => {
      if (!isWebPushSupported()) return;
      if (Notification.permission === "denied") return;
      if (sessionStorage.getItem(SNOOZE_KEY) === "1") return;

      try {
        const existing = await getActivePushSubscription();
        if (existing) return;
      } catch {
        return;
      }

      const detail = (event as CustomEvent<{ context?: PushPromptContext }>).detail;
      setContext(detail?.context || "comment");
      setErrorMsg("");
      setSuccessMsg("");
      setOpen(true);
    };

    window.addEventListener("open-push-prompt", onOpenPrompt);
    return () => {
      window.removeEventListener("open-push-prompt", onOpenPrompt);
    };
  }, []);

  function handleLater() {
    try {
      sessionStorage.setItem(SNOOZE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
  }

  async function handleEnablePush() {
    if (loading) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const result = await subscribeWebPush();
      if (result.ok) {
        setSuccessMsg("푸시 알림이 켜졌습니다! 이제 반응을 바로 알려드릴게요.");
        setTimeout(() => {
          setOpen(false);
        }, 1200);
      } else if (result.reason === "denied") {
        setErrorMsg("브라우저 알림 권한이 차단되었습니다. 주소창 설정에서 허용해 주세요.");
      } else if (result.reason === "unsupported") {
        setErrorMsg("현재 브라우저에서는 푸시 알림을 지원하지 않습니다.");
      } else {
        setErrorMsg("알림 설정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const copy = CONTEXT_COPY[context];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={handleLater}
    >
      <div
        className="w-full max-w-sm space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/20 to-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30">
            <BellRing className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={handleLater}
            aria-label="닫기"
            className="rounded-lg p-1 text-zinc-500 transition hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-white">{copy.title}</h3>
          <p className="text-xs leading-relaxed text-zinc-400">{copy.body}</p>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {successMsg}
          </div>
        )}

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={handleEnablePush}
            disabled={loading || Boolean(successMsg)}
            className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-60"
          >
            {loading ? "알림 켜는 중..." : successMsg ? "설정 완료!" : "푸시 알림 켜기"}
          </button>
          <button
            type="button"
            onClick={handleLater}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/60 py-2.5 text-xs font-medium text-zinc-400 transition hover:text-white"
          >
            나중에 하기
          </button>
        </div>

        <p className="text-center text-[11px] text-zinc-500">
          언제든 <span className="text-zinc-300">계정 관리 → 내 정보 관리</span>에서 ON/OFF 할 수 있어요.
        </p>
      </div>
    </div>
  );
}
