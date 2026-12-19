import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyPassword } from "@/lib/auth";
import { containsHtmlTag, isValidGuestPin, normalizePlainText } from "@/lib/story";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const post = await prisma.storyPost.findUnique({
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
      isAnonymous: !post.authorId,
      author: post.author,
      comments: post.comments.map((c) => ({
        id: c.id,
        content: c.content,
        likeCount: c.likeCount,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        isAnonymous: !c.authorId,
        author: c.author,
        replies: c.replies.map((r) => ({
          id: r.id,
          content: r.content,
          likeCount: r.likeCount,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
          isAnonymous: !r.authorId,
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
    const body = await req.json();

    const post = await prisma.storyPost.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const isAdmin = user?.role === "ADMIN";
    if (post.authorId) {
      if (!isAdmin && user?.id !== post.authorId) {
        return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
      }
    } else if (!isAdmin) {
      const guestPassword =
        typeof body.guestPassword === "string" ? body.guestPassword.trim() : "";
      if (!isValidGuestPin(guestPassword) || !post.guestPasswordHash) {
        return NextResponse.json(
          { error: "작성 시 입력한 4자리 비밀번호를 입력해주세요." },
          { status: 403 }
        );
      }
      const ok = await verifyPassword(guestPassword, post.guestPasswordHash);
      if (!ok) {
        return NextResponse.json(
          { error: "비밀번호가 일치하지 않습니다." },
          { status: 403 }
        );
      }
    }

    if (body.verifyOnly === true) {
      return NextResponse.json({ ok: true });
    }

    const title = normalizePlainText(String(body.title ?? ""));
    const content = normalizePlainText(String(body.content ?? ""));

    if (!title || title.length > 120) {
      return NextResponse.json(
        { error: "제목은 1자 이상 120자 이하로 입력해주세요." },
        { status: 400 }
      );
    }
    if (!content || content.length > 5000) {
      return NextResponse.json(
        { error: "내용은 1자 이상 5000자 이하로 입력해주세요." },
        { status: 400 }
      );
    }
    if (containsHtmlTag(title) || containsHtmlTag(content)) {
      return NextResponse.json(
        { error: "HTML 태그는 사용할 수 없습니다. 순수 텍스트와 줄바꿈만 입력해주세요." },
        { status: 400 }
      );
    }

    let imageUrl = post.imageUrl;
    if (isAdmin && body.imageUrl !== undefined) {
      imageUrl = typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    }

    const updated = await prisma.storyPost.update({
      where: { id },
      data: {
        title,
        content,
        imageUrl,
      },
      select: {
        id: true,
        title: true,
        content: true,
        imageUrl: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ post: updated });
  } catch (error) {
    console.error("Update story error:", error);
    return NextResponse.json({ error: "게시글 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const post = await prisma.storyPost.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const isAdmin = user?.role === "ADMIN";
    if (post.authorId) {
      if (!isAdmin && user?.id !== post.authorId) {
        return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
      }
    } else if (!isAdmin) {
      const body = await req.json().catch(() => ({}));
      const guestPassword =
        typeof body.guestPassword === "string" ? body.guestPassword.trim() : "";
      if (!isValidGuestPin(guestPassword) || !post.guestPasswordHash) {
        return NextResponse.json(
          { error: "작성 시 입력한 4자리 비밀번호를 입력해주세요." },
          { status: 403 }
        );
      }
      const ok = await verifyPassword(guestPassword, post.guestPasswordHash);
      if (!ok) {
        return NextResponse.json({ error: "비밀번호가 일치하지 않습니다." }, { status: 403 });
      }
    }

    await prisma.storyPost.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete story error:", error);
    return NextResponse.json({ error: "게시글 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
