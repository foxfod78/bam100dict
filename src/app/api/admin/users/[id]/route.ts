import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateLevel, getTitleByXp } from "@/lib/gamification";
import { Role, UserStatus } from "@prisma/client";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const nickname = body.nickname !== undefined ? String(body.nickname).trim() : undefined;
    const role = body.role as Role | undefined;
    const status = body.status as UserStatus | undefined;
    const xp = body.xp !== undefined ? Number(body.xp) : undefined;

    if (id === admin.id && (role === "USER" || status === "SUSPENDED")) {
      return NextResponse.json(
        { error: "현재 로그인한 본인 관리자 계정은 강등하거나 정지할 수 없습니다." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "회원을 찾을 수 없습니다." }, { status: 404 });
    }

    const nextXp = xp !== undefined && Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : existing.xp;
    const nextLevel = calculateLevel(nextXp, existing.approvedTermCount);
    const nextTitle = getTitleByXp(nextXp).name;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(nickname ? { nickname } : {}),
        ...(role && ["USER", "ADMIN"].includes(role) ? { role } : {}),
        ...(status && ["ACTIVE", "SUSPENDED"].includes(status) ? { status } : {}),
        xp: nextXp,
        level: nextLevel,
        titleName: nextTitle,
      },
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        status: true,
        xp: true,
        level: true,
        approvedTermCount: true,
        titleName: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json({ error: "회원 정보 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;
  if (id === admin.id) {
    return NextResponse.json({ error: "본인 관리자 계정은 삭제할 수 없습니다." }, { status: 400 });
  }

  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin delete user error:", error);
    return NextResponse.json(
      { error: "작성된 글이 있는 회원은 삭제 대신 정지 처리를 권장합니다." },
      { status: 400 }
    );
  }
}
