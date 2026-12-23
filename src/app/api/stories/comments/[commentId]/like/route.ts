import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { attachVisitorCookie, getOrCreateStoryVisitorKey } from "@/lib/story-server";
import { logAnalyticsEvent } from "@/lib/analytics";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  _req: Request,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    const user = await getCurrentUser();
    const { visitorKey, isNew } = await getOrCreateStoryVisitorKey();

    const comment = await prisma.storyComment.findUnique({ where: { id: commentId } });
    if (!comment || !comment.isVisible) {
      return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
    }

    const existing = user
      ? await prisma.storyCommentLike.findUnique({
          where: { commentId_userId: { commentId, userId: user.id } },
        })
      : await prisma.storyCommentLike.findUnique({
          where: { commentId_visitorKey: { commentId, visitorKey } },
        });

    let liked = false;
    let likeCount = comment.likeCount;

    if (existing) {
      await prisma.$transaction([
        prisma.storyCommentLike.delete({ where: { id: existing.id } }),
        prisma.storyComment.update({
          where: { id: commentId },
          data: { likeCount: { decrement: 1 } },
        }),
      ]);
      liked = false;
      likeCount = Math.max(0, comment.likeCount - 1);
    } else {
      await prisma.$transaction([
        prisma.storyCommentLike.create({
          data: {
            commentId,
            userId: user ? user.id : null,
            visitorKey: user ? null : visitorKey,
          },
        }),
        prisma.storyComment.update({
          where: { id: commentId },
          data: { likeCount: { increment: 1 } },
        }),
      ]);
      liked = true;
      likeCount = comment.likeCount + 1;
      await logAnalyticsEvent("STORY_COMMENT_LIKE", commentId);
      if (comment.authorId && comment.authorId !== user?.id) {
        const actorLabel = user ? user.nickname : "누군가";
        void sendPushToUser(
          comment.authorId,
          {
            title: "[밤의 이야기] 댓글이 좋아요를 받았습니다",
            body: `${actorLabel}님이 회원님의 댓글에 좋아요를 눌렀습니다: ${comment.content}`,
            url: `/stories/${comment.postId}`,
          },
          "like"
        );
      }
    }

    const res = NextResponse.json({ liked, likeCount });
    if (!user) attachVisitorCookie(res, visitorKey, isNew);
    return res;
  } catch (error) {
    console.error("Toggle story comment like error:", error);
    return NextResponse.json({ error: "좋아요 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
