"use client";

import { useState } from "react";
import { MagsrvAdSlot } from "@/components/HomeMagsrvAd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  Heart,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  PenSquare,
  Pin,
  Search,
} from "lucide-react";

import type { GuideCategoryRow } from "@/lib/guide-categories";

export interface GuideListItem {
  id: string;
  seqNo: number;
  title: string;
  imageUrl: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  isPinned: boolean;
  likeCount: number;
  viewCount: number;
  commentCount: number;
  createdAt: string;
  author: {
    id: string;
    nickname: string;
    level: number;
    titleName: string;
  };
}

export function GuideBoardClient({
  initialPosts,
  categories,
  totalAllCount,
  initialCategorySlug,
  initialTotal,
  initialPage,
  initialQuery,
  pageSize,
  canWrite,
  userLevel,
  isLoggedIn,
}: {
  initialPosts: GuideListItem[];
  categories: GuideCategoryRow[];
  totalAllCount: number;
  initialCategorySlug: string;
  initialTotal: number;
  initialPage: number;
  initialQuery: string;
  pageSize: number;
  canWrite: boolean;
  userLevel: number | null;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const totalPages = Math.max(1, Math.ceil(initialTotal / pageSize));

  function buildGuidesUrl(opts: { cat?: string; q?: string; page?: number }) {
    const params = new URLSearchParams();
    const cat = opts.cat ?? initialCategorySlug;
    const q = (opts.q ?? initialQuery).trim();
    const p = opts.page ?? 1;
    if (cat && cat !== "all") params.set("cat", cat);
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/guides?${qs}` : "/guides";
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(buildGuidesUrl({ q: query, page: 1 }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-purple-950/25 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-300">
            <BookOpenCheck className="h-3 w-3" />
            Lv.10 이상 작성 · 회원 댓글 소통
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">밤의 칼럼</h1>
          <p className="mt-1 text-sm text-zinc-400">
            레벨 10 이상 회원이 경험과 성인 지식을 깊이 있게 공유하는 가이드 게시판입니다. (댓글은 로그인 회원만 가능)
          </p>
        </div>

        {canWrite ? (
          <Link
            href="/guides/new"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500"
          >
            <PenSquare className="h-4 w-4" />
            가이드 작성
          </Link>
        ) : (
          <div className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-3.5 py-2.5 text-xs text-zinc-300">
            <Lock className="h-3.5 w-3.5 text-amber-400" />
            {isLoggedIn
              ? `현재 Lv.${userLevel ?? 1} (Lv.10 이상 작성 가능)`
              : "로그인 및 Lv.10 이상 작성 가능"}
          </div>
        )}
      </div>

      <MagsrvAdSlot insClass="eas6a97888e2" zoneId="6150632" />

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="제목 또는 내용 검색..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition focus:border-rose-500"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
        >
          검색
        </button>
      </form>

      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link
            href={buildGuidesUrl({ cat: "all", q: query, page: 1 })}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              initialCategorySlug === "all"
                ? "border-rose-500 bg-rose-600 text-white"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-600 hover:text-white"
            }`}
          >
            전체 <span className="ml-1 opacity-75">{totalAllCount}</span>
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={buildGuidesUrl({ cat: cat.slug, q: query, page: 1 })}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                initialCategorySlug === cat.slug
                  ? "border-rose-500 bg-rose-600 text-white"
                  : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {cat.name}{" "}
              {cat.postCount !== undefined && (
                <span className="ml-1 opacity-75">{cat.postCount}</span>
              )}
            </Link>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-900/40">
        <div className="hidden grid-cols-12 border-b border-zinc-800/80 bg-zinc-950/60 px-5 py-3 text-xs font-semibold text-zinc-400 md:grid">
          <div className="col-span-1 text-center">번호</div>
          <div className="col-span-6">제목</div>
          <div className="col-span-3">작성자</div>
          <div className="col-span-1 text-center">좋아요</div>
          <div className="col-span-1 text-right">등록일</div>
        </div>

        {initialPosts.length === 0 ? (
          <div className="p-12 text-center text-sm text-zinc-500">
            아직 등록된 밤의 칼럼이 없습니다.
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/60">
            {initialPosts.map((post) => {
              const dateText = new Date(post.createdAt).toLocaleDateString("ko-KR", {
                month: "2-digit",
                day: "2-digit",
              });

              return (
                <Link
                  key={post.id}
                  href={`/guides/${post.id}`}
                  className={`block transition hover:bg-zinc-800/40 ${
                    post.isPinned ? "bg-amber-500/[0.07] hover:bg-amber-500/[0.12]" : ""
                  }`}
                >
                  <div className="hidden grid-cols-12 items-center px-5 py-3.5 text-sm md:grid">
                    <div className="col-span-1 text-center text-xs font-medium text-zinc-500">
                      {post.isPinned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                          <Pin className="h-3 w-3" />
                          고정
                        </span>
                      ) : (
                        post.seqNo
                      )}
                    </div>
                    <div className="col-span-6 flex items-center gap-2 pr-3">
                      {post.categoryName && (
                        <span className="shrink-0 rounded-md border border-purple-500/25 bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                          {post.categoryName}
                        </span>
                      )}
                      <span
                        className={`truncate font-medium ${
                          post.isPinned ? "text-amber-100" : "text-zinc-100"
                        }`}
                      >
                        {post.title}
                      </span>
                      {post.imageUrl && <ImageIcon className="h-3.5 w-3.5 shrink-0 text-sky-400" />}
                      {post.commentCount > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-rose-400">
                          [{post.commentCount}]
                        </span>
                      )}
                    </div>
                    <div className="col-span-3 flex items-center gap-1.5 truncate text-xs">
                      <span className="font-medium text-zinc-200">{post.author.nickname}</span>
                      <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                        Lv.{post.author.level}
                      </span>
                      <span className="truncate text-[11px] text-zinc-400">
                        {post.author.titleName}
                      </span>
                    </div>
                    <div className="col-span-1 flex items-center justify-center gap-1 text-xs text-rose-300">
                      <Heart className="h-3.5 w-3.5" />
                      {post.likeCount}
                    </div>
                    <div className="col-span-1 text-right text-xs text-zinc-500">{dateText}</div>
                  </div>

                  <div className="space-y-1.5 px-4 py-3.5 md:hidden">
                    <div className="flex items-center gap-2">
                      {post.isPinned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          <Pin className="h-2.5 w-2.5" />
                          고정
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-zinc-500">#{post.seqNo}</span>
                      )}
                      {post.categoryName && (
                        <span className="shrink-0 rounded-md border border-purple-500/25 bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                          {post.categoryName}
                        </span>
                      )}
                      <span
                        className={`flex-1 truncate text-sm font-semibold ${
                          post.isPinned ? "text-amber-100" : "text-zinc-100"
                        }`}
                      >
                        {post.title}
                      </span>
                      {post.imageUrl && <ImageIcon className="h-3.5 w-3.5 shrink-0 text-sky-400" />}
                    </div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="text-zinc-200">{post.author.nickname}</span>
                        <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                          Lv.{post.author.level}
                        </span>
                        <span className="text-[11px] text-zinc-500">{post.author.titleName}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-rose-300">
                          <Heart className="h-3 w-3" />
                          {post.likeCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-zinc-400">
                          <MessageSquare className="h-3 w-3" />
                          {post.commentCount}
                        </span>
                        <span className="text-zinc-500">{dateText}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const href = buildGuidesUrl({ page: p });
            return (
              <Link
                key={p}
                href={href}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  p === initialPage
                    ? "bg-rose-600 text-white"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                }`}
              >
                {p}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
