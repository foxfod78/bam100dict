"use client";

import { useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";

const SITE_URL = "https://bam100.xyz";

export function ShareButton({
  title,
  path,
  description = "",
  buttonLabel = "공유",
  compact = false,
}: {
  title: string;
  path: string;
  description?: string;
  buttonLabel?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");

  const fullUrl = path.startsWith("http") ? path : `${SITE_URL}${path}`;
  const shareText = description ? `${title} - ${description}` : title;

  function trackShare(channel: string) {
    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "SHARE", targetId: path, meta: channel }),
    }).catch(() => {});
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      trackShare("copy");
      setCopied(true);
      setNotice("URL이 복사되었습니다!");
      setTimeout(() => {
        setCopied(false);
        setNotice("");
      }, 2200);
    } catch {
      setNotice("복사에 실패했습니다. 주소창 링크를 복사해주세요.");
    }
  }

  async function handleKakaoShare() {
    trackShare("kakao");
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: fullUrl,
        });
        setOpen(false);
        return;
      } catch {
        // User cancelled or unsupported -> fall back to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${fullUrl}`);
      setNotice("링크가 복사되었습니다! 카카오톡 채팅방에 붙여넣어 공유하세요.");
      setTimeout(() => setNotice(""), 3000);
    } catch {
      setNotice("링크를 복사한 뒤 카카오톡에 붙여넣어 주세요.");
    }
  }

  function handleFacebookShare() {
    trackShare("facebook");
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullUrl)}`;
    window.open(url, "_blank", "noopener,noreferrer,width=600,height=500");
  }

  function handleXShare() {
    trackShare("x");
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      shareText
    )}&url=${encodeURIComponent(fullUrl)}`;
    window.open(url, "_blank", "noopener,noreferrer,width=600,height=450");
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 font-medium text-zinc-200 transition hover:border-rose-500/50 hover:bg-zinc-800 ${
          compact ? "px-2.5 py-1.5 text-[11px]" : "px-3.5 py-2 text-xs"
        }`}
      >
        <Share2 className="h-3.5 w-3.5 text-rose-400" />
        {buttonLabel}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-bold text-white">
                <Share2 className="h-4 w-4 text-rose-400" />
                공유하기
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="line-clamp-2 text-xs text-zinc-400">{title}</p>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 py-3 text-zinc-100 transition hover:bg-zinc-800"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4 text-zinc-300" />
                )}
                URL 복사
              </button>

              <button
                type="button"
                onClick={handleKakaoShare}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#FEE500] py-3 text-[#191919] transition hover:brightness-95"
              >
                <span className="font-extrabold">TALK</span>
                카카오톡
              </button>

              <button
                type="button"
                onClick={handleFacebookShare}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#1877F2] py-3 text-white transition hover:brightness-110"
              >
                <span className="font-extrabold">f</span>
                Facebook
              </button>

              <button
                type="button"
                onClick={handleXShare}
                className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-black py-3 text-white transition hover:bg-zinc-900"
              >
                <span className="font-extrabold">𝕏</span>
                X (트위터)
              </button>
            </div>

            {notice && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-xs text-emerald-300">
                {notice}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
