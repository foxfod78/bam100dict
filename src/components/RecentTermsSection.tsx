"use client";

import { useState } from "react";
import Link from "next/link";
import { BookPlus, ChevronDown, ChevronUp, Heart, Eye, Sparkles } from "lucide-react";

export interface RecentTermCard {
  id: string;
  word: string;
  summary: string;
  categoryName: string;
  authorNickname: string;
  authorLevel: number;
  likeCount: number;
  viewCount: number;
}

export function RecentTermsSection({ terms }: { terms: RecentTermCard[] }) {
  const [expanded, setExpanded] = useState(false);
  const visibleTerms = expanded ? terms : terms.slice(0, 3);
  const hasMore = terms.length > 3;

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-rose-400" />
            <h2 className="text-lg font-bold text-white">새로 등록된 용어</h2>
            <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
              최근 7일 · {terms.length}개
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">최근 일주일 이내에 검수·승인되어 새롭게 사전에 올라온 용어입니다.</p>
        </div>

        <div className="flex flex-col items-start sm:items-end">
          <Link
            href="/terms/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-500"
          >
            <BookPlus className="h-4 w-4" />
            사전 추가
          </Link>
          <span className="mt-1.5 text-[11px] text-zinc-400">
            나만의 정보를 공유해 주세요! 누구나 사전에 용어를 등록할 수 있습니다.
          </span>
        </div>
      </div>

      {terms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
          최근 7일 이내에 등록된 용어가 아직 없습니다. 첫 번째 용어를 등록해 보세요!
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {visibleTerms.map((term) => (
              <div
                key={term.id}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 transition hover:border-rose-500/40 hover:bg-zinc-900"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                      {term.categoryName}
                    </span>
                    <div className="flex items-center gap-2.5 text-zinc-500">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3 text-rose-400" />
                        {term.likeCount}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {term.viewCount}
                      </span>
                    </div>
                  </div>
                  <Link href={`/terms/${term.id}`} className="block">
                    <h3 className="text-base font-bold text-white transition group-hover:text-rose-400">
                      {term.word}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {term.summary}
                    </p>
                  </Link>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
                  <Link
                    href={`/users/${encodeURIComponent(term.authorNickname)}`}
                    className="text-zinc-400 hover:text-rose-300"
                  >
                    {term.authorNickname} <span className="text-purple-300">Lv.{term.authorLevel}</span>
                  </Link>
                  <Link href={`/terms/${term.id}`} className="font-medium text-rose-400">
                    보기 →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                {expanded ? (
                  <>
                    접기 <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    더보기 (+{terms.length - 3}개) <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
