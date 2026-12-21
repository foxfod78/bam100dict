"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { ShareButton } from "@/components/ShareButton";
import { QuizScorecard, ScorecardData } from "@/components/QuizScorecard";

export interface ShuffledQuizQuestion {
  id: string;
  question: string;
  options: Array<{ origIndex: number; text: string }>;
}

interface QuizResultData extends ScorecardData {
  review: Array<{
    questionId: string;
    question: string;
    options: string[];
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

function difficultyLabel(d: "LOW" | "MEDIUM" | "HIGH") {
  return d === "HIGH" ? "난이도 상" : d === "MEDIUM" ? "난이도 중" : "난이도 하";
}

export function QuizPlayerClient({
  quizId,
  title,
  description,
  difficulty,
  questions,
}: {
  quizId: string;
  title: string;
  description: string;
  difficulty: "LOW" | "MEDIUM" | "HIGH";
  questions: ShuffledQuizQuestion[];
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<QuizResultData | null>(null);
  const [showReview, setShowReview] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const totalCount = questions.length;
  const currentQ = questions[currentIndex];
  const allAnswered = answeredCount === totalCount && totalCount > 0;

  function handleSelect(questionId: string, origIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: origIndex }));
    if (currentIndex < totalCount - 1) {
      setTimeout(() => {
        setCurrentIndex((prev) => Math.min(totalCount - 1, prev + 1));
      }, 180);
    }
  }

  async function handleSubmit() {
    if (!allAnswered) {
      setError(`아직 풀지 않은 문제가 ${totalCount - answeredCount}개 있습니다.`);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const payload = Object.entries(answers).map(([questionId, selectedIndex]) => ({
        questionId,
        selectedIndex,
      }));
      const res = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "채점 중 오류가 발생했습니다.");
        return;
      }
      setResult(data.result);
    } catch {
      setError("제출 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/quiz"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            퀴즈 목록으로
          </Link>
          <span className="text-xs font-semibold text-rose-300">밤의 백과 공식 성적표</span>
        </div>

        <QuizScorecard result={result} />

        <div className="text-center">
          <button
            type="button"
            onClick={() => setShowReview((prev) => !prev)}
            className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          >
            {showReview ? "정답 · 해설 접기" : `정답 및 해설 보기 (${result.totalCount}문항)`}
          </button>
        </div>

        {showReview && (
          <div className="space-y-3">
            {result.review.map((r, idx) => (
              <div
                key={r.questionId}
                className={`rounded-2xl border p-5 ${
                  r.isCorrect
                    ? "border-emerald-500/30 bg-emerald-950/10"
                    : "border-rose-500/30 bg-rose-950/10"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">
                    Q{idx + 1}. {r.question}
                  </h3>
                  {r.isCorrect ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      정답
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-rose-400">
                      <XCircle className="h-4 w-4" />
                      오답
                    </span>
                  )}
                </div>
                <div className="mt-2.5 space-y-1 text-xs">
                  {!r.isCorrect && r.selectedIndex >= 0 && (
                    <p className="text-rose-300">내 선택: {r.options[r.selectedIndex]}</p>
                  )}
                  <p className="font-semibold text-emerald-300">
                    정답: {r.options[r.correctIndex]}
                  </p>
                  <p className="pt-1 leading-relaxed text-zinc-400">{r.explanation}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/quiz"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          퀴즈 목록
        </Link>
        <ShareButton title={`${title} | 밤의 백과 퀴즈`} path={`/quiz/${quizId}`} compact />
      </div>

      <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/50 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
              <Sparkles className="h-3.5 w-3.5" />
              {difficultyLabel(difficulty)} · {totalCount}문항
            </div>
            <h1 className="mt-1 text-xl font-bold text-white sm:text-2xl">{title}</h1>
            <p className="mt-1 text-xs text-zinc-400">{description}</p>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>
              문제 {currentIndex + 1} / {totalCount}
            </span>
            <span>
              선택 완료: <strong className="text-rose-300">{answeredCount}</strong> / {totalCount}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-purple-500 transition-all"
              style={{ width: `${Math.round((answeredCount / Math.max(1, totalCount)) * 100)}%` }}
            />
          </div>
        </div>

        {currentQ && (
          <div className="mt-6 space-y-4">
            <h2 className="text-base font-bold leading-relaxed text-white sm:text-lg">
              Q{currentIndex + 1}. {currentQ.question}
            </h2>

            <div className="space-y-2.5">
              {currentQ.options.map((opt, idx) => {
                const selected = answers[currentQ.id] === opt.origIndex;
                return (
                  <button
                    key={opt.origIndex}
                    type="button"
                    onClick={() => handleSelect(currentQ.id, opt.origIndex)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm transition ${
                      selected
                        ? "border-rose-500 bg-rose-500/15 font-semibold text-white"
                        : "border-zinc-800 bg-zinc-950/70 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        selected ? "bg-rose-500 text-white" : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="flex-1">{opt.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-4">
          {questions.map((q, idx) => {
            const isAnswered = answers[q.id] !== undefined;
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-7 w-7 rounded-lg text-[11px] font-bold transition ${
                  isCurrent
                    ? "bg-rose-600 text-white"
                    : isAnswered
                    ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border border-zinc-800 bg-zinc-950 text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            이전
          </button>

          {allAnswered ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-500 disabled:opacity-50"
            >
              {submitting ? "채점 중..." : "완료 · 성적표 받기"}
            </button>
          ) : (
            <button
              type="button"
              disabled={currentIndex >= totalCount - 1}
              onClick={() => setCurrentIndex((prev) => Math.min(totalCount - 1, prev + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-40"
            >
              다음
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
