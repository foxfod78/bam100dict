import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { sanitizeGuideHtml, stripHtmlToText } from "@/lib/html";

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
      orderBy: [{ isPinned: "desc" }, { seqNo: "desc" }],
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
        { error: "밤의 칼럼은 로그인 후 작성할 수 있습니다." },
        { status: 401 }
      );
    }

    if (user.level < 10 && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "밤의 칼럼은 레벨 10 이상 회원만 작성할 수 있습니다." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = normalizePlainText(String(body.title ?? ""));
    const rawContent = String(body.content ?? "");
    const content = sanitizeGuideHtml(rawContent);
    const plainContent = stripHtmlToText(content);
    const rawImageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";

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
