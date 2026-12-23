import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuizPlayerClient } from "@/components/QuizPlayerClient";
import { logAnalyticsEvent } from "@/lib/analytics";

export const dynamic = "force-dynamic";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const quiz = await prisma.quizSet.findUnique({
    where: { id },
    select: { title: true, description: true, isActive: true },
  });
  if (!quiz || !quiz.isActive) {
    return { title: "퀴즈 | 밤의 백과" };
  }
  return {
    title: `${quiz.title} | 퀴즈`,
    description: quiz.description,
    alternates: { canonical: `/quiz/${id}` },
    openGraph: {
      title: `${quiz.title} | 밤의 백과 퀴즈`,
      description: quiz.description,
      url: `/quiz/${id}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${quiz.title} | 밤의 백과 퀴즈`,
      description: quiz.description,
    },
  };
}

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const quiz = await prisma.quizSet.findUnique({
    where: { id },
    include: { questions: true },
  });

  if (!quiz || !quiz.isActive) {
    notFound();
  }

  await logAnalyticsEvent("QUIZ_START", id);

  const shuffledQuestions = shuffleArray(quiz.questions).map((q) => {
    const rawOptions = Array.isArray(q.options) ? (q.options as string[]) : [];
    const indexedOptions = rawOptions.map((text, origIndex) => ({ origIndex, text }));
    return {
      id: q.id,
      question: q.question,
      options: shuffleArray(indexedOptions),
    };
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <QuizPlayerClient
        quizId={quiz.id}
        title={quiz.title}
        description={quiz.description}
        difficulty={quiz.difficulty}
        questions={shuffledQuestions}
      />
    </div>
  );
}
