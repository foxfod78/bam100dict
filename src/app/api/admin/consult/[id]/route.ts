import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const data: {
      isPinned?: boolean;
      isVisible?: boolean;
      title?: string;
      content?: string;
      displayNickname?: string;
    } = {};

    if (typeof body.isPinned === "boolean") data.isPinned = body.isPinned;
    if (typeof body.isVisible === "boolean") data.isVisible = body.isVisible;
    if (typeof body.title === "string") {
      const title = normalizePlainText(body.title);
      if (!title || title.length > 120 || containsHtmlTag(title)) {
        return NextResponse.json({ error: "유효하지 않은 제목입니다." }, { status: 400 });
      }
      data.title = title;
    }
    if (typeof body.content === "string") {
      const content = normalizePlainText(body.content);
      if (!content || content.length > 5000 || containsHtmlTag(content)) {
        return NextResponse.json({ error: "유효하지 않은 내용입니다." }, { status: 400 });
      }
      data.content = content;
    }
    if (typeof body.displayNickname === "string") {
      const nick = normalizePlainText(body.displayNickname).trim();
      if (!nick || nick.length > 20 || containsHtmlTag(nick)) {
        return NextResponse.json({ error: "유효하지 않은 닉네임입니다." }, { status: 400 });
      }
      data.displayNickname = nick;
    }

    const updated = await prisma.consultQuestion.update({ where: { id }, data });
    return NextResponse.json({ question: updated });
  } catch (error) {
    console.error("Admin patch consult error:", error);
    return NextResponse.json({ error: "수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    await prisma.consultQuestion.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin delete consult error:", error);
    return NextResponse.json({ error: "삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
