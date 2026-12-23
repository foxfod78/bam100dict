import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { awardUserXp, CONSULT_XP } from "@/lib/consult";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "답변은 로그인 후 작성할 수 있습니다." },
        { status: 401 }
      );
    }

    const question = await prisma.consultQuestion.findUnique({
      where: { id },
      select: { id: true, title: true, authorId: true, isVisible: true },
    });
    if (!question || !question.isVisible) {
      return NextResponse.json({ error: "질문을 찾을 수 없습니다." }, { status: 404 });
    }

    const body = await req.json();
    const content = normalizePlainText(String(body.content ?? ""));
    const parentId =
      typeof body.parentId === "string" && body.parentId.trim() ? body.parentId.trim() : null;

    if (!content || content.length > 3000 || containsHtmlTag(content)) {
      return NextResponse.json(
        { error: "답변 내용은 1자 이상 3,000자 이하로 입력해 주세요. (HTML 태그 불가)" },
        { status: 400 }
      );
    }

    let parentAuthorId: string | null = null;
    if (parentId) {
      const parent = await prisma.consultAnswer.findUnique({
        where: { id: parentId },
        select: { id: true, questionId: true, parentId: true, authorId: true },
      });
      if (!parent || parent.questionId !== id || parent.parentId !== null) {
        return NextResponse.json({ error: "유효하지 않은 답변 대상입니다." }, { status: 400 });
      }
      parentAuthorId = parent.authorId;
    }

    const answer = await prisma.consultAnswer.create({
      data: {
        questionId: id,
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

    if (!parentId) {
      await awardUserXp(user.id, CONSULT_XP.ANSWER, "밤의 상담소 답변 등록");
    }

    if (question.authorId !== user.id) {
      void sendPushToUser(
        question.authorId,
        {
          title: parentId
            ? "[밤의 상담소] 질문에 새 댓글이 달렸습니다"
            : "[밤의 상담소] 새 답변이 등록되었습니다",
          body: `${user.nickname}: "${question.title}" — ${content}`,
          url: `/consult/${question.id}`,
        },
        "comment"
      );
    }
    if (parentAuthorId && parentAuthorId !== user.id && parentAuthorId !== question.authorId) {
      void sendPushToUser(
        parentAuthorId,
        {
          title: "[밤의 상담소] 내 답변에 댓글이 달렸습니다",
          body: `${user.nickname}: ${content}`,
          url: `/consult/${question.id}`,
        },
        "comment"
      );
    }

    return NextResponse.json(
      {
        answer: {
          id: answer.id,
          parentId: answer.parentId,
          content: answer.content,
          isAccepted: answer.isAccepted,
          likeCount: answer.likeCount,
          createdAt: answer.createdAt.toISOString(),
          updatedAt: answer.updatedAt.toISOString(),
          author: answer.author,
          replies: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create consult answer error:", error);
    return NextResponse.json({ error: "답변 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
