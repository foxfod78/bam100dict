import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getTitleByXp } from "@/lib/gamification";

export interface GradeTier {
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

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const body = await req.json();

    const quiz = await prisma.quizSet.findUnique({
      where: { id },
      include: { questions: true },
    });

    if (!quiz || !quiz.isActive) {
      return NextResponse.json({ error: "퀴즈를 찾을 수 없습니다." }, { status: 404 });
    }

    const answers = Array.isArray(body.answers)
      ? (body.answers as Array<{ questionId: string; selectedIndex: number }>)
      : [];

    const answerMap = new Map(answers.map((a) => [a.questionId, Number(a.selectedIndex)]));
    const totalCount = quiz.questions.length;

    if (totalCount === 0) {
      return NextResponse.json({ error: "문항이 없는 퀴즈입니다." }, { status: 400 });
    }

    let correctCount = 0;
    const review = quiz.questions.map((q) => {
      const selectedIndex = answerMap.get(q.id) ?? -1;
      const isCorrect = selectedIndex === q.answerIndex;
      if (isCorrect) correctCount++;
      return {
        questionId: q.id,
        question: q.question,
        options: Array.isArray(q.options) ? (q.options as string[]) : [],
        selectedIndex,
        correctIndex: q.answerIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const score = Math.round((correctCount / totalCount) * 100);
    const tier = resolveGradeTier(quiz.gradeTitles, score);

    const existingCount = await prisma.quizAttempt.count({ where: { quizSetId: id } });
    const guestNickname = user ? null : `지나가는 ${existingCount + 1}번째 밤손님`;
    const displayNickname = user ? user.nickname : guestNickname!;

    // Award XP once per quiz for logged-in users
    let xpEarned = 0;
    if (user) {
      const alreadyAttempted = await prisma.quizAttempt.findFirst({
        where: { quizSetId: id, userId: user.id },
        select: { id: true },
      });
      if (!alreadyAttempted) {
        xpEarned = 20;
        const newXp = user.xp + xpEarned;
        const newLevel = Math.floor(newXp / 100) + 1;
        const newTitle = getTitleByXp(newXp).name;
        await prisma.$transaction([
          prisma.user.update({
            where: { id: user.id },
            data: { xp: newXp, level: newLevel, titleName: newTitle },
          }),
          prisma.xpLog.create({
            data: {
              userId: user.id,
              actionType: "QUIZ_COMPLETED",
              amount: xpEarned,
              refId: id,
            },
          }),
        ]);
      }
    }

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizSetId: id,
        userId: user ? user.id : null,
        guestNickname,
        score,
        correctCount,
        totalCount,
        gradeTitle: tier.title,
      },
    });

    const allAttempts = await prisma.quizAttempt.findMany({
      where: { quizSetId: id },
      select: { score: true },
    });

    const participantCount = allAttempts.length;
    const avgScore =
      participantCount > 0
        ? Math.round(allAttempts.reduce((s, a) => s + a.score, 0) / participantCount)
        : score;

    const higherCount = allAttempts.filter((a) => a.score > score).length;
    const rank = higherCount + 1;
    const topPercent = Math.max(1, Math.min(100, Math.round((rank / participantCount) * 100)));

    // 10 buckets: 0-9, 10-19, ..., 90-100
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

    const myBucketIndex = score >= 100 ? 9 : Math.max(0, Math.min(9, Math.floor(score / 10)));

    return NextResponse.json({
      result: {
        attemptId: attempt.id,
        quizId: quiz.id,
        quizTitle: quiz.title,
        difficulty: quiz.difficulty,
        displayNickname,
        userLevel: user ? user.level : null,
        score,
        correctCount,
        totalCount,
        gradeTitle: tier.title,
        gradeSubtitle: tier.subtitle,
        participantCount,
        avgScore,
        rank,
        topPercent,
        myBucketIndex,
        buckets,
        xpEarned,
        review,
      },
    });
  } catch (error) {
    console.error("Submit quiz error:", error);
    return NextResponse.json({ error: "퀴즈 채점 중 오류가 발생했습니다." }, { status: 500 });
  }
}
