import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ArrowLeft, Heart, Eye, MessageCircle, Quote } from "lucide-react";

interface TermDetailProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: TermDetailProps): Promise<Metadata> {
  const { id } = await params;
  const term = await prisma.term.findUnique({
    where: { id },
    select: { word: true, summary: true, status: true },
  });

  if (!term || term.status !== "APPROVED") {
    return { title: "용어를 찾을 수 없습니다" };
  }

  const title = `${term.word} 뜻 · 의미`;
  return {
    title,
    description: term.summary,
    openGraph: {
      title: `${title} | 밤의 백과`,
      description: term.summary,
      images: ["/og-image.png"],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | 밤의 백과`,
      description: term.summary,
      images: ["/twitter-card.png"],
    },
  };
}

export default async function TermDetailPage({ params }: TermDetailProps) {
  const { id } = await params;

  const term = await prisma.term.findUnique({
    where: { id },
    include: {
      category: { select: { name: true, slug: true } },
      author: { select: { nickname: true, level: true, titleName: true } },
      comments: {
        where: { isBlinded: false },
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { nickname: true, level: true, titleName: true } },
        },
      },
    },
  });

  if (!term || term.status !== "APPROVED") {
    notFound();
  }

  await Promise.all([
    prisma.term.update({
      where: { id: term.id },
      data: { viewCount: { increment: 1 } },
    }),
    prisma.viewEvent.create({
      data: { termId: term.id },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/dictionary"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        사전 목록으로
      </Link>

      <article className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
            {term.category.name}
          </span>
          <div className="flex items-center gap-4 text-xs text-zinc-400">
            <span className="flex items-center gap-1">
              <Heart className="h-4 w-4 text-rose-400" />
              좋아요 {term.likeCount}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              조회 {term.viewCount + 1}
            </span>
          </div>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">{term.word}</h1>
        <p className="mt-2 text-base font-medium text-rose-200/90">{term.summary}</p>

        <div className="mt-6 space-y-4 border-t border-zinc-800 pt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">상세 설명</h2>
          <p className="whitespace-pre-line text-sm leading-7 text-zinc-200 sm:text-base">
            {term.description}
          </p>
        </div>

        {term.example && (
          <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
              <Quote className="h-3.5 w-3.5 text-rose-400" />
              사용 예시
            </div>
            <p className="text-sm italic text-zinc-300">&ldquo;{term.example}&rdquo;</p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-5 text-sm">
          <div className="flex items-center gap-2 text-zinc-400">
            <span>등록자:</span>
            <Link
              href={`/users/${encodeURIComponent(term.author.nickname)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 transition hover:border-rose-500/40"
            >
              <span className="font-semibold text-white">{term.author.nickname}</span>
              <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-purple-300">
                Lv.{term.author.level}
              </span>
              <span className="text-xs text-zinc-400">{term.author.titleName}</span>
            </Link>
          </div>
          <span className="text-xs text-zinc-500">닉네임을 클릭하면 등록한 단어 목록을 볼 수 있습니다.</span>
        </div>
      </article>

      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-6">
        <div className="mb-4 flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-rose-400" />
          <h2 className="text-base font-bold text-white">댓글 ({term.comments.length})</h2>
        </div>

        {term.comments.length === 0 ? (
          <p className="text-sm text-zinc-500">
            아직 댓글이 없습니다. (댓글 작성 및 좋아요 기능은 Phase 2에서 연결됩니다.)
          </p>
        ) : (
          <ul className="space-y-3">
            {term.comments.map((comment) => (
              <li key={comment.id} className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <Link
                    href={`/users/${encodeURIComponent(comment.user.nickname)}`}
                    className="font-semibold text-zinc-200 hover:text-rose-300"
                  >
                    {comment.user.nickname} (Lv.{comment.user.level} · {comment.user.titleName})
                  </Link>
                  <span className="text-zinc-500">좋아요 {comment.likeCount}</span>
                </div>
                <p className="text-sm text-zinc-300">{comment.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
