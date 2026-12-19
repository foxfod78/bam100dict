import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const stories = await prisma.storyPost.findMany({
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
    stories: stories.map((s) => ({
      id: s.id,
      seqNo: s.seqNo,
      title: s.title,
      content: s.content,
      imageUrl: s.imageUrl,
      isPinned: s.isPinned,
      isVisible: s.isVisible,
      likeCount: s.likeCount,
      viewCount: s.viewCount,
      commentCount: s._count.comments,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      author: s.author,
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
    const imageUrl = typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    const isPinned = Boolean(body.isPinned);
    const isVisible = body.isVisible !== false;

    if (!title || title.length > 120) {
      return NextResponse.json({ error: "제목은 1~120자로 입력해주세요." }, { status: 400 });
    }
    if (!content || content.length > 5000) {
      return NextResponse.json({ error: "내용은 1~5000자로 입력해주세요." }, { status: 400 });
    }
    if (containsHtmlTag(title) || containsHtmlTag(content)) {
      return NextResponse.json({ error: "HTML 태그는 사용할 수 없습니다." }, { status: 400 });
    }

    const post = await prisma.storyPost.create({
      data: {
        title,
        content,
        imageUrl,
        isPinned,
        isVisible,
        authorId: user.id,
      },
    });

    return NextResponse.json({ story: post }, { status: 201 });
  } catch (error) {
    console.error("Admin create story error:", error);
    return NextResponse.json({ error: "게시글 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
