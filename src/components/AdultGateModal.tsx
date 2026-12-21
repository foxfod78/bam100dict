"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";

export function AdultGateModal({ initiallyVerified }: { initiallyVerified: boolean }) {
  const [verified, setVerified] = useState(initiallyVerified);
  const [declined, setDeclined] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (verified) return null;

  async function handleConfirm() {
    setLoading(true);
    try {
      await fetch("/api/gate", { method: "POST" });
      setVerified(true);
      window.dispatchEvent(new Event("adult-gate-verified"));
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">만 19세 이상 성인 확인</h2>
            <p className="text-xs text-zinc-400">성인 용어 및 지식 공유 커뮤니티</p>
          </div>
        </div>

        {declined ? (
          <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-300">
            <p>만 19세 미만은 본 서비스를 이용하실 수 없습니다.</p>
            <button
              onClick={() => setDeclined(false)}
              className="text-xs text-zinc-400 underline hover:text-zinc-200"
            >
              이전 화면으로 돌아가기
            </button>
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm leading-relaxed text-zinc-300">
              이 서비스는 성인들만 쓰는 용어, 성인용품, 성인 문화 등 <strong>성인 대상 지식 정보</strong>를 다루고 있습니다.
              불법 정보·업소 홍보·음란물은 엄격히 금지되며, 만 19세 이상 성인만 이용할 수 있습니다.
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                onClick={handleConfirm}
                disabled={loading}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {loading ? "확인 중..." : "네, 만 19세 이상 성인입니다"}
              </button>
              <button
                onClick={() => setDeclined(true)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
              >
                나가기
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
