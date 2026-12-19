import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyPassword } from "@/lib/auth";
import { containsHtmlTag, isValidGuestPin, normalizePlainText } from "@/lib/story";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    const user = await getCurrentUser();
    const body = await req.json();

    const comment = await prisma.storyComment.findUnique({ where: { id: commentId } });
    if (!comment) {
      return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
    }

    const isAdmin = user?.role === "ADMIN";
    if (comment.authorId) {
      if (!isAdmin && user?.id !== comment.authorId) {
        return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
      }
    } else if (!isAdmin) {
      const guestPassword =
        typeof body.guestPassword === "string" ? body.guestPassword.trim() : "";
      if (!isValidGuestPin(guestPassword) || !comment.guestPasswordHash) {
        return NextResponse.json(
          { error: "작성 시 입력한 4자리 비밀번호를 입력해주세요." },
          { status: 403 }
        );
      }
      const ok = await verifyPassword(guestPassword, comment.guestPasswordHash);
      if (!ok) {
        return NextResponse.json({ error: "비밀번호가 일치하지 않습니다." }, { status: 403 });
      }
    }

    if (body.verifyOnly === true) {
      return NextResponse.json({ ok: true });
    }

    const content = normalizePlainText(String(body.content ?? ""));
    if (!content || content.length > 2000) {
      return NextResponse.json(
        { error: "댓글 내용은 1자 이상 2000자 이하로 입력해주세요." },
        { status: 400 }
      );
    }
    if (containsHtmlTag(content)) {
      return NextResponse.json(
        { error: "HTML 태그는 사용할 수 없습니다." },
        { status: 400 }
      );
    }

    const updated = await prisma.storyComment.update({
      where: { id: commentId },
      data: { content },
      select: { id: true, content: true, updatedAt: true },
    });

    return NextResponse.json({ comment: updated });
  } catch (error) {
    console.error("Update story comment error:", error);
    return NextResponse.json({ error: "댓글 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    const user = await getCurrentUser();
    const comment = await prisma.storyComment.findUnique({ where: { id: commentId } });
    if (!comment) {
      return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
    }

    const isAdmin = user?.role === "ADMIN";
    if (comment.authorId) {
      if (!isAdmin && user?.id !== comment.authorId) {
        return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
      }
    } else if (!isAdmin) {
      const body = await req.json().catch(() => ({}));
      const guestPassword =
        typeof body.guestPassword === "string" ? body.guestPassword.trim() : "";
      if (!isValidGuestPin(guestPassword) || !comment.guestPasswordHash) {
        return NextResponse.json(
          { error: "작성 시 입력한 4자리 비밀번호를 입력해주세요." },
          { status: 403 }
        );
      }
      const ok = await verifyPassword(guestPassword, comment.guestPasswordHash);
      if (!ok) {
        return NextResponse.json({ error: "비밀번호가 일치하지 않습니다." }, { status: 403 });
      }
    }

    await prisma.storyComment.delete({ where: { id: commentId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete story comment error:", error);
    return NextResponse.json({ error: "댓글 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
