import { NextResponse } from "next/server";
import { buildDailyReportData, renderDailyReportHtml } from "@/lib/daily-report";

export const dynamic = "force-dynamic";

const DEFAULT_RECIPIENTS = ["foxfod@gmail.com", "zuke@daum.net", "biz@bam100.xyz"];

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

  const dateParam = searchParams.get("date") || undefined;
  const preview = searchParams.get("preview") === "1";

  const data = await buildDailyReportData(dateParam);
  const html = renderDailyReportHtml(data);

  if (preview) {
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) {
    return NextResponse.json(
      { ok: false, error: "RESEND_API_KEY 환경변수가 설정되지 않았습니다.", dateKey: data.dateKey },
      { status: 500 }
    );
  }

  const recipients = (process.env.REPORT_RECIPIENTS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const to = recipients.length > 0 ? recipients : DEFAULT_RECIPIENTS;

  const subject = `[밤의 백과] ${data.dateKey} 일일 성과 리포트`;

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

  return NextResponse.json({ ok: true, dateKey: data.dateKey, to, resend: mailData });
}
