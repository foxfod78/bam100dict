import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || "20")));

  const where = {
    isVisible: true,
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { content: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [posts, total] = await Promise.all([
    prisma.guidePost.findMany({
      where,
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        seqNo: true,
        title: true,
        imageUrl: true,
        isPinned: true,
        likeCount: true,
        viewCount: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            nickname: true,
            level: true,
            titleName: true,
          },
        },
        _count: {
          select: {
            comments: { where: { isVisible: true } },
          },
        },
      },
    }),
    prisma.guidePost.count({ where }),
  ]);

  return NextResponse.json({
    posts: posts.map((p) => ({
      ...p,
      commentCount: p._count.comments,
    })),
    total,
    page,
    pageSize,
  });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "지식 가이드는 로그인 후 작성할 수 있습니다." },
        { status: 401 }
      );
    }

    if (user.level < 10 && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "지식 가이드는 레벨 10 이상 회원만 작성할 수 있습니다." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = normalizePlainText(String(body.title ?? ""));
    const content = normalizePlainText(String(body.content ?? ""));
    const rawImageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";

    if (!title || title.length > 120) {
      return NextResponse.json(
        { error: "제목은 1자 이상 120자 이하로 입력해주세요." },
        { status: 400 }
      );
    }

    if (!content || content.length > 10000) {
      return NextResponse.json(
        { error: "내용은 1자 이상 10000자 이하로 입력해주세요." },
        { status: 400 }
      );
    }

    if (containsHtmlTag(title) || containsHtmlTag(content)) {
      return NextResponse.json(
        { error: "HTML 태그는 사용할 수 없습니다. 순수 텍스트와 줄바꿈만 입력해주세요." },
        { status: 400 }
      );
    }

    let imageUrl: string | null = null;
    if (rawImageUrl) {
      if (user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "이미지는 관리자만 등록할 수 있습니다." },
          { status: 403 }
        );
      }
      imageUrl = rawImageUrl;
    }

    const post = await prisma.guidePost.create({
      data: {
        title,
        content,
        imageUrl,
        authorId: user.id,
      },
      select: {
        id: true,
        seqNo: true,
      },
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("Create guide error:", error);
    return NextResponse.json({ error: "게시글 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
