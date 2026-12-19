import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const comment = await prisma.guideComment.findUnique({ where: { id: commentId } });
    if (!comment) {
      return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
    }

    if (user.role !== "ADMIN" && user.id !== comment.authorId) {
      return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
    }

    const body = await req.json();
    const content = normalizePlainText(String(body.content ?? ""));
    if (!content || content.length > 2000) {
      return NextResponse.json(
        { error: "댓글 내용은 1자 이상 2000자 이하로 입력해주세요." },
        { status: 400 }
      );
    }
    if (containsHtmlTag(content)) {
      return NextResponse.json({ error: "HTML 태그는 사용할 수 없습니다." }, { status: 400 });
    }

    const updated = await prisma.guideComment.update({
      where: { id: commentId },
      data: { content },
      select: { id: true, content: true, updatedAt: true },
    });

    return NextResponse.json({ comment: updated });
  } catch (error) {
    console.error("Update guide comment error:", error);
    return NextResponse.json({ error: "댓글 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const comment = await prisma.guideComment.findUnique({ where: { id: commentId } });
    if (!comment) {
      return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
    }

    if (user.role !== "ADMIN" && user.id !== comment.authorId) {
      return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
    }

    await prisma.guideComment.delete({ where: { id: commentId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete guide comment error:", error);
    return NextResponse.json({ error: "댓글 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
