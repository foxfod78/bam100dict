"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { CONSULT_CATEGORIES } from "@/lib/consult";
import { requestPushPrompt } from "@/lib/web-push-client";

export function ConsultForm({ defaultNickname }: { defaultNickname: string }) {
  const router = useRouter();
  const [category, setCategory] = useState("love");
  const [displayNickname, setDisplayNickname] = useState(defaultNickname);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          displayNickname: displayNickname.trim() || defaultNickname,
          title,
          content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "질문 등록에 실패했습니다.");
        setSubmitting(false);
        return;
      }
      requestPushPrompt("post");
      router.push(`/consult/${data.question.id}`);
      router.refresh();
    } catch {
      setError("질문 등록 중 오류가 발생했습니다.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/consult"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        밤의 상담소 목록
      </Link>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-zinc-800/80 bg-zinc-900/50 p-6 sm:p-8"
      >
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">밤의 상담소 질문 작성</h1>
          <p className="mt-1 text-xs text-zinc-400">
            질문 등록 시 <strong className="text-amber-300">+10 XP</strong>가 지급되며, HTML 태그는
            사용할 수 없습니다(순수 텍스트 + 줄바꿈).
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">카테고리 *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            >
              {CONSULT_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              이 질문의 표시 닉네임 *
            </label>
            <input
              type="text"
              value={displayNickname}
              onChange={(e) => setDisplayNickname(e.target.value)}
              maxLength={20}
              required
              placeholder="질문별로 원하는 별칭 입력"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
            <p className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              계정 기본 닉네임은 바뀌지 않으며 이 질문에만 표시됩니다.
            </p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">제목 *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
            placeholder="고민의 핵심을 한 줄로 적어주세요 (최대 120자)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">고민 내용 *</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            maxLength={5000}
            required
            placeholder="상황, 기간, 궁금한 점을 편하게 적어주세요. (HTML 태그 불가, 줄바꿈 가능)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm leading-relaxed text-white outline-none focus:border-rose-500"
          />
          <div className="mt-1 text-right text-[11px] text-zinc-500">{content.length} / 5000</div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Link
            href="/consult"
            className="rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            취소
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            {submitting ? "등록 중..." : "질문 등록하기"}
          </button>
        </div>
      </form>
    </div>
  );
}
