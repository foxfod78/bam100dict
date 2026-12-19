"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Flame,
  Eye,
  Heart,
  MessageCircle,
  Clock,
  BookOpen,
  MessageSquare,
  BookOpenCheck,
  ChevronRight,
} from "lucide-react";

export interface RankItem {
  id: string;
  title: string;
  score: number;
}

export interface BoardRankSet {
  viewTop10: RankItem[];
  likeTop10: RankItem[];
  commentTop10: RankItem[];
}

interface HotRankingsProps {
  calculatedAtLabel: string;
  terms: BoardRankSet;
  stories: BoardRankSet;
  guides: BoardRankSet;
}

type MetricTab = "views" | "likes" | "comments";

function TabbedHotCard({
  title,
  moreHref,
  itemHrefPrefix,
  icon,
  accentClass,
  data,
}: {
  title: string;
  moreHref: string;
  itemHrefPrefix: string;
  icon: React.ReactNode;
  accentClass: string;
  data: BoardRankSet;
}) {
  const [activeTab, setActiveTab] = useState<MetricTab>("views");

  const items =
    activeTab === "views"
      ? data.viewTop10
      : activeTab === "likes"
      ? data.likeTop10
      : data.commentTop10;

  const unit = activeTab === "views" ? "조회" : activeTab === "likes" ? "좋아요" : "댓글";

  return (
    <div className="flex flex-col rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-sm font-bold text-white">{title}</h3>
        </div>
        <Link
          href={moreHref}
          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-zinc-400 transition hover:text-rose-300"
        >
          전체보기
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Metric Tabs */}
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-zinc-800 bg-zinc-950/70 p-1 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("views")}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            activeTab === "views"
              ? `${accentClass} text-white`
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Eye className="h-3 w-3" />
          조회수
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("likes")}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            activeTab === "likes"
              ? `${accentClass} text-white`
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Heart className="h-3 w-3" />
          좋아요
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("comments")}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            activeTab === "comments"
              ? `${accentClass} text-white`
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <MessageCircle className="h-3 w-3" />
          댓글
        </button>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-xs text-zinc-500">집계된 데이터가 없습니다.</p>
      ) : (
        <ol className="space-y-1.5">
          {items.map((item, idx) => (
            <li key={item.id}>
              <Link
                href={`${itemHrefPrefix}/${item.id}`}
                className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition hover:bg-zinc-800/70"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                      idx < 3
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="truncate font-medium text-zinc-100">{item.title}</span>
                </div>
                <span className="shrink-0 text-[11px] text-zinc-400">
                  {item.score.toLocaleString()} {unit}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function HotRankingsSection({
  calculatedAtLabel,
  terms,
  stories,
  guides,
}: HotRankingsProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-400" />
          <h2 className="text-lg font-bold text-white">HOT 10</h2>
          <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-medium text-orange-300">
            최근 7일 랭킹
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
          <Clock className="h-3.5 w-3.5" />
          산정 기준: {calculatedAtLabel}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <TabbedHotCard
          title="용어 사전 HOT 10"
          moreHref="/dictionary"
          itemHrefPrefix="/terms"
          icon={<BookOpen className="h-4 w-4 text-rose-400" />}
          accentClass="bg-rose-600"
          data={terms}
        />
        <TabbedHotCard
          title="밤의 이야기 HOT 10"
          moreHref="/stories"
          itemHrefPrefix="/stories"
          icon={<MessageSquare className="h-4 w-4 text-sky-400" />}
          accentClass="bg-sky-600"
          data={stories}
        />
        <TabbedHotCard
          title="지식 가이드 HOT 10"
          moreHref="/guides"
          itemHrefPrefix="/guides"
          icon={<BookOpenCheck className="h-4 w-4 text-purple-400" />}
          accentClass="bg-purple-600"
          data={guides}
        />
      </div>
    </section>
  );
}
