import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { attachVisitorCookie, getOrCreateStoryVisitorKey } from "@/lib/story-server";
import { logAnalyticsEvent } from "@/lib/analytics";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  _req: Request,
  context: { params: Promise<{ answerId: string }> }
) {
  try {
    const { answerId } = await context.params;
    const answer = await prisma.consultAnswer.findUnique({
      where: { id: answerId },
      select: { id: true, questionId: true, authorId: true, content: true, isVisible: true, likeCount: true },
    });
    if (!answer || !answer.isVisible) {
      return NextResponse.json({ error: "답변을 찾을 수 없습니다." }, { status: 404 });
    }

    const user = await getCurrentUser();
    const { visitorKey, isNew } = await getOrCreateStoryVisitorKey();

    const existing = user
      ? await prisma.consultAnswerLike.findUnique({
          where: { answerId_userId: { answerId, userId: user.id } },
        })
      : await prisma.consultAnswerLike.findUnique({
          where: { answerId_visitorKey: { answerId, visitorKey } },
        });

    let liked = false;
    let likeCount = answer.likeCount;

    if (existing) {
      const [, updated] = await prisma.$transaction([
        prisma.consultAnswerLike.delete({ where: { id: existing.id } }),
        prisma.consultAnswer.update({
          where: { id: answerId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        }),
      ]);
      liked = false;
      likeCount = Math.max(0, updated.likeCount);
    } else {
      const [, updated] = await prisma.$transaction([
        prisma.consultAnswerLike.create({
          data: user
            ? { answerId, userId: user.id }
            : { answerId, visitorKey },
        }),
        prisma.consultAnswer.update({
          where: { id: answerId },
          data: { likeCount: { increment: 1 } },
          select: { likeCount: true },
        }),
      ]);
      liked = true;
      likeCount = updated.likeCount;
      await logAnalyticsEvent("CONSULT_ANSWER_LIKE", answerId);
      if (answer.authorId !== user?.id) {
        const actorLabel = user ? user.nickname : "누군가";
        void sendPushToUser(
          answer.authorId,
          {
            title: "[밤의 상담소] 답변이 좋아요를 받았습니다",
            body: `${actorLabel}님이 회원님의 답변에 좋아요를 눌렀습니다: ${answer.content}`,
            url: `/consult/${answer.questionId}`,
          },
          "like"
        );
      }
    }

    const res = NextResponse.json({ liked, likeCount });
    if (!user) {
      attachVisitorCookie(res, visitorKey, isNew);
    }
    return res;
  } catch (error) {
    console.error("Toggle consult answer like error:", error);
    return NextResponse.json({ error: "좋아요 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
