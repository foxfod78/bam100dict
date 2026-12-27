import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getBotProfileLogs, runBotProfiles } from "@/lib/bot-profiles";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const botId = typeof body.botId === "string" && body.botId.trim() ? body.botId.trim() : undefined;
    const results = await runBotProfiles({ botId, force: true });
    const logs = await getBotProfileLogs();
    return NextResponse.json({ ok: true, results, logs });
  } catch (error) {
    console.error("Run bot profiles error:", error);
    return NextResponse.json({ error: "봇 실행 중 오류가 발생했습니다." }, { status: 500 });
  }
}
