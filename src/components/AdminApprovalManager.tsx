"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, XCircle } from "lucide-react";

export interface PendingTermItem {
  id: string;
  word: string;
  summary: string;
  description: string;
  example: string | null;
  createdAt: string;
  category: { name: string };
  author: { nickname: string; level: number; titleName: string };
}

export interface PendingRevisionItem {
  id: string;
  proposedSummary: string;
  proposedDescription: string;
  reason: string | null;
  createdAt: string;
  term: { id: string; word: string; summary: string; description: string };
  proposer: { nickname: string; level: number; titleName: string };
}

export function AdminApprovalManager({
  initialTerms,
  initialRevisions,
}: {
  initialTerms: PendingTermItem[];
  initialRevisions: PendingRevisionItem[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"TERM" | "REVISION">("TERM");
  const [terms, setTerms] = useState<PendingTermItem[]>(initialTerms);
  const [revisions, setRevisions] = useState<PendingRevisionItem[]>(initialRevisions);
  const [processingId, setProcessingId] = useState<string | null>(null);

  async function reloadQueue() {
    const res = await fetch("/api/admin/approvals");
    if (res.ok) {
      const data = await res.json();
      setTerms(data.pendingTerms);
      setRevisions(data.pendingRevisions);
      router.refresh();
    }
  }

  async function handleAction(id: string, kind: "TERM" | "REVISION", action: "APPROVE" | "REJECT") {
    let rejectReason = "";
    if (action === "REJECT") {
      rejectReason = prompt("반려 사유를 입력하세요 (선택):") ?? "";
    }
    setProcessingId(id);
    try {
      await fetch(`/api/admin/approvals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, action, rejectReason }),
      });
      await reloadQueue();
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">승인 관리</h1>
          <p className="mt-1 text-sm text-zinc-400">
            회원이 등록한 신규 단어 및 수정 제안을 검토합니다. 승인 시 작성자에게 경험치와 레벨이 자동 반영됩니다.
          </p>
        </div>

        <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("TERM")}
            className={`rounded-lg px-4 py-1.5 font-semibold transition ${
              tab === "TERM" ? "bg-rose-600 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            신규 단어 ({terms.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("REVISION")}
            className={`rounded-lg px-4 py-1.5 font-semibold transition ${
              tab === "REVISION" ? "bg-rose-600 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            수정 제안 ({revisions.length})
          </button>
        </div>
      </div>

      {tab === "TERM" ? (
        terms.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
            승인 대기 중인 신규 단어가 없습니다.
          </div>
        ) : (
          <div className="space-y-4">
            {terms.map((item) => (
              <div key={item.id} className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-300">
                      {item.category.name}
                    </span>
                    <h3 className="text-lg font-bold text-white">{item.word}</h3>
                  </div>
                  <span className="text-xs text-zinc-400">
                    신청자: <strong className="text-zinc-200">{item.author.nickname}</strong> (Lv.{item.author.level} · {item.author.titleName}) · {item.createdAt.slice(0, 10)}
                  </span>
                </div>

                <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 text-sm">
                  <p className="font-medium text-rose-200">{item.summary}</p>
                  <p className="whitespace-pre-line text-xs leading-6 text-zinc-300">{item.description}</p>
                  {item.example && (
                    <p className="text-xs italic text-zinc-400">예시: &ldquo;{item.example}&rdquo;</p>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={processingId === item.id}
                    onClick={() => handleAction(item.id, "TERM", "REJECT")}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
                  >
                    <XCircle className="h-4 w-4 text-rose-400" />
                    반려
                  </button>
                  <button
                    type="button"
                    disabled={processingId === item.id}
                    onClick={() => handleAction(item.id, "TERM", "APPROVE")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Check className="h-4 w-4" />
                    승인 (+50 XP)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : revisions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
          검토 대기 중인 설명 수정 제안이 없습니다.
        </div>
      ) : (
        <div className="space-y-4">
          {revisions.map((rev) => (
            <div key={rev.id} className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-white">{rev.term.word} — 수정 제안</h3>
                <span className="text-xs text-zinc-400">
                  제안자: <strong className="text-zinc-200">{rev.proposer.nickname}</strong> (Lv.{rev.proposer.level})
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 text-xs">
                  <div className="mb-1.5 font-semibold text-zinc-400">기존 내용</div>
                  <p className="font-medium text-zinc-200">{rev.term.summary}</p>
                  <p className="mt-2 whitespace-pre-line text-zinc-400">{rev.term.description}</p>
                </div>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs">
                  <div className="mb-1.5 font-semibold text-emerald-300">수정 제안 내용</div>
                  <p className="font-medium text-white">{rev.proposedSummary}</p>
                  <p className="mt-2 whitespace-pre-line text-zinc-200">{rev.proposedDescription}</p>
                </div>
              </div>

              {rev.reason && <p className="text-xs text-zinc-400">수정 사유: {rev.reason}</p>}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={processingId === rev.id}
                  onClick={() => handleAction(rev.id, "REVISION", "REJECT")}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
                >
                  <XCircle className="h-4 w-4 text-rose-400" />
                  반려
                </button>
                <button
                  type="button"
                  disabled={processingId === rev.id}
                  onClick={() => handleAction(rev.id, "REVISION", "APPROVE")}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Check className="h-4 w-4" />
                  승인 반영 (+30 XP)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
