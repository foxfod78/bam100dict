"use client";

import Link from "next/link";
import { Award, BookOpen, Download, Play, RotateCcw, Trophy } from "lucide-react";
import { ShareButton } from "@/components/ShareButton";

export interface ScorecardData {
  attemptId: string;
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
  xpEarned?: number;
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

export function downloadScorecardPng(res: ScorecardData) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#0b0c10");
  bg.addColorStop(0.5, "#15111b");
  bg.addColorStop(1, "#1e0f18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  ctx.strokeStyle = "rgba(244, 63, 94, 0.35)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(44, 44, 992, 1262, 36);
  ctx.stroke();

  ctx.fillStyle = "#fb7185";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText("밤의 백과 · 19+ 성인 지식 오픈 사전", 96, 120);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "24px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("https://bam100.xyz", 984, 120);
  ctx.textAlign = "left";

  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 152);
  ctx.lineTo(984, 152);
  ctx.stroke();

  ctx.fillStyle = "#f4f4f5";
  ctx.font = "bold 38px sans-serif";
  const afterTitleY = wrapCanvasText(ctx, res.quizTitle, 96, 215, 888, 50);

  ctx.fillStyle = "#d4d4d8";
  ctx.font = "28px sans-serif";
  const nickText = res.userLevel
    ? `응시자: ${res.displayNickname} (Lv.${res.userLevel})`
    : `응시자: ${res.displayNickname}`;
  ctx.fillText(nickText, 96, afterTitleY + 56);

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

  ctx.fillStyle = "#fde047";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText(`"${res.gradeTitle}"`, 460, boxY + 115);

  ctx.fillStyle = "#e4e4e7";
  ctx.font = "24px sans-serif";
  wrapCanvasText(ctx, res.gradeSubtitle, 460, boxY + 168, 490, 34);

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

export function QuizScorecard({
  result,
  isSharedView = false,
}: {
  result: ScorecardData;
  isSharedView?: boolean;
}) {
  const maxBucket = Math.max(1, ...result.buckets.map((b) => b.count));
  const avgBucketIdx =
    result.avgScore >= 100
      ? 9
      : Math.max(0, Math.min(9, Math.floor(result.avgScore / 10)));

  const sharePath = `/quiz/result/${result.attemptId}`;

  return (
    <div className="space-y-6 rounded-3xl border border-rose-500/35 bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-rose-950/25 p-6 shadow-2xl sm:p-8">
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
          응시자: <strong className="text-white">{result.displayNickname}</strong>
          {result.userLevel && (
            <span className="ml-1.5 rounded bg-purple-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-purple-300">
              Lv.{result.userLevel}
            </span>
          )}
          {result.xpEarned && result.xpEarned > 0 ? (
            <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
              +{result.xpEarned} XP 획득!
            </span>
          ) : null}
        </p>
      </div>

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

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-[11px] text-zinc-400">전체 평균</div>
          <div className="mt-1 text-lg font-bold text-white sm:text-xl">{result.avgScore}점</div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-[11px] text-zinc-400">현재 등수</div>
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

      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/75 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Trophy className="h-4 w-4 text-amber-400" />
            전체 참여자 점수 분포도
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1 text-rose-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
              {isSharedView ? "응시자 위치" : "내 위치"}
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
          성적표 공유 링크: https://bam100.xyz{sharePath}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        {isSharedView ? (
          <Link
            href={`/quiz/${result.quizId}`}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-rose-500"
          >
            <Play className="h-4 w-4 fill-white" />
            나도 참여하기
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => downloadScorecardPng(result)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-500"
          >
            <Download className="h-4 w-4" />
            성적표 이미지 다운로드
          </button>
        )}

        <ShareButton
          title={`[밤의 백과] ${result.displayNickname}님의 성적표: ${result.score}점 (${result.gradeTitle})`}
          path={sharePath}
          description={`${result.quizTitle} · 상위 ${result.topPercent}%! 나도 도전해보기`}
          buttonLabel="성적표 링크 공유"
        />

        {isSharedView ? (
          <button
            type="button"
            onClick={() => downloadScorecardPng(result)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            이미지 저장
          </button>
        ) : (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            다시 풀기
          </button>
        )}
      </div>
    </div>
  );
}
