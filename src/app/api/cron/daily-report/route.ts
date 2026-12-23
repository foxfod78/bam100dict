import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getKstYesterdayRange } from "@/lib/analytics";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bam100.xyz";
const DEFAULT_RECIPIENTS = ["foxfod@gmail.com", "zuke@daum.net", "biz@bam100.xyz"];

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function listHtml(
  items: Array<{ title: string; url: string }>,
  emptyLabel = "신규 등록 없음"
): string {
  if (items.length === 0) {
    return `<p style="margin:6px 0 0;color:#71717a;font-size:13px;">${emptyLabel}</p>`;
  }
  return `<ul style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.7;">${items
    .map(
      (item) =>
        `<li><a href="${esc(item.url)}" style="color:#e11d48;text-decoration:none;">${esc(item.title)}</a></li>`
    )
    .join("")}</ul>`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = req.headers.get("authorization") || "";
    const querySecret = searchParams.get("secret") || "";
    if (authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const preview = searchParams.get("preview") === "1";
  const { dateKey, startUtc, endUtc } = getKstYesterdayRange(new Date());
  const dateFilter = { gte: startUtc, lte: endUtc };

  const [
    totalVisitsAgg,
    yesterdayVisitRow,
    analyticsGroups,
    termViews,
    termLikes,
    termComments,
    termSearches,
    newTerms,
    pendingTermsCount,
    newStories,
    storyComments,
    newGuides,
    guideComments,
    totalConsultQuestions,
    totalConsultSolved,
    newConsultQuestions,
    consultAnswers,
    consultSolvedYesterday,
    quizCompleted,
    newInquiries,
  ] = await Promise.all([
    prisma.dailyVisitStat.aggregate({ _sum: { count: true } }),
    prisma.dailyVisitStat.findUnique({ where: { dateKey } }),
    prisma.analyticsEvent.groupBy({
      by: ["eventType"],
      where: { createdAt: dateFilter },
      _count: { eventType: true },
    }),
    prisma.viewEvent.count({ where: { createdAt: dateFilter } }),
    prisma.likeEvent.count({ where: { createdAt: dateFilter } }),
    prisma.comment.count({ where: { createdAt: dateFilter } }),
    prisma.searchLog.count({ where: { createdAt: dateFilter } }),
    prisma.term.findMany({
      where: { createdAt: dateFilter, isSeeded: false },
      select: { id: true, word: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.term.count({ where: { status: "PENDING" } }),
    prisma.storyPost.findMany({
      where: { createdAt: dateFilter, isSeeded: false },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.storyComment.count({ where: { createdAt: dateFilter } }),
    prisma.guidePost.findMany({
      where: { createdAt: dateFilter, isSeeded: false },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.guideComment.count({ where: { createdAt: dateFilter } }),
    prisma.consultQuestion.count({ where: { isVisible: true } }),
    prisma.consultQuestion.count({ where: { isVisible: true, acceptedAnswerId: { not: null } } }),
    prisma.consultQuestion.findMany({
      where: { createdAt: dateFilter, isSeeded: false },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.consultAnswer.count({ where: { createdAt: dateFilter } }),
    prisma.consultQuestion.count({ where: { acceptedAt: dateFilter } }),
    prisma.quizAttempt.count({ where: { createdAt: dateFilter } }),
    prisma.inquiry.findMany({
      where: { createdAt: dateFilter },
      select: { id: true, name: true, email: true, subject: true, content: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const ev = new Map(analyticsGroups.map((g) => [g.eventType, g._count.eventType]));
  const totalVisits = totalVisitsAgg._sum.count ?? 0;
  const yesterdayVisits = yesterdayVisitRow?.count ?? 0;
  const newVisits = ev.get("NEW_VISIT") ?? 0;

  const storyViews = ev.get("STORY_VIEW") ?? 0;
  const guideViews = ev.get("GUIDE_VIEW") ?? 0;
  const consultViews = ev.get("CONSULT_VIEW") ?? 0;

  const storyLikes = ev.get("STORY_LIKE") ?? 0;
  const storyCommentLikes = ev.get("STORY_COMMENT_LIKE") ?? 0;
  const guideLikes = ev.get("GUIDE_LIKE") ?? 0;
  const guideCommentLikes = ev.get("GUIDE_COMMENT_LIKE") ?? 0;
  const consultLikes = ev.get("CONSULT_LIKE") ?? 0;
  const consultAnswerLikes = ev.get("CONSULT_ANSWER_LIKE") ?? 0;

  const quizStarts = ev.get("QUIZ_START") ?? 0;
  const shareCount = ev.get("SHARE") ?? 0;

  const subject = `[밤의 백과] ${dateKey} 일일 성과 리포트`;

  const html = `<!doctype html>
<html lang="ko">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#18181b;">
  <div style="max-width:680px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="background:#0b0c10;color:#ffffff;padding:20px 24px;">
      <h1 style="margin:0;font-size:20px;">📊 밤의 백과 일일 성과 리포트</h1>
      <p style="margin:6px 0 0;font-size:13px;color:#a1a1aa;">수집 기간: ${dateKey} 00:00:00 ~ 23:59:59 (KST)</p>
    </div>

    <div style="padding:24px;font-size:14px;line-height:1.6;">
      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">1. 방문</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:6px 0;">누적 방문수</td><td style="text-align:right;font-weight:700;">${totalVisits.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 0;">전일 방문수</td><td style="text-align:right;font-weight:700;">${yesterdayVisits.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 0;">전일 신규 방문수</td><td style="text-align:right;font-weight:700;">${newVisits.toLocaleString()}</td></tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">2. 콘텐츠 이용 (전일)</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr style="background:#fafafa;color:#52525b;">
          <th style="text-align:left;padding:6px 8px;">게시판</th>
          <th style="text-align:right;padding:6px 8px;">조회수</th>
          <th style="text-align:right;padding:6px 8px;">댓글/답변</th>
          <th style="text-align:right;padding:6px 8px;">좋아요 (글/댓글)</th>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">용어 사전</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${termViews}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${termComments}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${termLikes} / -</td>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">밤의 이야기</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${storyViews}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${storyComments}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${storyLikes} / ${storyCommentLikes}</td>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">밤의 칼럼</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${guideViews}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${guideComments}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${guideLikes} / ${guideCommentLikes}</td>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">밤의 상담소</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${consultViews}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${consultAnswers}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${consultLikes} / ${consultAnswerLikes}</td>
        </tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">3. 콘텐츠 등록 (Antigravity 생성분 제외)</h2>
      <div style="margin-bottom:14px;">
        <strong>밤의 이야기 신규 (${newStories.length}건)</strong>
        ${listHtml(newStories.map((s) => ({ title: s.title, url: `${SITE_URL}/stories/${s.id}` })))}
      </div>
      <div style="margin-bottom:14px;">
        <strong>밤의 칼럼 신규 (${newGuides.length}건)</strong>
        ${listHtml(newGuides.map((g) => ({ title: g.title, url: `${SITE_URL}/guides/${g.id}` })))}
      </div>
      <div style="margin-bottom:20px;">
        <strong>밤의 상담소 신규 (${newConsultQuestions.length}건)</strong>
        ${listHtml(newConsultQuestions.map((q) => ({ title: q.title, url: `${SITE_URL}/consult/${q.id}` })))}
      </div>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">4. 용어사전</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:10px;">
        <tr><td style="padding:5px 0;">전일 검색 수</td><td style="text-align:right;font-weight:700;">${termSearches}</td></tr>
        <tr><td style="padding:5px 0;">전일 신규 용어 등록 수 (시드 제외)</td><td style="text-align:right;font-weight:700;">${newTerms.length}</td></tr>
        <tr><td style="padding:5px 0;">현재 승인 대기 수</td><td style="text-align:right;font-weight:700;">${pendingTermsCount}</td></tr>
      </table>
      ${listHtml(newTerms.map((t) => ({ title: t.word, url: `${SITE_URL}/terms/${t.id}` })), "신규 용어 없음")}

      <h2 style="margin:20px 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">5. 밤의 퀴즈</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:5px 0;">퀴즈 참여(시작) 수</td><td style="text-align:right;font-weight:700;">${quizStarts}</td></tr>
        <tr><td style="padding:5px 0;">퀴즈 완료 수</td><td style="text-align:right;font-weight:700;">${quizCompleted}</td></tr>
        <tr><td style="padding:5px 0;">공유 수 (전체)</td><td style="text-align:right;font-weight:700;">${shareCount}</td></tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">6. 밤의 상담소</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:5px 0;">누적 질문 수 / 해결 수</td><td style="text-align:right;font-weight:700;">${totalConsultQuestions} / ${totalConsultSolved}</td></tr>
        <tr><td style="padding:5px 0;">전일 신규 질문 수</td><td style="text-align:right;font-weight:700;">${newConsultQuestions.length}</td></tr>
        <tr><td style="padding:5px 0;">전일 답변(댓글) 수</td><td style="text-align:right;font-weight:700;">${consultAnswers}</td></tr>
        <tr><td style="padding:5px 0;">전일 해결(채택) 수</td><td style="text-align:right;font-weight:700;">${consultSolvedYesterday}</td></tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">7. 문의하기 (${newInquiries.length}건)</h2>
      ${
        newInquiries.length === 0
          ? `<p style="margin:6px 0 0;color:#71717a;font-size:13px;">신규 문의가 없습니다.</p>`
          : newInquiries
              .map(
                (inq) =>
                  `<div style="margin-top:10px;padding:12px;border:1px solid #e4e4e7;border-radius:10px;background:#fafafa;font-size:13px;">
                    <strong>${esc(inq.subject)}</strong><br />
                    <span style="color:#71717a;font-size:12px;">${esc(inq.name)} (${esc(inq.email)})</span>
                    <p style="margin:6px 0 0;white-space:pre-line;">${esc(inq.content)}</p>
                  </div>`
              )
              .join("")
      }
    </div>

    <div style="padding:14px 24px;background:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;text-align:center;">
      <a href="${SITE_URL}/admin" style="color:#e11d48;text-decoration:none;font-weight:600;">관리자 페이지 바로가기</a> · 밤의 백과 자동 리포트
    </div>
  </div>
</body>
</html>`;

  if (preview) {
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) {
    return NextResponse.json(
      {
        ok: false,
        error: "RESEND_API_KEY 환경변수가 설정되지 않았습니다.",
        dateKey,
      },
      { status: 500 }
    );
  }

  const recipients = (process.env.REPORT_RECIPIENTS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const to = recipients.length > 0 ? recipients : DEFAULT_RECIPIENTS;

  const mailRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "noreply@bam100.xyz",
      to,
      subject,
      html,
    }),
  });

  const mailData = await mailRes.json().catch(() => ({}));
  if (!mailRes.ok) {
    console.error("Daily report email send failed:", mailData);
    return NextResponse.json(
      { ok: false, error: "메일 발송 실패", details: mailData },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, dateKey, to, resend: mailData });
}
