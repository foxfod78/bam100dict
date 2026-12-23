import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildDailyReportData } from "@/lib/daily-report";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date") || undefined;
  const report = await buildDailyReportData(dateParam);
  return NextResponse.json({ report });
}
