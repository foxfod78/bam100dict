"use client";

import { useState } from "react";
import { Mail, CheckCircle2 } from "lucide-react";

export function ContactForm({
  defaultName,
  defaultEmail,
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [name, setName] = useState(defaultName ?? "");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "문의 접수에 실패했습니다.");
        return;
      }
      setDone(true);
      setSubject("");
      setContent("");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
        <h2 className="mt-3 text-xl font-bold text-white">문의가 정상적으로 접수되었습니다</h2>
        <p className="mt-2 text-sm text-zinc-300">
          남겨주신 내용은 운영팀(biz@bam100.xyz)으로 전달되었으며 확인 후 답변드리겠습니다.
        </p>
        <button
          type="button"
          onClick={() => setDone(false)}
          className="mt-5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
        >
          추가 문의하기
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-8">
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-4">
        <Mail className="h-5 w-5 text-rose-400" />
        <div>
          <h2 className="text-base font-bold text-white">1:1 문의 / 제휴 문의</h2>
          <p className="text-xs text-zinc-400">접수된 문의는 관리자 및 biz@bam100.xyz 로 전달됩니다.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-zinc-300">이름 (또는 닉네임) *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름 또는 닉네임"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-300">답변 받을 이메일 *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-zinc-300">제목 *</label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="문의 제목을 입력하세요"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs text-zinc-300">문의 내용 *</label>
        <textarea
          rows={6}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="서비스 이용 문의, 오류 제보, 광고/제휴 문의 내용을 자세히 적어 주세요."
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
        >
          {submitting ? "전송 중..." : "문의 접수하기"}
        </button>
      </div>
    </form>
  );
}
