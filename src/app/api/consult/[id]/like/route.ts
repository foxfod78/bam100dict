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
    const question = await prisma.consultQuestion.findUnique({
      where: { id },
      select: { id: true, isVisible: true, likeCount: true },
    });
    if (!question || !question.isVisible) {
      return NextResponse.json({ error: "질문을 찾을 수 없습니다." }, { status: 404 });
    }

    const user = await getCurrentUser();
    const { visitorKey, isNew } = await getOrCreateStoryVisitorKey();

    const existing = user
      ? await prisma.consultQuestionLike.findUnique({
          where: { questionId_userId: { questionId: id, userId: user.id } },
        })
      : await prisma.consultQuestionLike.findUnique({
          where: { questionId_visitorKey: { questionId: id, visitorKey } },
        });

    let liked = false;
    let likeCount = question.likeCount;

    if (existing) {
      const [, updated] = await prisma.$transaction([
        prisma.consultQuestionLike.delete({ where: { id: existing.id } }),
        prisma.consultQuestion.update({
          where: { id },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        }),
      ]);
      liked = false;
      likeCount = Math.max(0, updated.likeCount);
    } else {
      const [, updated] = await prisma.$transaction([
        prisma.consultQuestionLike.create({
          data: user
            ? { questionId: id, userId: user.id }
            : { questionId: id, visitorKey },
        }),
        prisma.consultQuestion.update({
          where: { id },
          data: { likeCount: { increment: 1 } },
          select: { likeCount: true },
        }),
      ]);
      liked = true;
      likeCount = updated.likeCount;
      await logAnalyticsEvent("CONSULT_LIKE", id);
    }

    const res = NextResponse.json({ liked, likeCount });
    if (!user) {
      attachVisitorCookie(res, visitorKey, isNew);
    }
    return res;
  } catch (error) {
    console.error("Toggle consult question like error:", error);
    return NextResponse.json({ error: "좋아요 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
