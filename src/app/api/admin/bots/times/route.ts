import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getScheduleTimes, saveScheduleTimes } from "@/lib/bot-times";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const scheduleId = (searchParams.get("scheduleId") || "").trim();
  if (!scheduleId) {
    return NextResponse.json({ error: "scheduleId가 필요합니다." }, { status: 400 });
  }
  const times = await getScheduleTimes(scheduleId);
  return NextResponse.json({ scheduleId, times });
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const scheduleId = String(body.scheduleId ?? "").trim();
    const rawTimes = Array.isArray(body.times) ? body.times : [];
    if (!scheduleId) {
      return NextResponse.json({ error: "scheduleId가 필요합니다." }, { status: 400 });
    }
    const times = await saveScheduleTimes(scheduleId, rawTimes);
    return NextResponse.json({ ok: true, scheduleId, times });
  } catch (error) {
    console.error("Save bot schedule times error:", error);
    return NextResponse.json(
      { error: "활동 시간 저장 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
