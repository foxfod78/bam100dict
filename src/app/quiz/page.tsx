import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { QuizHubClient } from "@/components/QuizHubClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "퀴즈 · 랭킹",
  description: "어른들의 은어 능력고사부터 성건강·연애 상식까지! 퀴즈를 풀고 성적표를 받아보세요.",
};

export default async function QuizPage() {
  const user = await getCurrentUser();

  const quizzes = await prisma.quizSet.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { questions: true, attempts: true } },
      attempts: { select: { score: true, userId: true } },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <QuizHubClient
        quizzes={quizzes.map((q) => {
          const attemptCount = q._count.attempts;
          const avgScore =
            attemptCount > 0
              ? Math.round(q.attempts.reduce((sum, a) => sum + a.score, 0) / attemptCount)
              : 0;
          const myAttempts = user ? q.attempts.filter((a) => a.userId === user.id) : [];
          const completedByMe = myAttempts.length > 0;
          const myBestScore = completedByMe ? Math.max(...myAttempts.map((a) => a.score)) : null;

          return {
            id: q.id,
            title: q.title,
            description: q.description,
            difficulty: q.difficulty,
            questionCount: q._count.questions,
            attemptCount,
            avgScore,
            completedByMe,
            myBestScore,
          };
        })}
      />
    </div>
  );
}
