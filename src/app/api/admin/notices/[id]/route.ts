import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeGuideHtml, stripHtmlToText } from "@/lib/html";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const sanitizedContent =
    body.content !== undefined ? sanitizeGuideHtml(String(body.content)) : undefined;
  if (sanitizedContent !== undefined && !stripHtmlToText(sanitizedContent)) {
    return NextResponse.json({ error: "내용을 입력해 주세요." }, { status: 400 });
  }

  const updated = await prisma.notice.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(sanitizedContent !== undefined ? { content: sanitizedContent } : {}),
      ...(body.isPinned !== undefined ? { isPinned: Boolean(body.isPinned) } : {}),
      ...(body.isVisible !== undefined ? { isVisible: Boolean(body.isVisible) } : {}),
    },
    include: { author: { select: { nickname: true } } },
  });

  return NextResponse.json({ notice: updated });
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;
  await prisma.notice.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
