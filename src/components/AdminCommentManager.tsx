"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Eye, EyeOff, Trash2 } from "lucide-react";

export interface AdminCommentItem {
  id: string;
  content: string;
  likeCount: number;
  isBlinded: boolean;
  createdAt: string;
  term: { id: string; word: string };
  user: { nickname: string; level: number };
}

export function AdminCommentManager({ initialComments }: { initialComments: AdminCommentItem[] }) {
  const router = useRouter();
  const [comments, setComments] = useState<AdminCommentItem[]>(initialComments);
  const [q, setQ] = useState("");
  const [blindFilter, setBlindFilter] = useState<"ALL" | "VISIBLE" | "BLINDED">("ALL");

  const filtered = comments.filter((c) => {
    if (blindFilter === "VISIBLE" && c.isBlinded) return false;
    if (blindFilter === "BLINDED" && !c.isBlinded) return false;
    if (q.trim()) {
      const kw = q.trim().toLowerCase();
      if (
        !c.content.toLowerCase().includes(kw) &&
        !c.term.word.toLowerCase().includes(kw) &&
        !c.user.nickname.toLowerCase().includes(kw)
      ) {
        return false;
      }
    }
    return true;
  });

  async function reloadComments() {
    const res = await fetch("/api/admin/comments");
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments);
      router.refresh();
    }
  }

  async function handleToggleBlind(item: AdminCommentItem) {
    await fetch(`/api/admin/comments/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBlinded: !item.isBlinded }),
    });
    await reloadComments();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 댓글을 영구 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/comments/${id}`, { method: "DELETE" });
    await reloadComments();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">댓글관리</h1>
        <p className="mt-1 text-sm text-zinc-400">
          단어별 댓글을 검색하고 부적절한 댓글을 블라인드(숨김) 처리하거나 삭제합니다.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="단어명, 작성자 닉네임, 댓글 내용 검색..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-rose-500"
          />
        </div>
        <select
          value={blindFilter}
          onChange={(e) => setBlindFilter(e.target.value as "ALL" | "VISIBLE" | "BLINDED")}
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200"
        >
          <option value="ALL">전체 상태</option>
          <option value="VISIBLE">정상 노출</option>
          <option value="BLINDED">블라인드(숨김)</option>
        </select>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
            조회된 댓글이 없습니다.
          </div>
        ) : (
          filtered.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/terms/${c.term.id}`} className="font-bold text-rose-300 hover:underline">
                    [{c.term.word}]
                  </Link>
                  <span className="font-medium text-zinc-200">
                    {c.user.nickname} (Lv.{c.user.level})
                  </span>
                  <span className="text-zinc-500">좋아요 {c.likeCount}</span>
                  <span className="text-zinc-500">{c.createdAt.slice(0, 10)}</span>
                  {c.isBlinded && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      블라인드됨
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-300">{c.content}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleBlind(c)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
                >
                  {c.isBlinded ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {c.isBlinded ? "노출 복구" : "블라인드"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  삭제
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
