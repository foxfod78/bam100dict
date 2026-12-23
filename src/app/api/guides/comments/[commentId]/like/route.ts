import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { logAnalyticsEvent } from "@/lib/analytics";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  _req: Request,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인 후 좋아요를 누를 수 있습니다." }, { status: 401 });
    }

    const comment = await prisma.guideComment.findUnique({ where: { id: commentId } });
    if (!comment || !comment.isVisible) {
      return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
    }

    const existing = await prisma.guideCommentLike.findUnique({
      where: { commentId_userId: { commentId, userId: user.id } },
    });

    let liked = false;
    let likeCount = comment.likeCount;

    if (existing) {
      await prisma.$transaction([
        prisma.guideCommentLike.delete({ where: { id: existing.id } }),
        prisma.guideComment.update({
          where: { id: commentId },
          data: { likeCount: { decrement: 1 } },
        }),
      ]);
      liked = false;
      likeCount = Math.max(0, comment.likeCount - 1);
    } else {
      await prisma.$transaction([
        prisma.guideCommentLike.create({
          data: { commentId, userId: user.id },
        }),
        prisma.guideComment.update({
          where: { id: commentId },
          data: { likeCount: { increment: 1 } },
        }),
      ]);
      liked = true;
      likeCount = comment.likeCount + 1;
      await logAnalyticsEvent("GUIDE_COMMENT_LIKE", commentId);
      if (comment.authorId !== user.id) {
        void sendPushToUser(
          comment.authorId,
          {
            title: "[밤의 칼럼] 댓글이 좋아요를 받았습니다",
            body: `${user.nickname}님이 회원님의 댓글에 좋아요를 눌렀습니다: ${comment.content}`,
            url: `/guides/${comment.postId}`,
          },
          "like"
        );
      }
    }

    return NextResponse.json({ liked, likeCount });
  } catch (error) {
    console.error("Toggle guide comment like error:", error);
    return NextResponse.json({ error: "좋아요 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
