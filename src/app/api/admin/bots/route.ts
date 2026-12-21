import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const [schedules, accounts, logs] = await Promise.all([
    prisma.botSchedule.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ role: "desc" }, { level: "desc" }],
      select: { id: true, nickname: true, email: true, role: true, level: true, titleName: true },
    }),
    prisma.botExecutionLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return NextResponse.json({ schedules, accounts, logs });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name ?? "기본 활동 봇").trim() || "기본 활동 봇";
    const startAt = body.startAt ? new Date(body.startAt) : new Date();
    const endAt = body.endAt
      ? new Date(body.endAt)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      return NextResponse.json({ error: "유효한 활동 기간을 입력해주세요." }, { status: 400 });
    }
    if (endAt <= startAt) {
      return NextResponse.json(
        { error: "종료 일시는 시작 일시보다 나중이어야 합니다." },
        { status: 400 }
      );
    }

    const accountIds = Array.isArray(body.accountIds)
      ? body.accountIds.filter((id: unknown) => typeof id === "string" && id.trim())
      : [];

    if (accountIds.length === 0) {
      return NextResponse.json(
        { error: "활동할 계정을 최소 1개 이상 선택해주세요." },
        { status: 400 }
      );
    }

    const schedule = await prisma.botSchedule.create({
      data: {
        name,
        isActive: body.isActive !== false,
        storiesWrite: Boolean(body.storiesWrite),
        storiesComment: Boolean(body.storiesComment),
        storiesDailyLimit: Math.max(0, Math.min(50, Number(body.storiesDailyLimit ?? 0))),
        guidesWrite: Boolean(body.guidesWrite),
        guidesComment: Boolean(body.guidesComment),
        guidesDailyLimit: Math.max(0, Math.min(20, Number(body.guidesDailyLimit ?? 0))),
        termsComment: Boolean(body.termsComment),
        termsDailyLimit: Math.max(0, Math.min(50, Number(body.termsDailyLimit ?? 0))),
        accountIds,
        startAt,
        endAt,
      },
    });

    return NextResponse.json({ schedule }, { status: 201 });
  } catch (error) {
    console.error("Create bot schedule error:", error);
    return NextResponse.json({ error: "봇 스케줄 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
