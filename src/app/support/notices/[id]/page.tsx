import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ArrowLeft, Pin } from "lucide-react";
import { isHtmlContent, sanitizeGuideHtml } from "@/lib/html";

export const dynamic = "force-dynamic";

export default async function SupportNoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const notice = await prisma.notice.findUnique({
    where: { id },
    include: { author: { select: { nickname: true } } },
  });

  if (!notice || !notice.isVisible) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <Link
        href="/support/notices"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        공지사항 목록으로
      </Link>

      <article className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          {notice.isPinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
              <Pin className="h-3 w-3" />
              홈 Pick 공지
            </span>
          )}
          <span className="text-xs text-zinc-400">
            {notice.author.nickname} · {notice.createdAt.toISOString().slice(0, 10)}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-white">{notice.title}</h1>
        {isHtmlContent(notice.content) ? (
          <div
            className="guide-rich-content mt-6 border-t border-zinc-800 pt-6"
            dangerouslySetInnerHTML={{ __html: sanitizeGuideHtml(notice.content) }}
          />
        ) : (
          <div className="mt-6 whitespace-pre-line border-t border-zinc-800 pt-6 text-sm leading-7 text-zinc-300">
            {notice.content}
          </div>
        )}
      </article>
    </div>
  );
}
