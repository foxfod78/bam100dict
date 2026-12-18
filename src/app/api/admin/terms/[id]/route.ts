import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ContentStatus } from "@prisma/client";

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
    const body = await req.json();
    const word = body.word !== undefined ? String(body.word).trim() : undefined;
    const categoryId = body.categoryId !== undefined ? String(body.categoryId).trim() : undefined;
    const summary = body.summary !== undefined ? String(body.summary).trim() : undefined;
    const description = body.description !== undefined ? String(body.description).trim() : undefined;
    const example = body.example !== undefined ? String(body.example).trim() || null : undefined;
    const status = body.status as ContentStatus | undefined;

    const term = await prisma.term.update({
      where: { id },
      data: {
        ...(word ? { word } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(summary ? { summary } : {}),
        ...(description ? { description } : {}),
        ...(example !== undefined ? { example } : {}),
        ...(status && ["PENDING", "APPROVED", "REJECTED"].includes(status) ? { status } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
        author: { select: { nickname: true } },
      },
    });

    return NextResponse.json({ term });
  } catch (error) {
    console.error("Admin update term error:", error);
    return NextResponse.json({ error: "단어 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;
  try {
    await prisma.term.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "단어 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
