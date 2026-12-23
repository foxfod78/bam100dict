"use client";

import { useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Mail,
  RefreshCw,
} from "lucide-react";
import type { DailyReportData, DailyReportLinkItem } from "@/lib/daily-report";

function shiftDate(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function ContentList({
  title,
  items,
  emptyLabel = "신규 등록 없음",
}: {
  title: string;
  items: DailyReportLinkItem[];
  emptyLabel?: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-bold text-white">{title}</span>
        <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
          {items.length}건
        </span>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-zinc-500">{emptyLabel}</p>
      ) : (
        <ul className="space-y-1.5 text-xs">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 hover:underline"
              >
                <span className="line-clamp-1">{item.title}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AdminReportViewer({ initialReport }: { initialReport: DailyReportData }) {
  const [report, setReport] = useState<DailyReportData>(initialReport);
  const [dateKey, setDateKey] = useState(initialReport.dateKey);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function loadDate(nextDate: string) {
    setDateKey(nextDate);
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/reports?date=${encodeURIComponent(nextDate)}`);
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "리포트를 불러오지 못했습니다." });
        return;
      }
      setReport(data.report);
    } catch {
      setMsg({ type: "err", text: "요청 중 오류가 발생했습니다." });
    } finally {
      setLoading(false);
    }
  }

  async function handleSendEmail() {
    setSending(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/cron/daily-report?date=${encodeURIComponent(report.dateKey)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "메일 발송에 실패했습니다." });
        return;
      }
      setMsg({
        type: "ok",
        text: `${report.dateKey} 리포트 메일을 발송했습니다. (${(data.to || []).join(", ")})`,
      });
    } catch {
      setMsg({ type: "err", text: "메일 발송 요청 중 오류가 발생했습니다." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-white">
            <BarChart3 className="h-5 w-5 text-rose-400" />
            날짜별 일일 성과 리포트
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            수집 기준: <strong className="text-zinc-200">{report.dateKey}</strong> 00:00:00 ~
            23:59:59 (KST)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadDate(shiftDate(dateKey, -1))}
            disabled={loading}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            title="이전 날짜"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            type="date"
            value={dateKey}
            onChange={(e) => {
              if (e.target.value) loadDate(e.target.value);
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-rose-500"
          />
          <button
            type="button"
            onClick={() => loadDate(shiftDate(dateKey, 1))}
            disabled={loading}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            title="다음 날짜"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => loadDate(dateKey)}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            새로고침
          </button>
          <button
            type="button"
            onClick={handleSendEmail}
            disabled={sending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
            메일 발송
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            msg.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-[11px] text-zinc-400">총 회원수</div>
          <div className="mt-1 text-2xl font-bold text-white">
            {report.members.total.toLocaleString()}
            <span className="ml-1 text-xs font-normal text-zinc-400">명</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            해당일 신규 가입{" "}
            <strong className="text-emerald-300">
              +{report.members.newOnDay.toLocaleString()}명
            </strong>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-[11px] text-zinc-400">누적 방문수</div>
          <div className="mt-1 text-2xl font-bold text-white">
            {report.visits.total.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            해당일 <strong className="text-rose-300">{report.visits.day.toLocaleString()}</strong> · 신규{" "}
            <strong className="text-emerald-300">
              {report.visits.newVisitors.toLocaleString()}
            </strong>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-[11px] text-zinc-400">용어사전 (해당일)</div>
          <div className="mt-1 text-2xl font-bold text-white">
            {report.dictionary.searches.toLocaleString()}
            <span className="ml-1 text-xs font-normal text-zinc-400">검색</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            신규 {report.dictionary.newTermsCount}건 · 승인 대기{" "}
            <strong className="text-amber-300">{report.dictionary.pendingTermsCount}</strong>건
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-[11px] text-zinc-400">밤의 퀴즈 (해당일)</div>
          <div className="mt-1 text-2xl font-bold text-white">
            {report.quiz.completed.toLocaleString()}
            <span className="ml-1 text-xs font-normal text-zinc-400">완료</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            참여(시작) {report.quiz.starts} · 공유 {report.quiz.shares}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-[11px] text-zinc-400">밤의 상담소 (누적 질문 / 해결)</div>
          <div className="mt-1 text-2xl font-bold text-white">
            {report.consult.totalQuestions}
            <span className="mx-1 text-zinc-600">/</span>
            <span className="text-emerald-300">{report.consult.totalSolved}</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            신규 {report.consult.newQuestions} · 답변 {report.consult.answers} · 해결{" "}
            {report.consult.solvedOnDay}
          </div>
        </div>
      </div>

      {/* Shopping Summary Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-500/25 bg-rose-950/20 px-5 py-3.5 text-xs">
        <div className="font-bold text-white">밤의 쇼핑 (해당일)</div>
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <span className="text-zinc-400">조회수</span>{" "}
            <strong className="ml-1 text-base text-white">
              {report.shopping.views.toLocaleString()}
            </strong>
          </div>
          <div>
            <span className="text-zinc-400">상품 클릭수</span>{" "}
            <strong className="ml-1 text-base text-rose-300">
              {report.shopping.clicks.toLocaleString()}
            </strong>
          </div>
        </div>
      </div>

      {/* Board Usage Table */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold text-white">콘텐츠 이용 현황 (해당일)</h2>
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full min-w-[500px] text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950/60 text-[11px] text-zinc-400">
              <tr>
                <th className="px-4 py-2.5">게시판</th>
                <th className="px-4 py-2.5 text-right">조회수</th>
                <th className="px-4 py-2.5 text-right">댓글 / 답변</th>
                <th className="px-4 py-2.5 text-right">좋아요 (게시글)</th>
                <th className="px-4 py-2.5 text-right">좋아요 (댓글/답변)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70 text-zinc-200">
              {[
                { label: "용어 사전", row: report.usage.terms },
                { label: "밤의 이야기", row: report.usage.stories },
                { label: "밤의 칼럼", row: report.usage.guides },
                { label: "밤의 상담소", row: report.usage.consult },
              ].map(({ label, row }) => (
                <tr key={label} className="hover:bg-zinc-800/30">
                  <td className="px-4 py-2.5 font-semibold text-white">{label}</td>
                  <td className="px-4 py-2.5 text-right">{row.views.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">{row.comments.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">{row.likes.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">
                    {row.commentLikes === null ? "-" : row.commentLikes.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Content Lists (excluding Antigravity seeded items) */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold text-white">
          신규 등록 콘텐츠 (Antigravity 생성분 제외)
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          <ContentList title="밤의 이야기 신규" items={report.newContent.stories} />
          <ContentList title="밤의 칼럼 신규" items={report.newContent.guides} />
          <ContentList title="밤의 상담소 신규" items={report.newContent.consult} />
          <ContentList
            title="용어 사전 신규"
            items={report.newContent.terms}
            emptyLabel="신규 용어 없음"
          />
        </div>
      </div>

      {/* Inquiries */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold text-white">
          신규 문의하기 ({report.inquiries.length}건)
        </h2>
        {report.inquiries.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 text-center text-xs text-zinc-500">
            해당일 신규 문의가 없습니다.
          </div>
        ) : (
          <div className="space-y-2.5">
            {report.inquiries.map((inq) => (
              <div
                key={inq.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">{inq.subject}</span>
                  <span className="text-zinc-400">
                    {inq.name} ({inq.email})
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-zinc-300">{inq.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
