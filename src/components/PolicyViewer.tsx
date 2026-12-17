"use client";

import { useState } from "react";
import { FileText, Calendar } from "lucide-react";

export interface PublicPolicyItem {
  id: string;
  type: "TERMS" | "PRIVACY";
  version: string;
  title: string;
  content: string;
  publishedAt: string | null;
}

export function PolicyViewer({
  heading,
  policies,
}: {
  heading: string;
  policies: PublicPolicyItem[];
}) {
  const [selectedId, setSelectedId] = useState(policies[0]?.id ?? "");
  const current = policies.find((p) => p.id === selectedId) ?? policies[0];

  if (!current) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
        현재 공개된 {heading}이(가) 없습니다.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white sm:text-2xl">{heading}</h1>
            <p className="text-xs text-zinc-400">
              현재 열람 중인 버전: v{current.version}
              {current.id === policies[0]?.id && " (최신)"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="policy-version-select" className="text-xs text-zinc-400">
            버전 선택
          </label>
          <select
            id="policy-version-select"
            value={current.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-100 outline-none focus:border-rose-500"
          >
            {policies.map((p, idx) => (
              <option key={p.id} value={p.id}>
                v{p.version} {idx === 0 ? "(최신)" : ""} — {p.publishedAt ? p.publishedAt.slice(0, 10) : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <article className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
          <h2 className="text-base font-semibold text-white">{current.title}</h2>
          {current.publishedAt && (
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <Calendar className="h-3.5 w-3.5" />
              시행일: {current.publishedAt.slice(0, 10)}
            </span>
          )}
        </div>
        <div className="whitespace-pre-line text-sm leading-7 text-zinc-300">{current.content}</div>
      </article>
    </div>
  );
}
