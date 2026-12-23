import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { sanitizeGuideHtml, stripHtmlToText } from "@/lib/html";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const post = await prisma.guidePost.findUnique({
    where: { id },
    include: {
      author: {
        select: { id: true, nickname: true, level: true, titleName: true },
      },
      comments: {
        where: { isVisible: true, parentId: null },
        orderBy: { createdAt: "asc" },
        include: {
          author: {
            select: { id: true, nickname: true, level: true, titleName: true },
          },
          replies: {
            where: { isVisible: true },
            orderBy: { createdAt: "asc" },
            include: {
              author: {
                select: { id: true, nickname: true, level: true, titleName: true },
              },
            },
          },
        },
      },
    },
  });

  if (!post || (!post.isVisible && user?.role !== "ADMIN")) {
    return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
  }

  return NextResponse.json({
    post: {
      id: post.id,
      seqNo: post.seqNo,
      title: post.title,
      content: post.content,
      imageUrl: post.imageUrl,
      isPinned: post.isPinned,
      isVisible: post.isVisible,
      likeCount: post.likeCount,
      viewCount: post.viewCount,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      author: post.author,
      comments: post.comments.map((c) => ({
        id: c.id,
        content: c.content,
        likeCount: c.likeCount,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        author: c.author,
        replies: c.replies.map((r) => ({
          id: r.id,
          content: r.content,
          likeCount: r.likeCount,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
          author: r.author,
        })),
      })),
    },
  });
}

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

    const post = await prisma.guidePost.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const isAdmin = user.role === "ADMIN";
    if (!isAdmin && user.id !== post.authorId) {
      return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
    }

    const body = await req.json();
    const title = normalizePlainText(String(body.title ?? ""));
    const content = sanitizeGuideHtml(String(body.content ?? ""));
    const plainContent = stripHtmlToText(content);

    if (!title || title.length > 120) {
      return NextResponse.json(
        { error: "제목은 1자 이상 120자 이하로 입력해주세요." },
        { status: 400 }
      );
    }
    if (containsHtmlTag(title)) {
      return NextResponse.json(
        { error: "제목에는 HTML 태그를 사용할 수 없습니다." },
        { status: 400 }
      );
    }
    if (!plainContent || content.length > 40000) {
      return NextResponse.json(
        { error: "내용을 입력해 주세요. (최대 40,000자)" },
        { status: 400 }
      );
    }

    let imageUrl = post.imageUrl;
    if (isAdmin && body.imageUrl !== undefined) {
      imageUrl = typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    }

    const updated = await prisma.guidePost.update({
      where: { id },
      data: { title, content, imageUrl },
      select: { id: true, title: true, content: true, imageUrl: true, updatedAt: true },
    });

    return NextResponse.json({ post: updated });
  } catch (error) {
    console.error("Update guide error:", error);
    return NextResponse.json({ error: "게시글 수정 중 오류가 발생했습니다." }, { status: 500 });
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

    const post = await prisma.guidePost.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    if (user.role !== "ADMIN" && user.id !== post.authorId) {
      return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
    }

    await prisma.guidePost.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete guide error:", error);
    return NextResponse.json({ error: "게시글 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
