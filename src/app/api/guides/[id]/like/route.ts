import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { logAnalyticsEvent } from "@/lib/analytics";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인 후 좋아요를 누를 수 있습니다." }, { status: 401 });
    }

    const post = await prisma.guidePost.findUnique({ where: { id } });
    if (!post || !post.isVisible) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const existing = await prisma.guidePostLike.findUnique({
      where: { postId_userId: { postId: id, userId: user.id } },
    });

    let liked = false;
    let likeCount = post.likeCount;

    if (existing) {
      await prisma.$transaction([
        prisma.guidePostLike.delete({ where: { id: existing.id } }),
        prisma.guidePost.update({
          where: { id },
          data: { likeCount: { decrement: 1 } },
        }),
      ]);
      liked = false;
      likeCount = Math.max(0, post.likeCount - 1);
    } else {
      await prisma.$transaction([
        prisma.guidePostLike.create({
          data: { postId: id, userId: user.id },
        }),
        prisma.guidePost.update({
          where: { id },
          data: { likeCount: { increment: 1 } },
        }),
      ]);
      liked = true;
      likeCount = post.likeCount + 1;
      await logAnalyticsEvent("GUIDE_LIKE", id);
      if (post.authorId !== user.id) {
        void sendPushToUser(
          post.authorId,
          {
            title: "[밤의 칼럼] 좋아요를 받았습니다",
            body: `${user.nickname}님이 "${post.title}" 칼럼에 좋아요를 눌렀습니다.`,
            url: `/guides/${post.id}`,
          },
          "like"
        );
      }
    }

    return NextResponse.json({ liked, likeCount });
  } catch (error) {
    console.error("Toggle guide like error:", error);
    return NextResponse.json({ error: "좋아요 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
