import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

    const data: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
    if (typeof body.isActive === "boolean") data.isActive = body.isActive;
    if (typeof body.storiesWrite === "boolean") data.storiesWrite = body.storiesWrite;
    if (typeof body.storiesComment === "boolean") data.storiesComment = body.storiesComment;
    if (body.storiesDailyLimit !== undefined)
      data.storiesDailyLimit = Math.max(0, Math.min(50, Number(body.storiesDailyLimit)));
    if (typeof body.guidesWrite === "boolean") data.guidesWrite = body.guidesWrite;
    if (typeof body.guidesComment === "boolean") data.guidesComment = body.guidesComment;
    if (body.guidesDailyLimit !== undefined)
      data.guidesDailyLimit = Math.max(0, Math.min(20, Number(body.guidesDailyLimit)));
    if (typeof body.termsComment === "boolean") data.termsComment = body.termsComment;
    if (body.termsDailyLimit !== undefined)
      data.termsDailyLimit = Math.max(0, Math.min(50, Number(body.termsDailyLimit)));
    if (Array.isArray(body.accountIds)) data.accountIds = body.accountIds;
    if (body.startAt) data.startAt = new Date(body.startAt);
    if (body.endAt) data.endAt = new Date(body.endAt);

    const schedule = await prisma.botSchedule.update({
      where: { id },
      data,
    });

    return NextResponse.json({ schedule });
  } catch (error) {
    console.error("Update bot schedule error:", error);
    return NextResponse.json({ error: "봇 스케줄 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    await prisma.botSchedule.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete bot schedule error:", error);
    return NextResponse.json({ error: "봇 스케줄 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
