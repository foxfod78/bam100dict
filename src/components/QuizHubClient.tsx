"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Flame,
  HelpCircle,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { ShareButton } from "@/components/ShareButton";
import { MagsrvAdSlot } from "@/components/HomeMagsrvAd";

export interface QuizCardItem {
  id: string;
  title: string;
  description: string;
  difficulty: "LOW" | "MEDIUM" | "HIGH";
  questionCount: number;
  attemptCount: number;
  avgScore: number;
  completedByMe: boolean;
  myBestScore: number | null;
}

function DifficultyBadge({ difficulty }: { difficulty: "LOW" | "MEDIUM" | "HIGH" }) {
  if (difficulty === "HIGH") {
    return (
      <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
        난이도 상
      </span>
    );
  }
  if (difficulty === "MEDIUM") {
    return (
      <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
        난이도 중
      </span>
    );
  }
  return (
    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
      난이도 하
    </span>
  );
}

export function QuizHubClient({ quizzes }: { quizzes: QuizCardItem[] }) {
  const [tab, setTab] = useState<"quiz" | "ranking">("quiz");

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-amber-950/20 p-6 sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
          <Sparkles className="h-3 w-3" />
          밤의 백과 테스트 & 랭킹
        </div>
        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">밤의 퀴즈</h1>
        <p className="mt-1 text-sm text-zinc-400">
          어른들의 은어부터 연애·성건강 상식까지! 퀴즈를 풀고 나만의 성적표 이미지와 상위 %를 확인해 보세요.
        </p>

        {/* Tabs */}
        <div className="mt-5 inline-flex gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-1.5">
          <button
            type="button"
            onClick={() => setTab("quiz")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold transition ${
              tab === "quiz"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            퀴즈 ({quizzes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("ranking")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold transition ${
              tab === "ranking"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            랭킹
          </button>
        </div>
      </div>

      <MagsrvAdSlot insClass="eas6a97888e2" zoneId="6150632" />

      {tab === "quiz" ? (
        quizzes.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
            아직 등록된 퀴즈가 없습니다.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((q) => (
              <Link
                key={q.id}
                href={`/quiz/${q.id}`}
                className="group flex flex-col justify-between rounded-3xl border border-zinc-800/80 bg-zinc-900/50 p-5 transition hover:border-rose-500/50 hover:bg-zinc-900"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <DifficultyBadge difficulty={q.difficulty} />
                    {q.completedByMe && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                        <CheckCircle2 className="h-3 w-3" />
                        참여 완료 {q.myBestScore !== null ? `(${q.myBestScore}점)` : ""}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-white transition group-hover:text-rose-400">
                    {q.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                    {q.description}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-zinc-800/80 pt-3.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <HelpCircle className="h-3.5 w-3.5 text-zinc-500" />
                      {q.questionCount}문항
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-zinc-500" />
                      {q.attemptCount.toLocaleString()}명 참여
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                      <Award className="h-3.5 w-3.5" />
                      평균 {q.avgScore}점
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-rose-400 group-hover:text-rose-300">
                      도전하기 →
                    </span>
                    <ShareButton
                      title={`${q.title} | 밤의 백과 퀴즈`}
                      path={`/quiz/${q.id}`}
                      description={q.description}
                      compact
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : (
        <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
          <Trophy className="mx-auto h-10 w-10 text-amber-400/70" />
          <h2 className="mt-3 text-lg font-bold text-white">전체 랭킹 시스템 준비 중</h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            랭킹 탭은 다음 업데이트에서 오픈될 예정입니다. 먼저 퀴즈에 도전해 기록을 남겨보세요!
          </p>
          <button
            type="button"
            onClick={() => setTab("quiz")}
            className="mt-5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500"
          >
            퀴즈 목록으로 돌아가기
          </button>
        </div>
      )}
    </div>
  );
}
