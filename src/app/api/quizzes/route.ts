import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();

  const quizzes = await prisma.quizSet.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { questions: true, attempts: true } },
      attempts: { select: { score: true, userId: true } },
    },
  });

  return NextResponse.json({
    quizzes: quizzes.map((q) => {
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
    }),
  });
}
