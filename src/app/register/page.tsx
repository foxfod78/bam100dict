"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

interface PolicyModalData {
  heading: string;
  version: string;
  title: string;
  content: string;
  href: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalPolicy, setModalPolicy] = useState<PolicyModalData | null>(null);
  const [loadingPolicy, setLoadingPolicy] = useState(false);

  async function openPolicyModal(type: "TERMS" | "PRIVACY") {
    setLoadingPolicy(true);
    try {
      const res = await fetch(`/api/policies?type=${type}`);
      const data = await res.json();
      const latest = data.latest;
      if (latest) {
        setModalPolicy({
          heading: type === "TERMS" ? "서비스 이용약관" : "개인정보처리방침",
          version: latest.version,
          title: latest.title,
          content: latest.content,
          href: type === "TERMS" ? "/policies/terms" : "/policies/privacy",
        });
      } else {
        setModalPolicy({
          heading: type === "TERMS" ? "서비스 이용약관" : "개인정보처리방침",
          version: "-",
          title: "등록된 약관 없음",
          content: "현재 공개된 약관이 없습니다. 관리자에게 문의해 주세요.",
          href: type === "TERMS" ? "/policies/terms" : "/policies/privacy",
        });
      }
    } finally {
      setLoadingPolicy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!termsAgreed || !privacyAgreed) {
      setError("이용약관 및 개인정보처리방침에 모두 동의해 주세요.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          nickname,
          password,
          adultConfirmed,
          termsAgreed,
          privacyAgreed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "회원가입에 실패했습니다.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="mx-auto mt-10 max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/60 p-8">
        <h1 className="text-2xl font-bold text-white">회원가입</h1>
        <p className="mt-1 text-sm text-zinc-400">닉네임으로 활동하며 경험치와 호칭을 쌓아보세요.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">이메일</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">닉네임 (2~16자)</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={16}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="사전에 표시될 닉네임"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">비밀번호 (6자 이상)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호 입력"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>

          <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-xs text-zinc-300">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openPolicyModal("TERMS")}
                disabled={loadingPolicy}
                className="shrink-0 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-rose-300 hover:border-rose-500/50 hover:text-rose-200"
              >
                자세히 보기
              </button>
              <label htmlFor="agree-terms" className="flex cursor-pointer items-center gap-2">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={termsAgreed}
                  onChange={(e) => setTermsAgreed(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
                <span>[필수] 서비스 이용약관 동의</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openPolicyModal("PRIVACY")}
                disabled={loadingPolicy}
                className="shrink-0 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-rose-300 hover:border-rose-500/50 hover:text-rose-200"
              >
                자세히 보기
              </button>
              <label htmlFor="agree-privacy" className="flex cursor-pointer items-center gap-2">
                <input
                  id="agree-privacy"
                  type="checkbox"
                  checked={privacyAgreed}
                  onChange={(e) => setPrivacyAgreed(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
                <span>[필수] 개인정보처리방침 동의</span>
              </label>
            </div>

            <label className="flex cursor-pointer items-start gap-2 border-t border-zinc-800/80 pt-2.5">
              <input
                type="checkbox"
                checked={adultConfirmed}
                onChange={(e) => setAdultConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-rose-600"
              />
              <span>[필수] 본인은 만 19세 이상의 성인이며, 서비스 이용 수칙에 동의합니다.</span>
            </label>
          </div>

          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
          >
            {loading ? "가입 처리 중..." : "가입하기"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-zinc-400">
          이미 계정이 있으신가요?{" "}
          <Link href="/login" className="font-semibold text-rose-400 hover:underline">
            로그인
          </Link>
        </p>
      </div>

      {modalPolicy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="flex max-h-[82vh] w-full max-w-2xl flex-col rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-white">
                  {modalPolicy.heading} <span className="text-xs font-normal text-rose-300">v{modalPolicy.version}</span>
                </h2>
                <p className="text-xs text-zinc-400">{modalPolicy.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalPolicy(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto whitespace-pre-line px-5 py-4 text-sm leading-7 text-zinc-300">
              {modalPolicy.content}
            </div>
            <div className="flex items-center justify-between border-t border-zinc-800 px-5 py-3">
              <Link
                href={modalPolicy.href}
                target="_blank"
                className="text-xs text-zinc-400 underline hover:text-rose-300"
              >
                이전 버전 포함 전체 보기 ↗
              </Link>
              <button
                type="button"
                onClick={() => setModalPolicy(null)}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
