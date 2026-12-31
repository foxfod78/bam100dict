import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { sanitizeGuideHtml, stripHtmlToText } from "@/lib/html";
import { setGuidePostCategory } from "@/lib/guide-categories";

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
      title?: string;
      content?: string;
      imageUrl?: string | null;
      isPinned?: boolean;
      isVisible?: boolean;
    } = {};

    if (typeof body.isPinned === "boolean") data.isPinned = body.isPinned;
    if (typeof body.isVisible === "boolean") data.isVisible = body.isVisible;
    if (body.imageUrl !== undefined) {
      data.imageUrl =
        typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    }
    if (typeof body.title === "string") {
      const title = normalizePlainText(body.title);
      if (!title || title.length > 120 || containsHtmlTag(title)) {
        return NextResponse.json({ error: "유효하지 않은 제목입니다." }, { status: 400 });
      }
      data.title = title;
    }
    if (typeof body.content === "string") {
      const content = sanitizeGuideHtml(body.content);
      if (!stripHtmlToText(content) || content.length > 40000) {
        return NextResponse.json({ error: "유효하지 않은 내용입니다." }, { status: 400 });
      }
      data.content = content;
    }

    const hasContentFields = Object.keys(data).length > 0;
    const updated = hasContentFields
      ? await prisma.guidePost.update({ where: { id }, data })
      : await prisma.guidePost.findUnique({ where: { id } });

    if (!updated) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    if (body.categoryId !== undefined) {
      const nextCatId =
        typeof body.categoryId === "string" && body.categoryId.trim()
          ? body.categoryId.trim()
          : null;
      await setGuidePostCategory(id, nextCatId);
    }

    return NextResponse.json({ guide: updated });
  } catch (error) {
    console.error("Admin patch guide error:", error);
    return NextResponse.json({ error: "게시글 수정 중 오류가 발생했습니다." }, { status: 500 });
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
    await prisma.guidePost.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin delete guide error:", error);
    return NextResponse.json({ error: "게시글 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
