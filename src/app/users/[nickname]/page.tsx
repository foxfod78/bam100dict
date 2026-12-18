import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTitleByXp } from "@/lib/gamification";
import { ArrowLeft, Award, BookOpen, Heart } from "lucide-react";

interface UserProfileProps {
  params: Promise<{ nickname: string }>;
}

export async function generateMetadata({ params }: UserProfileProps): Promise<Metadata> {
  const { nickname: rawNickname } = await params;
  const nickname = decodeURIComponent(rawNickname);
  const user = await prisma.user.findUnique({
    where: { nickname },
    select: { nickname: true, level: true, titleName: true, approvedTermCount: true },
  });

  if (!user) {
    return { title: "회원을 찾을 수 없습니다" };
  }

  const title = `${user.nickname} (Lv.${user.level} · ${user.titleName})님의 등록 단어`;
  const description = `${user.nickname}님이 밤의 백과에 등록한 승인 단어 ${user.approvedTermCount}개를 확인해 보세요.`;
  return {
    title,
    description,
    openGraph: {
      title: `${title} | 밤의 백과`,
      description,
      images: ["/og-image.png"],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | 밤의 백과`,
      description,
      images: ["/twitter-card.png"],
    },
  };
}

export default async function UserProfilePage({ params }: UserProfileProps) {
  const { nickname: rawNickname } = await params;
  const nickname = decodeURIComponent(rawNickname);

  const user = await prisma.user.findUnique({
    where: { nickname },
    select: {
      id: true,
      nickname: true,
      xp: true,
      level: true,
      titleName: true,
      approvedTermCount: true,
      createdAt: true,
      authoredTerms: {
        where: { status: "APPROVED" },
        orderBy: { approvedAt: "desc" },
        include: {
          category: { select: { name: true } },
        },
      },
    },
  });

  if (!user) {
    notFound();
  }

  const tier = getTitleByXp(user.xp);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        사전으로 돌아가기
      </Link>

      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-white">{user.nickname}</h1>
              <span className="rounded-lg bg-purple-500/20 px-2.5 py-1 text-xs font-bold text-purple-300">
                Lv.{user.level}
              </span>
              <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${tier.colorClass}`}>
                {user.titleName}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              누적 경험치 {user.xp.toLocaleString()} XP · 승인된 등록 단어 {user.authoredTerms.length}개
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 text-sm">
            <Award className="h-5 w-5 text-amber-400" />
            <div>
              <div className="text-xs text-zinc-400">현재 호칭</div>
              <div className="font-semibold text-white">{user.titleName}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <BookOpen className="h-5 w-5 text-rose-400" />
          {user.nickname}님이 등록한 단어 ({user.authoredTerms.length})
        </h2>

        {user.authoredTerms.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
            아직 등록 승인된 단어가 없습니다.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {user.authoredTerms.map((term) => (
              <Link
                key={term.id}
                href={`/terms/${term.id}`}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-rose-500/40 hover:bg-zinc-900"
              >
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="rounded bg-zinc-800 px-2 py-0.5 text-zinc-300">
                    {term.category.name}
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5 text-rose-400" />
                    {term.likeCount}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-white">{term.word}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{term.summary}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
