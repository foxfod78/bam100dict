import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { attachVisitorCookie, getOrCreateStoryVisitorKey } from "@/lib/story-server";
import { logAnalyticsEvent } from "@/lib/analytics";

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
    }

    const res = NextResponse.json({ liked, likeCount });
    if (!user) attachVisitorCookie(res, visitorKey, isNew);
    return res;
  } catch (error) {
    console.error("Toggle story like error:", error);
    return NextResponse.json({ error: "좋아요 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
