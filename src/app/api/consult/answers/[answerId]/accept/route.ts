import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { awardUserXp, CONSULT_XP } from "@/lib/consult";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  _req: Request,
  context: { params: Promise<{ answerId: string }> }
) {
  try {
    const { answerId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const answer = await prisma.consultAnswer.findUnique({
      where: { id: answerId },
      include: {
        question: {
          select: { id: true, title: true, authorId: true, acceptedAnswerId: true },
        },
      },
    });

    if (!answer || answer.parentId !== null || !answer.isVisible) {
      return NextResponse.json({ error: "채택할 수 없는 답변입니다." }, { status: 404 });
    }

    if (user.role !== "ADMIN" && user.id !== answer.question.authorId) {
      return NextResponse.json(
        { error: "질문 작성자 본인만 답변을 채택할 수 있습니다." },
        { status: 403 }
      );
    }

    if (answer.question.acceptedAnswerId === answer.id) {
      return NextResponse.json({ error: "이미 채택된 답변입니다." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.consultAnswer.updateMany({
        where: { questionId: answer.questionId, isAccepted: true },
        data: { isAccepted: false },
      }),
      prisma.consultAnswer.update({
        where: { id: answer.id },
        data: { isAccepted: true },
      }),
      prisma.consultQuestion.update({
        where: { id: answer.questionId },
        data: { acceptedAnswerId: answer.id, acceptedAt: new Date() },
      }),
    ]);

    if (answer.authorId !== answer.question.authorId) {
      await awardUserXp(answer.authorId, CONSULT_XP.ACCEPTED, "밤의 상담소 답변 채택");
      void sendPushToUser(
        answer.authorId,
        {
          title: "[밤의 상담소] 내 답변이 채택되었습니다!",
          body: `"${answer.question.title}" 질문에서 채택되어 +${CONSULT_XP.ACCEPTED} XP를 받았습니다.`,
          url: `/consult/${answer.question.id}`,
        },
        "comment"
      );
    }

    return NextResponse.json({ ok: true, acceptedAnswerId: answer.id });
  } catch (error) {
    console.error("Accept consult answer error:", error);
    return NextResponse.json({ error: "답변 채택 중 오류가 발생했습니다." }, { status: 500 });
  }
}
