import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";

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

    const data: { isVisible?: boolean; content?: string } = {};
    if (typeof body.isVisible === "boolean") data.isVisible = body.isVisible;
    if (typeof body.content === "string") {
      const content = normalizePlainText(body.content);
      if (!content || content.length > 2000 || containsHtmlTag(content)) {
        return NextResponse.json({ error: "유효하지 않은 댓글 내용입니다." }, { status: 400 });
      }
      data.content = content;
    }

    const updated = await prisma.guideComment.update({
      where: { id },
      data,
    });

    return NextResponse.json({ comment: updated });
  } catch (error) {
    console.error("Admin patch guide comment error:", error);
    return NextResponse.json({ error: "댓글 수정 중 오류가 발생했습니다." }, { status: 500 });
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
    await prisma.guideComment.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin delete guide comment error:", error);
    return NextResponse.json({ error: "댓글 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
