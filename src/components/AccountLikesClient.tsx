"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Heart } from "lucide-react";

interface LikedTermItem {
  id: string;
  word: string;
  summary: string;
  categoryName: string;
  likeCount: number;
  viewCount: number;
}

interface LikedBoardItem {
  id: string;
  seqNo: number;
  title: string;
  likeCount: number;
  viewCount: number;
  createdAt: string;
}

export function AccountLikesClient({
  likedTerms,
  likedStories,
  likedGuides,
}: {
  likedTerms: LikedTermItem[];
  likedStories: LikedBoardItem[];
  likedGuides: LikedBoardItem[];
}) {
  const [tab, setTab] = useState<"terms" | "stories" | "guides">("terms");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">좋아요</h1>
        <p className="mt-1 text-sm text-zinc-400">
          내가 좋아요를 누른 용어와 게시글을 게시판별로 확인할 수 있습니다.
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
          용어 사전 ({likedTerms.length})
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
          밤의 이야기 ({likedStories.length})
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
          지식 가이드 ({likedGuides.length})
        </button>
      </div>

      {tab === "terms" && (
        <div className="space-y-3">
          {likedTerms.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
              좋아요한 용어가 없습니다.
            </div>
          ) : (
            likedTerms.map((t) => (
              <Link
                key={t.id}
                href={`/terms/${t.id}`}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <span className="inline-block rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                    {t.categoryName}
                  </span>
                  <div className="text-base font-bold text-white">{t.word}</div>
                  <p className="line-clamp-1 text-xs text-zinc-400">{t.summary}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <Heart className="h-3.5 w-3.5 fill-rose-400" />
                    {t.likeCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {t.viewCount}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === "stories" && (
        <div className="space-y-3">
          {likedStories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
              좋아요한 밤의 이야기 게시글이 없습니다.
            </div>
          ) : (
            likedStories.map((s) => (
              <Link
                key={s.id}
                href={`/stories/${s.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40"
              >
                <div>
                  <div className="text-xs text-zinc-500">
                    No.{s.seqNo} · {s.createdAt.slice(0, 10)}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-white">{s.title}</div>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <Heart className="h-3.5 w-3.5 fill-rose-400" />
                    {s.likeCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {s.viewCount}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === "guides" && (
        <div className="space-y-3">
          {likedGuides.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
              좋아요한 지식 가이드가 없습니다.
            </div>
          ) : (
            likedGuides.map((g) => (
              <Link
                key={g.id}
                href={`/guides/${g.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-rose-500/40"
              >
                <div>
                  <div className="text-xs text-zinc-500">
                    No.{g.seqNo} · {g.createdAt.slice(0, 10)}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-white">{g.title}</div>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <Heart className="h-3.5 w-3.5 fill-rose-400" />
                    {g.likeCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {g.viewCount}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
