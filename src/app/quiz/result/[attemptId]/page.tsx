import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { QuizScorecard } from "@/components/QuizScorecard";

export const dynamic = "force-dynamic";

interface GradeTier {
  minScore: number;
  title: string;
  subtitle: string;
}

function resolveGradeTier(gradeTitles: unknown, score: number): GradeTier {
  const tiers = Array.isArray(gradeTitles) ? (gradeTitles as GradeTier[]) : [];
  const sorted = [...tiers].sort((a, b) => b.minScore - a.minScore);
  for (const t of sorted) {
    if (score >= t.minScore) return t;
  }
  return (
    sorted[sorted.length - 1] ?? {
      minScore: 0,
      title: "밤의 탐험가",
      subtitle: "밤의 백과와 함께 첫 발을 내디뎠어요!",
    }
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}): Promise<Metadata> {
  const { attemptId } = await params;
  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      quizSet: { select: { title: true } },
      user: { select: { nickname: true } },
    },
  });
  if (!attempt) {
    return { title: "성적표 | 밤의 백과" };
  }
  const nick = attempt.user?.nickname || attempt.guestNickname || "지나가는 밤손님";
  const title = `${nick}님의 성적표: ${attempt.score}점 (${attempt.gradeTitle})`;
  const description = `[${attempt.quizSet.title}] 밤의 백과 퀴즈 성적표 — 나도 도전해서 내 점수와 상위 %를 확인해보세요!`;
  return {
    title,
    description,
    openGraph: {
      title: `${title} | 밤의 백과`,
      description,
      url: `/quiz/result/${attemptId}`,
      images: ["/og-image.png"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-card.png"],
    },
  };
}

export default async function SharedQuizResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;

  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      quizSet: true,
      user: { select: { nickname: true, level: true } },
    },
  });

  if (!attempt || !attempt.quizSet.isActive) {
    notFound();
  }

  const allAttempts = await prisma.quizAttempt.findMany({
    where: { quizSetId: attempt.quizSetId },
    select: { score: true },
  });

  const participantCount = allAttempts.length;
  const avgScore =
    participantCount > 0
      ? Math.round(allAttempts.reduce((s, a) => s + a.score, 0) / participantCount)
      : attempt.score;

  const higherCount = allAttempts.filter((a) => a.score > attempt.score).length;
  const rank = higherCount + 1;
  const topPercent = Math.max(1, Math.min(100, Math.round((rank / Math.max(1, participantCount)) * 100)));

  const buckets = Array.from({ length: 10 }, (_, i) => ({
    label: i === 9 ? "90~100" : `${i * 10}~${i * 10 + 9}`,
    min: i * 10,
    max: i === 9 ? 100 : i * 10 + 9,
    count: 0,
  }));

  for (const a of allAttempts) {
    const idx = a.score >= 100 ? 9 : Math.max(0, Math.min(9, Math.floor(a.score / 10)));
    buckets[idx].count++;
  }

  const myBucketIndex =
    attempt.score >= 100 ? 9 : Math.max(0, Math.min(9, Math.floor(attempt.score / 10)));

  const tier = resolveGradeTier(attempt.quizSet.gradeTitles, attempt.score);
  const displayNickname =
    attempt.user?.nickname || attempt.guestNickname || "지나가는 밤손님";

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <Link
          href="/quiz"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          전체 퀴즈 보기
        </Link>
        <span className="text-xs font-semibold text-rose-300">공유된 성적표</span>
      </div>

      <QuizScorecard
        isSharedView
        result={{
          attemptId: attempt.id,
          quizId: attempt.quizSetId,
          quizTitle: attempt.quizSet.title,
          difficulty: attempt.quizSet.difficulty,
          displayNickname,
          userLevel: attempt.user?.level ?? null,
          score: attempt.score,
          correctCount: attempt.correctCount,
          totalCount: attempt.totalCount,
          gradeTitle: attempt.gradeTitle || tier.title,
          gradeSubtitle: tier.subtitle,
          participantCount,
          avgScore,
          rank,
          topPercent,
          myBucketIndex,
          buckets,
        }}
      />
    </div>
  );
}
