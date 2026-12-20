import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Search, Heart, MessageCircle, Eye, BookPlus } from "lucide-react";
import { Fragment } from "react";
import { HomeMagsrvAd } from "@/components/HomeMagsrvAd";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "용어 사전",
  description: "카테고리별 성인 용어와 은어·신조어를 한눈에 검색해 보세요.",
  openGraph: {
    title: "용어 사전 | 밤의 백과",
    description: "카테고리별 성인 용어와 은어·신조어를 한눈에 검색해 보세요.",
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "용어 사전 | 밤의 백과",
    description: "카테고리별 성인 용어와 은어·신조어를 한눈에 검색해 보세요.",
    images: ["/twitter-card.png"],
  },
};

interface DictionaryProps {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}

const PAGE_SIZE = 60;

export default async function DictionaryPage({ searchParams }: DictionaryProps) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const categorySlug = (params.category ?? "").trim();
  const currentPage = Math.max(1, Number(params.page ?? "1") || 1);

  const termWhere = {
    status: "APPROVED" as const,
    ...(categorySlug ? { category: { slug: categorySlug, targetType: "TERM" as const } } : {}),
    ...(q
      ? {
          OR: [
            { word: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [categories, totalCount, terms] = await Promise.all([
    prisma.category.findMany({
      where: { targetType: "TERM", isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.term.count({ where: termWhere }),
    prisma.term.findMany({
      where: termWhere,
      orderBy: [{ likeCount: "desc" }, { approvedAt: "desc" }],
      include: {
        category: { select: { name: true, slug: true } },
        author: { select: { nickname: true, level: true, titleName: true } },
        _count: { select: { comments: true } },
      },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  if (q.length >= 1) {
    const user = await getCurrentUser();
    await prisma.searchLog.create({
      data: {
        keyword: q,
        termId: terms.length === 1 ? terms[0].id : null,
        userId: user?.id ?? null,
      },
    });
  }

  return (
    <div className="space-y-8">
      {/* 사전 추가 유도 배너 (이미지배너/공지 대신 배치) */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-rose-500/30 bg-gradient-to-r from-rose-950/60 via-zinc-900 to-purple-950/50 p-6 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <span className="inline-block rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
            OPEN DICTIONARY
          </span>
          <h2 className="text-lg font-bold text-white sm:text-xl">
            알고 계신 성인 용어나 은어가 있나요?
          </h2>
          <p className="text-xs text-zinc-300 sm:text-sm">
            나만의 정보를 공유해 주세요! 관리자 승인 후 사전에 등재되며 경험치(+50 XP)와 호칭이 올라갑니다.
          </p>
        </div>

        <Link
          href="/terms/new"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-rose-500"
        >
          <BookPlus className="h-4 w-4" />
          사전 추가하기
        </Link>
      </section>

      <section className="rounded-3xl border border-zinc-800/80 bg-zinc-900/50 p-6">
        <h1 className="text-xl font-bold text-white sm:text-2xl">용어 사전</h1>
        <p className="mt-1 text-sm text-zinc-400">카테고리별로 용어를 찾아보거나 키워드로 검색해 보세요.</p>

        <form action="/dictionary" method="GET" className="mt-4 flex max-w-2xl gap-2">
          {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="궁금한 용어나 키워드를 검색해 보세요"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-500"
          >
            검색
          </button>
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={q ? `/dictionary?q=${encodeURIComponent(q)}` : "/dictionary"}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              !categorySlug
                ? "bg-white text-zinc-950"
                : "border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            전체 보기
          </Link>
          {categories.map((cat) => {
            const active = categorySlug === cat.slug;
            const href = q
              ? `/dictionary?category=${encodeURIComponent(cat.slug)}&q=${encodeURIComponent(q)}`
              : `/dictionary?category=${encodeURIComponent(cat.slug)}`;
            return (
              <Link
                key={cat.id}
                href={href}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-rose-600 text-white"
                    : "border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            {q ? `'${q}' 검색 결과` : "전체 용어"}
            <span className="ml-2 text-sm font-normal text-zinc-500">{totalCount.toLocaleString()}개</span>
          </h2>
          {totalPages > 1 && (
            <span className="text-xs text-zinc-400">
              {currentPage} / {totalPages} 페이지
            </span>
          )}
        </div>

        {terms.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-12 text-center">
            <p className="text-sm text-zinc-400">조건에 맞는 용어가 아직 없습니다.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {terms.map((term, idx) => (
              <Fragment key={term.id}>
                <div className="group flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 transition hover:border-rose-500/40 hover:bg-zinc-900">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                        {term.category.name}
                      </span>
                      <div className="flex items-center gap-3 text-xs text-zinc-500">
                        <span className="flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5 text-rose-400" />
                          {term.likeCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageCircle className="h-3.5 w-3.5" />
                          {term._count.comments}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          {term.viewCount}
                        </span>
                      </div>
                    </div>

                    <Link href={`/terms/${term.id}`} className="block">
                      <h3 className="text-lg font-bold text-white transition group-hover:text-rose-400">
                        {term.word}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-400">
                        {term.summary}
                      </p>
                    </Link>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
                    <Link
                      href={`/users/${encodeURIComponent(term.author.nickname)}`}
                      className="flex items-center gap-1.5 text-zinc-400 transition hover:text-rose-300"
                    >
                      <span className="font-medium text-zinc-200">{term.author.nickname}</span>
                      <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                        Lv.{term.author.level}
                      </span>
                      <span className="text-zinc-500">{term.author.titleName}</span>
                    </Link>
                    <Link
                      href={`/terms/${term.id}`}
                      className="font-medium text-rose-400 hover:text-rose-300"
                    >
                      자세히 →
                    </Link>
                  </div>
                </div>
                {(idx + 1) % 12 === 0 && idx + 1 < terms.length && (
                  <div className="col-span-full py-2">
                    <HomeMagsrvAd />
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-4">
            {currentPage > 1 && (
              <Link
                href={`/dictionary?${new URLSearchParams({
                  ...(q ? { q } : {}),
                  ...(categorySlug ? { category: categorySlug } : {}),
                  page: String(currentPage - 1),
                }).toString()}`}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                ← 이전
              </Link>
            )}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/dictionary?${new URLSearchParams({
                  ...(q ? { q } : {}),
                  ...(categorySlug ? { category: categorySlug } : {}),
                  page: String(p),
                }).toString()}`}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  p === currentPage
                    ? "bg-rose-600 text-white"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                }`}
              >
                {p}
              </Link>
            ))}
            {currentPage < totalPages && (
              <Link
                href={`/dictionary?${new URLSearchParams({
                  ...(q ? { q } : {}),
                  ...(categorySlug ? { category: categorySlug } : {}),
                  page: String(currentPage + 1),
                }).toString()}`}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                다음 →
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
