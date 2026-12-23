import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Pin, ChevronRight } from "lucide-react";
import { stripHtmlToText } from "@/lib/html";

export const dynamic = "force-dynamic";

export default async function SupportNoticesPage() {
  const notices = await prisma.notice.findMany({
    where: { isVisible: true },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: { author: { select: { nickname: true } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">공지사항</h1>
        <p className="mt-1 text-sm text-zinc-400">밤의 백과 서비스 소식 및 운영 안내를 확인하실 수 있습니다.</p>
      </div>

      {notices.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
          등록된 공지사항이 없습니다.
        </div>
      ) : (
        <div className="divide-y divide-zinc-800/80 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/40">
          {notices.map((n) => (
            <Link
              key={n.id}
              href={`/support/notices/${n.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-zinc-900/80"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  {n.isPinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      <Pin className="h-3 w-3" />
                      홈 Pick
                    </span>
                  )}
                  <h2 className="truncate text-sm font-bold text-white">{n.title}</h2>
                </div>
                <p className="line-clamp-1 text-xs text-zinc-400">{stripHtmlToText(n.content)}</p>
                <div className="text-[11px] text-zinc-500">
                  {n.author.nickname} · {n.createdAt.toISOString().slice(0, 10)}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
