"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Pin, Trash2, ExternalLink, CheckCircle2 } from "lucide-react";
import { getConsultCategory } from "@/lib/consult";

export interface AdminConsultRow {
  id: string;
  seqNo: number;
  category: string;
  title: string;
  displayNickname: string;
  authorNickname: string;
  acceptedAnswerId: string | null;
  isPinned: boolean;
  isVisible: boolean;
  viewCount: number;
  likeCount: number;
  answerCount: number;
  createdAt: string;
}

export function AdminConsultManager({
  initialQuestions,
}: {
  initialQuestions: AdminConsultRow[];
}) {
  const [rows, setRows] = useState<AdminConsultRow[]>(initialQuestions);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function patchRow(id: string, data: { isPinned?: boolean; isVisible?: boolean }) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/consult/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setRows((prev) =>
          prev.map((r) => (r.id === id ? { ...r, ...data } : r))
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function deleteRow(id: string) {
    if (!confirm("이 질문과 모든 답변을 삭제하시겠습니까?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/consult/${id}`, { method: "DELETE" });
      if (res.ok) {
        setRows((prev) => prev.filter((r) => r.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">밤의 상담소 관리</h1>
        <p className="mt-1 text-xs text-zinc-400">
          전체 질문 {rows.length}건 · 노출/비노출, 상단 고정, 삭제를 관리할 수 있습니다.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-zinc-800 bg-zinc-950/60 text-[11px] text-zinc-400">
            <tr>
              <th className="px-3 py-3">No.</th>
              <th className="px-3 py-3">카테고리</th>
              <th className="px-3 py-3">제목</th>
              <th className="px-3 py-3">표시 닉네임 (실제 계정)</th>
              <th className="px-3 py-3">상태</th>
              <th className="px-3 py-3">답변/조회</th>
              <th className="px-3 py-3 text-right">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70 text-zinc-300">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-zinc-500">
                  등록된 질문이 없습니다.
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const cat = getConsultCategory(r.category);
                return (
                  <tr key={r.id} className="hover:bg-zinc-800/30">
                    <td className="px-3 py-3 text-zinc-500">{r.seqNo}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cat.badgeClass}`}>
                        {cat.shortLabel}
                      </span>
                    </td>
                    <td className="max-w-[260px] px-3 py-3">
                      <Link
                        href={`/consult/${r.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-semibold text-white hover:text-rose-300"
                      >
                        <span className="truncate">{r.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-zinc-500" />
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="font-medium text-zinc-100">{r.displayNickname}</span>
                      <span className="ml-1 text-[10px] text-zinc-500">({r.authorNickname})</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {r.acceptedAnswerId ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> 해결
                        </span>
                      ) : (
                        <span className="text-zinc-500">대기</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-zinc-400">
                      {r.answerCount} / {r.viewCount}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => patchRow(r.id, { isPinned: !r.isPinned })}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                            r.isPinned
                              ? "border-amber-500/40 bg-amber-500/20 text-amber-300"
                              : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-white"
                          }`}
                        >
                          <Pin className="h-3 w-3" />
                          고정
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => patchRow(r.id, { isVisible: !r.isVisible })}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                            r.isVisible
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                              : "border-zinc-700 bg-zinc-950 text-zinc-500"
                          }`}
                        >
                          {r.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {r.isVisible ? "노출" : "숨김"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => deleteRow(r.id)}
                          className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
