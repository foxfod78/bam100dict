import { prisma } from "./prisma";
import { getKstYesterdayRange } from "./analytics";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bam100.xyz";

export function isValidDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function getKstRangeForDateKey(dateKey: string): {
  dateKey: string;
  startUtc: Date;
  endUtc: Date;
} {
  if (!isValidDateKey(dateKey)) {
    return getKstYesterdayRange(new Date());
  }
  const [y, m, d] = dateKey.split("-").map(Number);
  const kstStart = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
  const kstEnd = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));
  return {
    dateKey,
    startUtc: new Date(kstStart.getTime() - 9 * 60 * 60 * 1000),
    endUtc: new Date(kstEnd.getTime() - 9 * 60 * 60 * 1000),
  };
}

export interface DailyReportLinkItem {
  id: string;
  title: string;
  url: string;
}

export interface DailyReportInquiryItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  content: string;
}

export interface DailyReportData {
  dateKey: string;
  visits: {
    total: number;
    day: number;
    newVisitors: number;
  };
  members: {
    total: number;
    newOnDay: number;
  };
  usage: {
    terms: { views: number; comments: number; likes: number; commentLikes: number | null };
    stories: { views: number; comments: number; likes: number; commentLikes: number };
    guides: { views: number; comments: number; likes: number; commentLikes: number };
    consult: { views: number; comments: number; likes: number; commentLikes: number };
  };
  newContent: {
    stories: DailyReportLinkItem[];
    guides: DailyReportLinkItem[];
    consult: DailyReportLinkItem[];
    terms: DailyReportLinkItem[];
  };
  dictionary: {
    searches: number;
    newTermsCount: number;
    pendingTermsCount: number;
  };
  quiz: {
    starts: number;
    completed: number;
    shares: number;
  };
  shopping: {
    views: number;
    clicks: number;
  };
  consult: {
    totalQuestions: number;
    totalSolved: number;
    newQuestions: number;
    answers: number;
    solvedOnDay: number;
  };
  inquiries: DailyReportInquiryItem[];
}

export async function buildDailyReportData(dateKeyParam?: string): Promise<DailyReportData> {
  const { dateKey, startUtc, endUtc } = dateKeyParam
    ? getKstRangeForDateKey(dateKeyParam)
    : getKstYesterdayRange(new Date());
  const dateFilter = { gte: startUtc, lte: endUtc };

  const [
    totalVisitsAgg,
    dayVisitRow,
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
    consultSolvedOnDay,
    quizCompleted,
    newInquiries,
    totalMembers,
    newMembersOnDay,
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
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: dateFilter } }),
  ]);

  const ev = new Map(analyticsGroups.map((g) => [g.eventType, g._count.eventType]));

  return {
    dateKey,
    visits: {
      total: totalVisitsAgg._sum.count ?? 0,
      day: dayVisitRow?.count ?? 0,
      newVisitors: ev.get("NEW_VISIT") ?? 0,
    },
    members: {
      total: totalMembers,
      newOnDay: newMembersOnDay,
    },
    usage: {
      terms: {
        views: termViews,
        comments: termComments,
        likes: termLikes,
        commentLikes: null,
      },
      stories: {
        views: ev.get("STORY_VIEW") ?? 0,
        comments: storyComments,
        likes: ev.get("STORY_LIKE") ?? 0,
        commentLikes: ev.get("STORY_COMMENT_LIKE") ?? 0,
      },
      guides: {
        views: ev.get("GUIDE_VIEW") ?? 0,
        comments: guideComments,
        likes: ev.get("GUIDE_LIKE") ?? 0,
        commentLikes: ev.get("GUIDE_COMMENT_LIKE") ?? 0,
      },
      consult: {
        views: ev.get("CONSULT_VIEW") ?? 0,
        comments: consultAnswers,
        likes: ev.get("CONSULT_LIKE") ?? 0,
        commentLikes: ev.get("CONSULT_ANSWER_LIKE") ?? 0,
      },
    },
    newContent: {
      stories: newStories.map((s) => ({
        id: s.id,
        title: s.title,
        url: `${SITE_URL}/stories/${s.id}`,
      })),
      guides: newGuides.map((g) => ({
        id: g.id,
        title: g.title,
        url: `${SITE_URL}/guides/${g.id}`,
      })),
      consult: newConsultQuestions.map((q) => ({
        id: q.id,
        title: q.title,
        url: `${SITE_URL}/consult/${q.id}`,
      })),
      terms: newTerms.map((t) => ({
        id: t.id,
        title: t.word,
        url: `${SITE_URL}/terms/${t.id}`,
      })),
    },
    dictionary: {
      searches: termSearches,
      newTermsCount: newTerms.length,
      pendingTermsCount,
    },
    quiz: {
      starts: ev.get("QUIZ_START") ?? 0,
      completed: quizCompleted,
      shares: ev.get("SHARE") ?? 0,
    },
    shopping: {
      views: ev.get("SHOPPING_VIEW") ?? 0,
      clicks: ev.get("SHOPPING_CLICK") ?? 0,
    },
    consult: {
      totalQuestions: totalConsultQuestions,
      totalSolved: totalConsultSolved,
      newQuestions: newConsultQuestions.length,
      answers: consultAnswers,
      solvedOnDay: consultSolvedOnDay,
    },
    inquiries: newInquiries,
  };
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function listHtml(items: DailyReportLinkItem[], emptyLabel = "신규 등록 없음"): string {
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

export function renderDailyReportHtml(data: DailyReportData): string {
  return `<!doctype html>
<html lang="ko">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#18181b;">
  <div style="max-width:680px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="background:#0b0c10;color:#ffffff;padding:20px 24px;">
      <h1 style="margin:0;font-size:20px;">📊 밤의 백과 일일 성과 리포트</h1>
      <p style="margin:6px 0 0;font-size:13px;color:#a1a1aa;">수집 기간: ${data.dateKey} 00:00:00 ~ 23:59:59 (KST)</p>
    </div>

    <div style="padding:24px;font-size:14px;line-height:1.6;">
      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">1. 방문 · 회원</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:6px 0;">누적 방문수</td><td style="text-align:right;font-weight:700;">${data.visits.total.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 0;">해당일 방문수</td><td style="text-align:right;font-weight:700;">${data.visits.day.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 0;">해당일 신규 방문수</td><td style="text-align:right;font-weight:700;">${data.visits.newVisitors.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 0;border-top:1px dashed #e4e4e7;">총 회원수</td><td style="text-align:right;font-weight:700;border-top:1px dashed #e4e4e7;">${data.members.total.toLocaleString()}명</td></tr>
        <tr><td style="padding:6px 0;">해당일 신규 가입 회원수</td><td style="text-align:right;font-weight:700;color:#059669;">+${data.members.newOnDay.toLocaleString()}명</td></tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">2. 콘텐츠 이용</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr style="background:#fafafa;color:#52525b;">
          <th style="text-align:left;padding:6px 8px;">게시판</th>
          <th style="text-align:right;padding:6px 8px;">조회수</th>
          <th style="text-align:right;padding:6px 8px;">댓글/답변</th>
          <th style="text-align:right;padding:6px 8px;">좋아요 (글/댓글)</th>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">용어 사전</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.terms.views}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.terms.comments}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.terms.likes} / -</td>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">밤의 이야기</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.stories.views}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.stories.comments}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.stories.likes} / ${data.usage.stories.commentLikes}</td>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">밤의 칼럼</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.guides.views}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.guides.comments}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.guides.likes} / ${data.usage.guides.commentLikes}</td>
        </tr>
        <tr>
          <td style="padding:6px 8px;border-top:1px solid #f4f4f5;">밤의 상담소</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.consult.views}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.consult.comments}</td>
          <td style="text-align:right;padding:6px 8px;border-top:1px solid #f4f4f5;">${data.usage.consult.likes} / ${data.usage.consult.commentLikes}</td>
        </tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">3. 콘텐츠 등록 (Antigravity 생성분 제외)</h2>
      <div style="margin-bottom:14px;">
        <strong>밤의 이야기 신규 (${data.newContent.stories.length}건)</strong>
        ${listHtml(data.newContent.stories)}
      </div>
      <div style="margin-bottom:14px;">
        <strong>밤의 칼럼 신규 (${data.newContent.guides.length}건)</strong>
        ${listHtml(data.newContent.guides)}
      </div>
      <div style="margin-bottom:20px;">
        <strong>밤의 상담소 신규 (${data.newContent.consult.length}건)</strong>
        ${listHtml(data.newContent.consult)}
      </div>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">4. 용어사전</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:10px;">
        <tr><td style="padding:5px 0;">검색 수</td><td style="text-align:right;font-weight:700;">${data.dictionary.searches}</td></tr>
        <tr><td style="padding:5px 0;">신규 용어 등록 수 (시드 제외)</td><td style="text-align:right;font-weight:700;">${data.dictionary.newTermsCount}</td></tr>
        <tr><td style="padding:5px 0;">현재 승인 대기 수</td><td style="text-align:right;font-weight:700;">${data.dictionary.pendingTermsCount}</td></tr>
      </table>
      ${listHtml(data.newContent.terms, "신규 용어 없음")}

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">5. 밤의 퀴즈</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:5px 0;">퀴즈 참여(시작) 수</td><td style="text-align:right;font-weight:700;">${data.quiz.starts}</td></tr>
        <tr><td style="padding:5px 0;">퀴즈 완료 수</td><td style="text-align:right;font-weight:700;">${data.quiz.completed}</td></tr>
        <tr><td style="padding:5px 0;">공유 수 (전체)</td><td style="text-align:right;font-weight:700;">${data.quiz.shares}</td></tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">5-1. 밤의 쇼핑</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:5px 0;">페이지 조회수</td><td style="text-align:right;font-weight:700;">${data.shopping.views}</td></tr>
        <tr><td style="padding:5px 0;">상품 클릭수</td><td style="text-align:right;font-weight:700;color:#e11d48;">${data.shopping.clicks}</td></tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">6. 밤의 상담소</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:5px 0;">누적 질문 수 / 해결 수</td><td style="text-align:right;font-weight:700;">${data.consult.totalQuestions} / ${data.consult.totalSolved}</td></tr>
        <tr><td style="padding:5px 0;">신규 질문 수</td><td style="text-align:right;font-weight:700;">${data.consult.newQuestions}</td></tr>
        <tr><td style="padding:5px 0;">답변(댓글) 수</td><td style="text-align:right;font-weight:700;">${data.consult.answers}</td></tr>
        <tr><td style="padding:5px 0;">해결(채택) 수</td><td style="text-align:right;font-weight:700;">${data.consult.solvedOnDay}</td></tr>
      </table>

      <h2 style="margin:0 0 8px;font-size:15px;border-bottom:2px solid #f4f4f5;padding-bottom:6px;">7. 문의하기 (${data.inquiries.length}건)</h2>
      ${
        data.inquiries.length === 0
          ? `<p style="margin:6px 0 0;color:#71717a;font-size:13px;">신규 문의가 없습니다.</p>`
          : data.inquiries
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
      <a href="${SITE_URL}/admin/reports" style="color:#e11d48;text-decoration:none;font-weight:600;">관리자 일일 리포트 보기</a> · 밤의 백과 자동 리포트
    </div>
  </div>
</body>
</html>`;
}
