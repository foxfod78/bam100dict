import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const guides = await prisma.guidePost.findMany({
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: {
      author: {
        select: { id: true, nickname: true, level: true, titleName: true },
      },
      _count: {
        select: { comments: true },
      },
    },
  });

  return NextResponse.json({
    guides: guides.map((g) => ({
      id: g.id,
      seqNo: g.seqNo,
      title: g.title,
      content: g.content,
      imageUrl: g.imageUrl,
      isPinned: g.isPinned,
      isVisible: g.isVisible,
      likeCount: g.likeCount,
      viewCount: g.viewCount,
      commentCount: g._count.comments,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
      author: g.author,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = normalizePlainText(String(body.title ?? ""));
    const content = normalizePlainText(String(body.content ?? ""));
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    const isPinned = Boolean(body.isPinned);
    const isVisible = body.isVisible !== false;

    if (!title || title.length > 120) {
      return NextResponse.json({ error: "제목은 1~120자로 입력해주세요." }, { status: 400 });
    }
    if (!content || content.length > 10000) {
      return NextResponse.json({ error: "내용은 1~10000자로 입력해주세요." }, { status: 400 });
    }
    if (containsHtmlTag(title) || containsHtmlTag(content)) {
      return NextResponse.json({ error: "HTML 태그는 사용할 수 없습니다." }, { status: 400 });
    }

    const post = await prisma.guidePost.create({
      data: {
        title,
        content,
        imageUrl,
        isPinned,
        isVisible,
        authorId: user.id,
      },
    });

    return NextResponse.json({ guide: post }, { status: 201 });
  } catch (error) {
    console.error("Admin create guide error:", error);
    return NextResponse.json({ error: "게시글 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
