import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { PolicyStatus } from "@prisma/client";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.policyDocument.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "해당 약관을 찾을 수 없습니다." }, { status: 404 });
    }

    const body = await req.json();
    const nextStatus = body.status as PolicyStatus | undefined;
    const title = body.title !== undefined ? String(body.title).trim() : undefined;
    const content = body.content !== undefined ? String(body.content).trim() : undefined;
    const version = body.version !== undefined ? String(body.version).trim() : undefined;

    if (nextStatus && !["DRAFT", "PUBLISHED", "HIDDEN"].includes(nextStatus)) {
      return NextResponse.json({ error: "올바르지 않은 상태 값입니다." }, { status: 400 });
    }

    const updated = await prisma.policyDocument.update({
      where: { id },
      data: {
        ...(title ? { title } : {}),
        ...(content ? { content } : {}),
        ...(version ? { version } : {}),
        ...(nextStatus ? { status: nextStatus } : {}),
        ...(nextStatus === "PUBLISHED" && !existing.publishedAt ? { publishedAt: new Date() } : {}),
      },
    });

    return NextResponse.json({ policy: updated });
  } catch (error) {
    console.error("Admin update policy error:", error);
    return NextResponse.json({ error: "약관 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;

  try {
    await prisma.policyDocument.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "약관 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
