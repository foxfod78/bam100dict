import Link from "next/link";
import { Flame, Eye, Heart, MessageCircle, Clock } from "lucide-react";

export interface RankTermItem {
  id: string;
  word: string;
  categoryName: string;
  score: number;
}

interface HotRankingsProps {
  calculatedAtLabel: string;
  viewTop10: RankTermItem[];
  likeTop10: RankTermItem[];
  commentTop10: RankTermItem[];
}

function RankColumn({
  title,
  icon,
  unit,
  items,
}: {
  title: string;
  icon: React.ReactNode;
  unit: string;
  items: RankTermItem[];
}) {
  return (
    <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5">
      <div className="mb-4 flex items-center gap-2 border-b border-zinc-800 pb-3">
        {icon}
        <h3 className="text-sm font-bold text-white">{title}</h3>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">집계된 데이터가 없습니다.</p>
      ) : (
        <ol className="space-y-2">
          {items.map((item, idx) => (
            <li key={item.id}>
              <Link
                href={`/terms/${item.id}`}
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
                  <span className="truncate font-medium text-zinc-100">{item.word}</span>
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
  viewTop10,
  likeTop10,
  commentTop10,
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
        <RankColumn
          title="조회수 Top 10"
          icon={<Eye className="h-4 w-4 text-sky-400" />}
          unit="조회"
          items={viewTop10}
        />
        <RankColumn
          title="좋아요 Top 10"
          icon={<Heart className="h-4 w-4 text-rose-400" />}
          unit="좋아요"
          items={likeTop10}
        />
        <RankColumn
          title="댓글 Top 10"
          icon={<MessageCircle className="h-4 w-4 text-emerald-400" />}
          unit="댓글"
          items={commentTop10}
        />
      </div>
    </section>
  );
}
