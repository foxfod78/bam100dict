import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { isValidConsultCategory } from "@/lib/consult";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const question = await prisma.consultQuestion.findUnique({ where: { id } });
    if (!question) {
      return NextResponse.json({ error: "질문을 찾을 수 없습니다." }, { status: 404 });
    }
    if (user.role !== "ADMIN" && user.id !== question.authorId) {
      return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
    }

    const body = await req.json();
    const category =
      body.category !== undefined ? String(body.category).trim() : question.category;
    const title = normalizePlainText(String(body.title ?? question.title));
    const content = normalizePlainText(String(body.content ?? question.content));
    const rawNick =
      body.displayNickname !== undefined
        ? normalizePlainText(String(body.displayNickname)).trim()
        : question.displayNickname;
    const displayNickname = rawNick || question.displayNickname;

    if (!isValidConsultCategory(category)) {
      return NextResponse.json({ error: "올바른 카테고리를 선택해 주세요." }, { status: 400 });
    }
    if (!displayNickname || displayNickname.length > 20 || containsHtmlTag(displayNickname)) {
      return NextResponse.json({ error: "표시 닉네임은 1~20자로 입력해 주세요." }, { status: 400 });
    }
    if (!title || title.length > 120 || containsHtmlTag(title)) {
      return NextResponse.json({ error: "제목은 1~120자로 입력해 주세요." }, { status: 400 });
    }
    if (!content || content.length > 5000 || containsHtmlTag(content)) {
      return NextResponse.json({ error: "내용은 1~5,000자로 입력해 주세요." }, { status: 400 });
    }

    const updated = await prisma.consultQuestion.update({
      where: { id },
      data: { category, title, content, displayNickname },
      select: {
        id: true,
        category: true,
        title: true,
        content: true,
        displayNickname: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ question: updated });
  } catch (error) {
    console.error("Update consult question error:", error);
    return NextResponse.json({ error: "질문 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const question = await prisma.consultQuestion.findUnique({ where: { id } });
    if (!question) {
      return NextResponse.json({ error: "질문을 찾을 수 없습니다." }, { status: 404 });
    }
    if (user.role !== "ADMIN" && user.id !== question.authorId) {
      return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
    }

    await prisma.consultQuestion.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete consult question error:", error);
    return NextResponse.json({ error: "질문 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
