import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { attachVisitorCookie, getOrCreateStoryVisitorKey } from "@/lib/story-server";
import { logAnalyticsEvent } from "@/lib/analytics";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const { visitorKey, isNew } = await getOrCreateStoryVisitorKey();

    const post = await prisma.storyPost.findUnique({ where: { id } });
    if (!post || !post.isVisible) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const existing = user
      ? await prisma.storyPostLike.findUnique({
          where: { postId_userId: { postId: id, userId: user.id } },
        })
      : await prisma.storyPostLike.findUnique({
          where: { postId_visitorKey: { postId: id, visitorKey } },
        });

    let liked = false;
    let likeCount = post.likeCount;

    if (existing) {
      await prisma.$transaction([
        prisma.storyPostLike.delete({ where: { id: existing.id } }),
        prisma.storyPost.update({
          where: { id },
          data: { likeCount: { decrement: 1 } },
        }),
      ]);
      liked = false;
      likeCount = Math.max(0, post.likeCount - 1);
    } else {
      await prisma.$transaction([
        prisma.storyPostLike.create({
          data: {
            postId: id,
            userId: user ? user.id : null,
            visitorKey: user ? null : visitorKey,
          },
        }),
        prisma.storyPost.update({
          where: { id },
          data: { likeCount: { increment: 1 } },
        }),
      ]);
      liked = true;
      likeCount = post.likeCount + 1;
      await logAnalyticsEvent("STORY_LIKE", id);
      if (post.authorId && post.authorId !== user?.id) {
        const actorLabel = user ? user.nickname : "누군가";
        void sendPushToUser(
          post.authorId,
          {
            title: "[밤의 이야기] 좋아요를 받았습니다",
            body: `${actorLabel}님이 "${post.title}" 글에 좋아요를 눌렀습니다.`,
            url: `/stories/${post.id}`,
          },
          "like"
        );
      }
    }

    const res = NextResponse.json({ liked, likeCount });
    if (!user) attachVisitorCookie(res, visitorKey, isNew);
    return res;
  } catch (error) {
    console.error("Toggle story like error:", error);
    return NextResponse.json({ error: "좋아요 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
