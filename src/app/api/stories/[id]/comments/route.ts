import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { containsHtmlTag, isValidGuestPin, normalizePlainText } from "@/lib/story";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await context.params;
    const user = await getCurrentUser();
    const body = await req.json();

    const post = await prisma.storyPost.findUnique({ where: { id: postId } });
    if (!post || !post.isVisible) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const content = normalizePlainText(String(body.content ?? ""));
    const parentId = typeof body.parentId === "string" && body.parentId.trim() ? body.parentId.trim() : null;
    const guestPassword = typeof body.guestPassword === "string" ? body.guestPassword.trim() : "";

    if (!content || content.length > 2000) {
      return NextResponse.json(
        { error: "댓글 내용은 1자 이상 2000자 이하로 입력해주세요." },
        { status: 400 }
      );
    }
    if (containsHtmlTag(content)) {
      return NextResponse.json(
        { error: "HTML 태그는 사용할 수 없습니다. 순수 텍스트와 줄바꿈만 입력해주세요." },
        { status: 400 }
      );
    }

    let parentAuthorId: string | null = null;
    if (parentId) {
      const parent = await prisma.storyComment.findUnique({ where: { id: parentId } });
      if (!parent || parent.postId !== postId || !parent.isVisible) {
        return NextResponse.json({ error: "상위 댓글을 찾을 수 없습니다." }, { status: 404 });
      }
      if (parent.parentId !== null) {
        return NextResponse.json(
          { error: "대댓글에는 답글을 작성할 수 없습니다. (1단계 대댓글까지 지원)" },
          { status: 400 }
        );
      }
      parentAuthorId = parent.authorId;
    }

    let guestPasswordHash: string | null = null;
    if (!user) {
      if (!isValidGuestPin(guestPassword)) {
        return NextResponse.json(
          { error: "비로그인 댓글 작성 시 숫자 4자리 비밀번호를 입력해주세요." },
          { status: 400 }
        );
      }
      guestPasswordHash = await hashPassword(guestPassword);
    }

    const comment = await prisma.storyComment.create({
      data: {
        postId,
        parentId,
        authorId: user ? user.id : null,
        guestPasswordHash,
        content,
      },
      include: {
        author: {
          select: { id: true, nickname: true, level: true, titleName: true },
        },
      },
    });

    const actorLabel = user ? user.nickname : "익명의 밤손님";
    const actorId = user?.id ?? null;
    if (post.authorId && post.authorId !== actorId) {
      void sendPushToUser(
        post.authorId,
        {
          title: `[밤의 이야기] 새 댓글이 달렸습니다`,
          body: `${actorLabel}: "${post.title}" — ${content}`,
          url: `/stories/${post.id}`,
        },
        "comment"
      );
    }
    if (parentAuthorId && parentAuthorId !== actorId && parentAuthorId !== post.authorId) {
      void sendPushToUser(
        parentAuthorId,
        {
          title: `[밤의 이야기] 내 댓글에 답글이 달렸습니다`,
          body: `${actorLabel}: ${content}`,
          url: `/stories/${post.id}`,
        },
        "comment"
      );
    }

    return NextResponse.json(
      {
        comment: {
          id: comment.id,
          parentId: comment.parentId,
          content: comment.content,
          likeCount: comment.likeCount,
          createdAt: comment.createdAt,
          updatedAt: comment.updatedAt,
          isAnonymous: !comment.authorId,
          author: comment.author,
          replies: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create story comment error:", error);
    return NextResponse.json({ error: "댓글 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
