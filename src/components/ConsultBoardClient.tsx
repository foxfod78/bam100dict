"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MagsrvAdSlot } from "@/components/HomeMagsrvAd";
import {
  CheckCircle2,
  Eye,
  Heart,
  HelpCircle,
  MessageCircle,
  PenLine,
  Pin,
  Search,
} from "lucide-react";
import { CONSULT_CATEGORIES, getConsultCategory } from "@/lib/consult";

export interface ConsultListItem {
  id: string;
  seqNo: number;
  category: string;
  title: string;
  content: string;
  displayNickname: string;
  acceptedAnswerId: string | null;
  isPinned: boolean;
  viewCount: number;
  likeCount: number;
  answerCount: number;
  createdAt: string;
}

export function ConsultBoardClient({
  questions,
  total,
  page,
  pageSize,
  activeCategory,
  activeStatus,
  activeSort,
  initialQuery,
}: {
  questions: ConsultListItem[];
  total: number;
  page: number;
  pageSize: number;
  activeCategory: string;
  activeStatus: string;
  activeSort: string;
  initialQuery: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function buildUrl(next: {
    category?: string;
    status?: string;
    sort?: string;
    q?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const cat = next.category !== undefined ? next.category : activeCategory;
    const st = next.status !== undefined ? next.status : activeStatus;
    const so = next.sort !== undefined ? next.sort : activeSort;
    const qq = next.q !== undefined ? next.q : initialQuery;
    const pg = next.page !== undefined ? next.page : 1;

    if (cat) params.set("category", cat);
    if (st && st !== "all") params.set("status", st);
    if (so && so !== "latest") params.set("sort", so);
    if (qq) params.set("q", qq);
    if (pg > 1) params.set("page", String(pg));

    const qs = params.toString();
    return qs ? `/consult?${qs}` : "/consult";
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(buildUrl({ q: query.trim(), page: 1 }));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-300">
            <HelpCircle className="h-3.5 w-3.5" />
            어른들의 고민 Q&A
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            밤의 상담소
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            물어보기 어려웠던 고민을 질문별 원하는 닉네임으로 올리고, 경험자들의 답변을 채택해 보세요.
          </p>
        </div>
        <Link
          href="/consult/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500"
        >
          <PenLine className="h-4 w-4" />
          질문하기
        </Link>
      </div>

      <MagsrvAdSlot insClass="eas6a97888e2" zoneId="6150632" />

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        <Link
          href={buildUrl({ category: "", page: 1 })}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
            !activeCategory
              ? "border-rose-500 bg-rose-600 text-white"
              : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700"
          }`}
        >
          전체
        </Link>
        {CONSULT_CATEGORIES.map((cat) => (
          <Link
            key={cat.slug}
            href={buildUrl({ category: cat.slug, page: 1 })}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              activeCategory === cat.slug
                ? "border-rose-500 bg-rose-600 text-white"
                : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700"
            }`}
          >
            {cat.shortLabel}
          </Link>
        ))}
      </div>

      {/* Status + Sort + Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { value: "all", label: "전체" },
            { value: "open", label: "답변 대기" },
            { value: "solved", label: "해결 완료" },
          ].map((s) => (
            <Link
              key={s.value}
              href={buildUrl({ status: s.value, page: 1 })}
              className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                activeStatus === s.value
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              {s.label}
            </Link>
          ))}
          <span className="mx-1 text-zinc-700">|</span>
          {[
            { value: "latest", label: "최신순" },
            { value: "answers", label: "답변 많은 순" },
            { value: "views", label: "조회순" },
            { value: "likes", label: "좋아요순" },
          ].map((so) => (
            <Link
              key={so.value}
              href={buildUrl({ sort: so.value, page: 1 })}
              className={`rounded-lg px-2 py-1.5 transition ${
                activeSort === so.value
                  ? "font-semibold text-rose-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {so.label}
            </Link>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="고민 검색..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder-zinc-500 outline-none focus:border-rose-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            검색
          </button>
        </form>
      </div>

      {/* Question List */}
      {questions.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/30 py-16 text-center">
          <HelpCircle className="mx-auto h-8 w-8 text-zinc-600" />
          <p className="mt-3 text-sm text-zinc-400">등록된 고민이 없습니다. 첫 질문을 남겨보세요!</p>
          <Link
            href="/consult/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <PenLine className="h-3.5 w-3.5" />
            질문 작성하기
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((item) => {
            const cat = getConsultCategory(item.category);
            const solved = Boolean(item.acceptedAnswerId);
            return (
              <Link
                key={item.id}
                href={`/consult/${item.id}`}
                className={`block rounded-2xl border p-4 transition sm:p-5 ${
                  item.isPinned
                    ? "border-amber-500/40 bg-amber-500/5 hover:border-amber-500/60"
                    : "border-zinc-800/80 bg-zinc-900/40 hover:border-rose-500/40 hover:bg-zinc-900/70"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {item.isPinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300">
                      <Pin className="h-3 w-3" />
                      고정
                    </span>
                  )}
                  <span className={`rounded-full border px-2 py-0.5 font-semibold ${cat.badgeClass}`}>
                    {cat.shortLabel}
                  </span>
                  {solved ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      해결 완료
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-medium text-zinc-400">
                      답변 대기
                    </span>
                  )}
                  <span className="ml-auto text-zinc-500">No. {item.seqNo}</span>
                </div>

                <h2 className="mt-2.5 text-base font-bold text-white sm:text-[17px]">
                  {item.title}
                </h2>
                <p className="mt-1 line-clamp-1 text-xs text-zinc-400 sm:text-sm">
                  {item.content.replace(/\s+/g, " ").trim()}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-200">{item.displayNickname}</span>
                    <span>·</span>
                    <span>
                      {new Date(item.createdAt).toLocaleDateString("ko-KR", {
                        timeZone: "Asia/Seoul",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 font-semibold text-purple-300">
                      <MessageCircle className="h-3.5 w-3.5" />
                      답변 {item.answerCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" />
                      {item.likeCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {item.viewCount}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
            <Link
              key={pg}
              href={buildUrl({ page: pg })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                pg === page
                  ? "bg-rose-600 text-white"
                  : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              {pg}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
