import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { runBotSchedules } from "@/lib/bot-runner";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const scheduleId = typeof body.scheduleId === "string" ? body.scheduleId : undefined;
    const results = await runBotSchedules({ scheduleId, force: Boolean(body.force) });
    return NextResponse.json({ results });
  } catch (error) {
    console.error("Manual bot run error:", error);
    return NextResponse.json({ error: "봇 실행 중 오류가 발생했습니다." }, { status: 500 });
  }
}
