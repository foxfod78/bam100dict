"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { ShareButton } from "@/components/ShareButton";

export interface ShuffledQuizQuestion {
  id: string;
  question: string;
  options: Array<{ origIndex: number; text: string }>;
}

interface QuizResultData {
  quizId: string;
  quizTitle: string;
  difficulty: "LOW" | "MEDIUM" | "HIGH";
  displayNickname: string;
  userLevel: number | null;
  score: number;
  correctCount: number;
  totalCount: number;
  gradeTitle: string;
  gradeSubtitle: string;
  participantCount: number;
  avgScore: number;
  rank: number;
  topPercent: number;
  myBucketIndex: number;
  buckets: Array<{ label: string; min: number; max: number; count: number }>;
  xpEarned: number;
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

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const chars = Array.from(text);
  let line = "";
  let curY = y;
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, curY);
      line = ch;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
  }
  return curY;
}

function downloadScorecardPng(res: QuizResultData) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#0b0c10");
  bg.addColorStop(0.5, "#15111b");
  bg.addColorStop(1, "#1e0f18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Outer card border
  ctx.strokeStyle = "rgba(244, 63, 94, 0.35)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(44, 44, 992, 1262, 36);
  ctx.stroke();

  // Header brand
  ctx.fillStyle = "#fb7185";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText("밤의 백과 · 19+ 성인 지식 오픈 사전", 96, 120);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "24px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("https://bam100.xyz", 984, 120);
  ctx.textAlign = "left";

  // Divider
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 152);
  ctx.lineTo(984, 152);
  ctx.stroke();

  // Quiz title
  ctx.fillStyle = "#f4f4f5";
  ctx.font = "bold 38px sans-serif";
  const afterTitleY = wrapCanvasText(ctx, res.quizTitle, 96, 215, 888, 50);

  // Participant nickname
  ctx.fillStyle = "#d4d4d8";
  ctx.font = "28px sans-serif";
  const nickText = res.userLevel
    ? `응시자: ${res.displayNickname} (Lv.${res.userLevel})`
    : `응시자: ${res.displayNickname}`;
  ctx.fillText(nickText, 96, afterTitleY + 56);

  // Score hero box
  const boxY = afterTitleY + 95;
  ctx.fillStyle = "rgba(24, 24, 27, 0.85)";
  ctx.beginPath();
  ctx.roundRect(96, boxY, 888, 280, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(244, 63, 94, 0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#fb7185";
  ctx.font = "bold 116px sans-serif";
  ctx.fillText(`${res.score}점`, 140, boxY + 145);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "26px sans-serif";
  ctx.fillText(`정답 ${res.correctCount} / ${res.totalCount}문항`, 144, boxY + 205);

  // Title badge inside score box
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText(`"${res.gradeTitle}"`, 460, boxY + 115);

  ctx.fillStyle = "#e4e4e7";
  ctx.font = "24px sans-serif";
  wrapCanvasText(ctx, res.gradeSubtitle, 460, boxY + 168, 490, 34);

  // 3 stat pills
  const statY = boxY + 315;
  const stats = [
    { label: "전체 평균 점수", val: `${res.avgScore}점` },
    { label: "내 등수", val: `${res.participantCount}명 중 ${res.rank}위` },
    { label: "상위 비율", val: `상위 ${res.topPercent}%` },
  ];
  stats.forEach((st, i) => {
    const sx = 96 + i * 304;
    ctx.fillStyle = "rgba(39, 39, 42, 0.65)";
    ctx.beginPath();
    ctx.roundRect(sx, statY, 280, 125, 22);
    ctx.fill();

    ctx.fillStyle = "#a1a1aa";
    ctx.font = "22px sans-serif";
    ctx.fillText(st.label, sx + 26, statY + 46);

    ctx.fillStyle = i === 2 ? "#fb7185" : "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(st.val, sx + 26, statY + 96);
  });

  // Distribution Chart
  const chartY = statY + 165;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("참여자 점수 분포도 (내 위치 표시)", 96, chartY);

  const chartBoxY = chartY + 28;
  const chartH = 260;
  ctx.fillStyle = "rgba(24, 24, 27, 0.75)";
  ctx.beginPath();
  ctx.roundRect(96, chartBoxY, 888, chartH, 24);
  ctx.fill();

  const maxBucket = Math.max(1, ...res.buckets.map((b) => b.count));
  const barW = 62;
  const gap = 22;
  const startX = 136;
  const baseLineY = chartBoxY + 205;
  const maxBarH = 135;

  res.buckets.forEach((b, i) => {
    const bx = startX + i * (barW + gap);
    const bh = Math.max(8, Math.round((b.count / maxBucket) * maxBarH));
    const isMine = i === res.myBucketIndex;

    ctx.fillStyle = isMine ? "#f43f5e" : "#3f3f46";
    ctx.beginPath();
    ctx.roundRect(bx, baseLineY - bh, barW, bh, 8);
    ctx.fill();

    if (isMine) {
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("YOU", bx + barW / 2, baseLineY - bh - 10);
    }

    ctx.fillStyle = isMine ? "#fda4af" : "#a1a1aa";
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, bx + barW / 2, baseLineY + 28);
  });
  ctx.textAlign = "left";

  // Footer CTA
  ctx.fillStyle = "#a1a1aa";
  ctx.font = "24px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "나도 테스트하고 내 점수 상위 % 확인하기 👉 https://bam100.xyz/quiz",
    540,
    1255
  );
  ctx.textAlign = "left";

  const link = document.createElement("a");
  link.download = `밤의백과_성적표_${res.quizTitle.slice(0, 18)}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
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

  // Scorecard View
  if (result) {
    const maxBucket = Math.max(1, ...result.buckets.map((b) => b.count));
    const avgBucketIdx =
      result.avgScore >= 100
        ? 9
        : Math.max(0, Math.min(9, Math.floor(result.avgScore / 10)));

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

        {/* Scorecard Card */}
        <div className="space-y-6 rounded-3xl border border-rose-500/35 bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-rose-950/25 p-6 shadow-2xl sm:p-8">
          {/* Branding Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-purple-600 text-white">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-bold text-white">밤의 백과 · 19+ 성인 지식 오픈 사전</div>
                <div className="text-[11px] text-rose-300">https://bam100.xyz</div>
              </div>
            </div>
            <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-zinc-300">
              {difficultyLabel(result.difficulty)}
            </span>
          </div>

          <div>
            <h1 className="text-xl font-bold text-white sm:text-2xl">{result.quizTitle}</h1>
            <p className="mt-1 text-sm text-zinc-300">
              응시자:{" "}
              <strong className="text-white">{result.displayNickname}</strong>
              {result.userLevel && (
                <span className="ml-1.5 rounded bg-purple-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-purple-300">
                  Lv.{result.userLevel}
                </span>
              )}
              {result.xpEarned > 0 && (
                <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                  +{result.xpEarned} XP 획득!
                </span>
              )}
            </p>
          </div>

          {/* Score + Title */}
          <div className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-5">
              <div className="text-xs font-semibold text-zinc-400">최종 점수</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-5xl font-black text-rose-400">{result.score}</span>
                <span className="text-lg font-bold text-zinc-300">점</span>
              </div>
              <div className="mt-1 text-xs text-zinc-400">
                정답 {result.correctCount} / {result.totalCount}문항
              </div>
            </div>

            <div className="border-t border-zinc-800 pt-4 sm:col-span-7 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Award className="h-4 w-4" />
                획득 타이틀
              </div>
              <div className="mt-1 text-2xl font-extrabold text-amber-200">
                “{result.gradeTitle}”
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">{result.gradeSubtitle}</p>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="text-[11px] text-zinc-400">전체 평균</div>
              <div className="mt-1 text-lg font-bold text-white sm:text-xl">
                {result.avgScore}점
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="text-[11px] text-zinc-400">내 등수</div>
              <div className="mt-1 text-lg font-bold text-white sm:text-xl">
                {result.participantCount}명 중{" "}
                <span className="text-amber-300">{result.rank}위</span>
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="text-[11px] text-zinc-400">상위 위치</div>
              <div className="mt-1 text-lg font-bold text-rose-400 sm:text-xl">
                상위 {result.topPercent}%
              </div>
            </div>
          </div>

          {/* Score Distribution Chart */}
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/75 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Trophy className="h-4 w-4 text-amber-400" />
                전체 참여자 점수 분포도
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />내 위치
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-500/70" />
                  평균 구간 ({result.avgScore}점)
                </span>
              </div>
            </div>

            <div className="grid h-44 grid-cols-10 items-end gap-1.5 pt-6 sm:gap-2">
              {result.buckets.map((b, idx) => {
                const pct = Math.max(8, Math.round((b.count / maxBucket) * 100));
                const isMine = idx === result.myBucketIndex;
                const isAvg = idx === avgBucketIdx;
                return (
                  <div key={b.label} className="flex h-full flex-col items-center justify-end">
                    <div className="mb-1 text-[10px] font-bold">
                      {isMine ? (
                        <span className="rounded bg-amber-400 px-1 py-0.5 text-[9px] text-zinc-950">
                          YOU
                        </span>
                      ) : isAvg ? (
                        <span className="text-[9px] text-sky-300">평균</span>
                      ) : (
                        <span className="text-zinc-500">{b.count > 0 ? b.count : ""}</span>
                      )}
                    </div>
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-md transition-all ${
                        isMine
                          ? "bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.45)]"
                          : isAvg
                          ? "bg-sky-500/60"
                          : "bg-zinc-700/80"
                      }`}
                    />
                    <span
                      className={`mt-1.5 text-[9px] sm:text-[10px] ${
                        isMine ? "font-bold text-rose-300" : "text-zinc-500"
                      }`}
                    >
                      {b.min}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-center text-[11px] text-zinc-400">
              성적표를 저장해 친구들에게 내 점수와 타이틀을 공유해 보세요! (https://bam100.xyz/quiz/{result.quizId})
            </p>
          </div>

          {/* Actions: Download Image, Share, Retry */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => downloadScorecardPng(result)}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-500"
            >
              <Download className="h-4 w-4" />
              성적표 이미지 다운로드
            </button>

            <ShareButton
              title={`[밤의 백과] ${result.quizTitle} - ${result.score}점 (${result.gradeTitle})`}
              path={`/quiz/${result.quizId}`}
              description={`상위 ${result.topPercent}%! 나도 도전해보기`}
              buttonLabel="성적표 SNS 공유"
            />

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              다시 풀기
            </button>
          </div>
        </div>

        {/* Review Toggle */}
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
                    <p className="text-rose-300">
                      내 선택: {r.options[r.selectedIndex]}
                    </p>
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

  // Quiz Playing View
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

        {/* Progress */}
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

        {/* Current Question */}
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

        {/* Question Jump Pills */}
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

        {/* Navigation & Submit */}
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
