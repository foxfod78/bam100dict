import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, RotateCcw } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "퀴즈 성적표 | 계정 관리",
};

function difficultyLabel(d: "LOW" | "MEDIUM" | "HIGH") {
  return d === "HIGH" ? "난이도 상" : d === "MEDIUM" ? "난이도 중" : "난이도 하";
}

export default async function AccountQuizzesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      quizSet: {
        select: { id: true, title: true, difficulty: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">퀴즈 성적표</h1>
          <p className="mt-1 text-sm text-zinc-400">
            내가 참여해 획득한 퀴즈 성적표 목록입니다.
          </p>
        </div>
        <Link
          href="/quiz"
          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
        >
          퀴즈 풀러 가기
        </Link>
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
          아직 참여한 퀴즈 기록이 없습니다. 퀴즈에 도전해 첫 성적표를 받아보세요!
        </div>
      ) : (
        <div className="space-y-3">
          {attempts.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] text-zinc-300">
                    {difficultyLabel(a.quizSet.difficulty)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                    <Award className="h-3 w-3" />
                    {a.gradeTitle}
                  </span>
                  <span className="text-zinc-500">{a.createdAt.toISOString().slice(0, 10)}</span>
                </div>
                <div className="text-base font-bold text-white">{a.quizSet.title}</div>
                <div className="text-xs text-zinc-400">
                  점수: <strong className="text-rose-400">{a.score}점</strong> ({a.correctCount} /{" "}
                  {a.totalCount}문항 정답)
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/quiz/result/${a.id}`}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
                >
                  성적표 보기
                </Link>
                <Link
                  href={`/quiz/${a.quizSet.id}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  다시 풀기
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
