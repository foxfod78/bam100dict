"use client";

import { useState } from "react";
import Link from "next/link";
import { BookPlus, CheckCircle2 } from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
}

export function NewTermForm({ categories }: { categories: CategoryOption[] }) {
  const [word, setWord] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [example, setExample] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedWord, setSubmittedWord] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, categoryId, summary, description, example }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "등록 신청에 실패했습니다.");
        return;
      }
      setSubmittedWord(data.term.word);
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedWord) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
        <h2 className="mt-3 text-xl font-bold text-white">용어 등록 신청이 완료되었습니다!</h2>
        <p className="mt-2 text-sm text-zinc-300">
          <strong>&lsquo;{submittedWord}&rsquo;</strong> 용어는 관리자 검토 및 승인 후 사전에 정식 등록됩니다.
          승인 시 경험치(+50 XP)와 레벨이 자동으로 반영됩니다.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/dictionary"
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            용어사전으로
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedWord(null);
              setWord("");
              setSummary("");
              setDescription("");
              setExample("");
            }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            다른 용어 추가하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8">
      <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <BookPlus className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">새 용어 등록 신청</h1>
          <p className="text-xs text-zinc-400">
            나만의 정보를 공유해 주세요! 관리자 승인 후 사전에 등록되며 경험치(+50 XP)가 지급됩니다.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">용어명 *</label>
          <input
            type="text"
            required
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="예: 에어석션"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">카테고리 *</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-300">한 줄 요약 *</label>
        <input
          type="text"
          required
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="용어의 뜻을 한 줄로 알기 쉽게 요약해 주세요"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-300">상세 설명 *</label>
        <textarea
          rows={5}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="초보자도 이해하기 쉽게 특징, 사용 맥락, 주의사항 등을 설명해 주세요. (업소 홍보·음란물·불법 정보는 승인되지 않습니다)"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-300">사용 예시 (선택)</label>
        <input
          type="text"
          value={example}
          onChange={(e) => setExample(e.target.value)}
          placeholder="실제 대화에서 쓰이는 예문을 적어 주세요"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Link
          href="/dictionary"
          className="rounded-xl border border-zinc-800 px-4 py-2.5 text-xs font-medium text-zinc-400 hover:text-white"
        >
          취소
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
        >
          {submitting ? "신청 중..." : "사전 등록 신청하기"}
        </button>
      </div>
    </form>
  );
}
