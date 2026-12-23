import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "밤의 칼럼 댓글은 로그인 후 작성할 수 있습니다." },
        { status: 401 }
      );
    }

    const post = await prisma.guidePost.findUnique({ where: { id: postId } });
    if (!post || !post.isVisible) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const body = await req.json();
    const content = normalizePlainText(String(body.content ?? ""));
    const parentId =
      typeof body.parentId === "string" && body.parentId.trim() ? body.parentId.trim() : null;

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
      const parent = await prisma.guideComment.findUnique({ where: { id: parentId } });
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

    const comment = await prisma.guideComment.create({
      data: {
        postId,
        parentId,
        authorId: user.id,
        content,
      },
      include: {
        author: {
          select: { id: true, nickname: true, level: true, titleName: true },
        },
      },
    });

    if (post.authorId !== user.id) {
      void sendPushToUser(
        post.authorId,
        {
          title: "[밤의 칼럼] 새 댓글이 달렸습니다",
          body: `${user.nickname}: "${post.title}" — ${content}`,
          url: `/guides/${post.id}`,
        },
        "comment"
      );
    }
    if (parentAuthorId && parentAuthorId !== user.id && parentAuthorId !== post.authorId) {
      void sendPushToUser(
        parentAuthorId,
        {
          title: "[밤의 칼럼] 내 댓글에 답글이 달렸습니다",
          body: `${user.nickname}: ${content}`,
          url: `/guides/${post.id}`,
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
          author: comment.author,
          replies: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create guide comment error:", error);
    return NextResponse.json({ error: "댓글 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
