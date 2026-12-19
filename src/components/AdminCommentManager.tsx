"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Eye, EyeOff, Trash2, Edit3 } from "lucide-react";
import { ANONYMOUS_NICKNAME } from "@/lib/story";

export interface AdminCommentItem {
  id: string;
  content: string;
  likeCount: number;
  isBlinded: boolean;
  createdAt: string;
  term: { id: string; word: string };
  user: { nickname: string; level: number };
}

export interface AdminBoardCommentItem {
  id: string;
  content: string;
  likeCount: number;
  isVisible: boolean;
  parentId: string | null;
  createdAt: string;
  post: { id: string; seqNo: number; title: string };
  author: { nickname: string; level: number; titleName: string } | null;
}

export function AdminCommentManager({
  initialTab = "terms",
  initialComments,
  initialStoryComments,
  initialGuideComments,
}: {
  initialTab?: "terms" | "stories" | "guides";
  initialComments: AdminCommentItem[];
  initialStoryComments: AdminBoardCommentItem[];
  initialGuideComments: AdminBoardCommentItem[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"terms" | "stories" | "guides">(initialTab);
  const [comments, setComments] = useState<AdminCommentItem[]>(initialComments);
  const [storyComments, setStoryComments] = useState<AdminBoardCommentItem[]>(initialStoryComments);
  const [guideComments, setGuideComments] = useState<AdminBoardCommentItem[]>(initialGuideComments);
  const [q, setQ] = useState("");
  const [blindFilter, setBlindFilter] = useState<"ALL" | "VISIBLE" | "BLINDED">("ALL");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const filteredTermComments = comments.filter((c) => {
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

  function filterBoardComments(list: AdminBoardCommentItem[]) {
    return list.filter((c) => {
      if (blindFilter === "VISIBLE" && !c.isVisible) return false;
      if (blindFilter === "BLINDED" && c.isVisible) return false;
      if (q.trim()) {
        const kw = q.trim().toLowerCase();
        const authorName = c.author?.nickname || ANONYMOUS_NICKNAME;
        if (
          !c.content.toLowerCase().includes(kw) &&
          !c.post.title.toLowerCase().includes(kw) &&
          !authorName.toLowerCase().includes(kw)
        ) {
          return false;
        }
      }
      return true;
    });
  }

  const filteredStoryComments = filterBoardComments(storyComments);
  const filteredGuideComments = filterBoardComments(guideComments);

  async function reloadComments() {
    const res = await fetch("/api/admin/comments");
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments);
      router.refresh();
    }
  }

  async function reloadBoardComments(kind: "stories" | "guides") {
    const endpoint =
      kind === "stories" ? "/api/admin/story-comments" : "/api/admin/guide-comments";
    const res = await fetch(endpoint);
    if (res.ok) {
      const data = await res.json();
      if (kind === "stories") setStoryComments(data.comments);
      else setGuideComments(data.comments);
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

  async function handleToggleBoardCommentVisible(
    kind: "stories" | "guides",
    item: AdminBoardCommentItem
  ) {
    const base = kind === "stories" ? "/api/admin/story-comments" : "/api/admin/guide-comments";
    await fetch(`${base}/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !item.isVisible }),
    });
    await reloadBoardComments(kind);
  }

  async function handleSaveBoardCommentEdit(kind: "stories" | "guides", id: string) {
    const base = kind === "stories" ? "/api/admin/story-comments" : "/api/admin/guide-comments";
    const res = await fetch(`${base}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editingContent }),
    });
    if (res.ok) {
      setEditingId(null);
      setEditingContent("");
      await reloadBoardComments(kind);
    }
  }

  async function handleDeleteBoardComment(kind: "stories" | "guides", id: string) {
    if (!confirm("이 댓글을 영구 삭제하시겠습니까?")) return;
    const base = kind === "stories" ? "/api/admin/story-comments" : "/api/admin/guide-comments";
    await fetch(`${base}/${id}`, { method: "DELETE" });
    await reloadBoardComments(kind);
  }

  function renderBoardComments(kind: "stories" | "guides", list: AdminBoardCommentItem[]) {
    const routePrefix = kind === "stories" ? "/stories" : "/guides";
    const emptyText =
      kind === "stories"
        ? "조회된 밤의 이야기 댓글이 없습니다."
        : "조회된 지식 가이드 댓글이 없습니다.";

    if (list.length === 0) {
      return (
        <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
          {emptyText}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {list.map((c) => (
          <div
            key={c.id}
            className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center ${
              c.isVisible
                ? "border-zinc-800 bg-zinc-900/40"
                : "border-rose-500/30 bg-rose-950/15 opacity-75"
            }`}
          >
            <div className="flex-1 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`${routePrefix}/${c.post.id}`}
                  className="font-bold text-rose-300 hover:underline"
                >
                  [No.{c.post.seqNo} {c.post.title}]
                </Link>
                {c.parentId && (
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                    답글
                  </span>
                )}
                <span className="font-medium text-zinc-200">
                  {c.author
                    ? `${c.author.nickname} (Lv.${c.author.level} ${c.author.titleName})`
                    : ANONYMOUS_NICKNAME}
                </span>
                <span className="text-zinc-500">좋아요 {c.likeCount}</span>
                <span className="text-zinc-500">{c.createdAt.slice(0, 10)}</span>
                {!c.isVisible && (
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                    비노출
                  </span>
                )}
              </div>

              {editingId === c.id ? (
                <div className="space-y-2 pt-1">
                  <textarea
                    value={editingContent}
                    onChange={(e) => setEditingContent(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2 text-xs text-white outline-none focus:border-rose-500"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveBoardCommentEdit(kind, c.id)}
                      className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white"
                    >
                      저장
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-300"
                    >
                      취소
                    </button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm text-zinc-300">{c.content}</p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleToggleBoardCommentVisible(kind, c)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
              >
                {c.isVisible ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    비노출
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    노출
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingId(c.id);
                  setEditingContent(c.content);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
                수정
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBoardComment(kind, c.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                삭제
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">댓글관리</h1>
        <p className="mt-1 text-sm text-zinc-400">
          용어 사전 · 밤의 이야기 · 지식 가이드 댓글을 구분해 검색하고 노출 설정, 수정, 삭제를 관리합니다.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setTab("terms")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === "terms"
              ? "bg-rose-600 text-white"
              : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          용어 사전 댓글 ({comments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("stories")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === "stories"
              ? "bg-rose-600 text-white"
              : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          밤의 이야기 댓글 ({storyComments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("guides")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === "guides"
              ? "bg-rose-600 text-white"
              : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          지식 가이드 댓글 ({guideComments.length})
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={
              tab === "terms"
                ? "단어명, 작성자 닉네임, 댓글 내용 검색..."
                : "게시글 제목, 작성자, 댓글 내용 검색..."
            }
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
          <option value="BLINDED">비노출(숨김)</option>
        </select>
      </div>

      {tab === "terms" ? (
        <div className="space-y-3">
          {filteredTermComments.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
              조회된 댓글이 없습니다.
            </div>
          ) : (
            filteredTermComments.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/terms/${c.term.id}`}
                      className="font-bold text-rose-300 hover:underline"
                    >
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
                    {c.isBlinded ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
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
      ) : tab === "stories" ? (
        renderBoardComments("stories", filteredStoryComments)
      ) : (
        renderBoardComments("guides", filteredGuideComments)
      )}
    </div>
  );
}
