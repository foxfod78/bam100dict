import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getBotProfileLogs,
  getBotProfilesConfig,
  saveBotProfilesConfig,
} from "@/lib/bot-profiles";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const [config, logs] = await Promise.all([
    getBotProfilesConfig(),
    getBotProfileLogs(),
  ]);
  return NextResponse.json({ config, logs });
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const config = await saveBotProfilesConfig(body);
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    console.error("Save bot profiles error:", error);
    return NextResponse.json({ error: "봇 설정 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
