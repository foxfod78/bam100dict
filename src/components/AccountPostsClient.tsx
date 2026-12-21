"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Heart, MessageSquare } from "lucide-react";

interface PostItem {
  id: string;
  seqNo: number;
  title: string;
  likeCount: number;
  viewCount: number;
  commentCount: number;
  createdAt: string;
}

interface BoardCommentItem {
  id: string;
  content: string;
  likeCount: number;
  createdAt: string;
  postId: string;
  postTitle: string;
  postSeqNo: number;
}

interface TermCommentItem {
  id: string;
  content: string;
  likeCount: number;
  createdAt: string;
  termId: string;
  termWord: string;
}

export function AccountPostsClient({
  storyPosts,
  storyComments,
  guidePosts,
  guideComments,
  termComments,
}: {
  storyPosts: PostItem[];
  storyComments: BoardCommentItem[];
  guidePosts: PostItem[];
  guideComments: BoardCommentItem[];
  termComments: TermCommentItem[];
}) {
  const [tab, setTab] = useState<"stories" | "guides" | "terms">("stories");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">내가 등록한 게시글 / 댓글</h1>
        <p className="mt-1 text-sm text-zinc-400">
          게시판별 탭을 선택해 내가 작성한 게시글과 댓글을 확인할 수 있습니다.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setTab("stories")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === "stories"
              ? "bg-rose-600 text-white"
              : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          밤의 이야기 ({storyPosts.length + storyComments.length})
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
          지식 가이드 ({guidePosts.length + guideComments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("terms")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === "terms"
              ? "bg-rose-600 text-white"
              : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          용어 사전 댓글 ({termComments.length})
        </button>
      </div>

      {tab === "stories" && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-200">작성한 게시글 ({storyPosts.length})</h2>
            {storyPosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                밤의 이야기에 작성한 게시글이 없습니다.
              </div>
            ) : (
              storyPosts.map((p) => (
                <Link
                  key={p.id}
                  href={`/stories/${p.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40"
                >
                  <div>
                    <div className="text-xs text-zinc-500">
                      No.{p.seqNo} · {p.createdAt.slice(0, 10)}
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white">{p.title}</div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5 text-rose-400" />
                      {p.likeCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {p.commentCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {p.viewCount}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-200">작성한 댓글 ({storyComments.length})</h2>
            {storyComments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                밤의 이야기에 작성한 댓글이 없습니다.
              </div>
            ) : (
              storyComments.map((c) => (
                <Link
                  key={c.id}
                  href={`/stories/${c.postId}`}
                  className="block space-y-1 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-semibold text-rose-300">
                      [No.{c.postSeqNo} {c.postTitle}]
                    </span>
                    <span>{c.createdAt.slice(0, 10)}</span>
                  </div>
                  <p className="line-clamp-2 text-sm text-zinc-200">{c.content}</p>
                </Link>
              ))
            )}
          </section>
        </div>
      )}

      {tab === "guides" && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-200">작성한 가이드 ({guidePosts.length})</h2>
            {guidePosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                작성한 지식 가이드가 없습니다.
              </div>
            ) : (
              guidePosts.map((p) => (
                <Link
                  key={p.id}
                  href={`/guides/${p.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40"
                >
                  <div>
                    <div className="text-xs text-zinc-500">
                      No.{p.seqNo} · {p.createdAt.slice(0, 10)}
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white">{p.title}</div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5 text-rose-400" />
                      {p.likeCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {p.commentCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {p.viewCount}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-200">작성한 댓글 ({guideComments.length})</h2>
            {guideComments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                지식 가이드에 작성한 댓글이 없습니다.
              </div>
            ) : (
              guideComments.map((c) => (
                <Link
                  key={c.id}
                  href={`/guides/${c.postId}`}
                  className="block space-y-1 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-semibold text-rose-300">
                      [No.{c.postSeqNo} {c.postTitle}]
                    </span>
                    <span>{c.createdAt.slice(0, 10)}</span>
                  </div>
                  <p className="line-clamp-2 text-sm text-zinc-200">{c.content}</p>
                </Link>
              ))
            )}
          </section>
        </div>
      )}

      {tab === "terms" && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-zinc-200">용어 사전 댓글 ({termComments.length})</h2>
          {termComments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
              용어 사전에 작성한 댓글이 없습니다.
            </div>
          ) : (
            termComments.map((c) => (
              <Link
                key={c.id}
                href={`/terms/${c.termId}`}
                className="block space-y-1 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40"
              >
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold text-rose-300">[{c.termWord}]</span>
                  <span>{c.createdAt.slice(0, 10)}</span>
                </div>
                <p className="line-clamp-2 text-sm text-zinc-200">{c.content}</p>
              </Link>
            ))
          )}
        </section>
      )}
    </div>
  );
}
