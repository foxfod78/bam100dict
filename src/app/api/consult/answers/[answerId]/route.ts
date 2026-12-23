import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ answerId: string }> }
) {
  try {
    const { answerId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const answer = await prisma.consultAnswer.findUnique({ where: { id: answerId } });
    if (!answer) {
      return NextResponse.json({ error: "답변을 찾을 수 없습니다." }, { status: 404 });
    }
    if (user.role !== "ADMIN" && user.id !== answer.authorId) {
      return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
    }

    const body = await req.json();
    const content = normalizePlainText(String(body.content ?? ""));
    if (!content || content.length > 3000 || containsHtmlTag(content)) {
      return NextResponse.json(
        { error: "답변 내용은 1자 이상 3,000자 이하로 입력해 주세요." },
        { status: 400 }
      );
    }

    const updated = await prisma.consultAnswer.update({
      where: { id: answerId },
      data: { content },
      select: { id: true, content: true, updatedAt: true },
    });

    return NextResponse.json({ answer: updated });
  } catch (error) {
    console.error("Update consult answer error:", error);
    return NextResponse.json({ error: "답변 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ answerId: string }> }
) {
  try {
    const { answerId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const answer = await prisma.consultAnswer.findUnique({ where: { id: answerId } });
    if (!answer) {
      return NextResponse.json({ error: "답변을 찾을 수 없습니다." }, { status: 404 });
    }
    if (user.role !== "ADMIN" && user.id !== answer.authorId) {
      return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
    }

    await prisma.$transaction([
      ...(answer.isAccepted
        ? [
            prisma.consultQuestion.update({
              where: { id: answer.questionId },
              data: { acceptedAnswerId: null },
            }),
          ]
        : []),
      prisma.consultAnswer.delete({ where: { id: answerId } }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete consult answer error:", error);
    return NextResponse.json({ error: "답변 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
