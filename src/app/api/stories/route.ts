import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { containsHtmlTag, isValidGuestPin, normalizePlainText } from "@/lib/story";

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
    prisma.storyPost.findMany({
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
    prisma.storyPost.count({ where }),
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
    const body = await req.json();

    const title = normalizePlainText(String(body.title ?? ""));
    const content = normalizePlainText(String(body.content ?? ""));
    const guestPassword = typeof body.guestPassword === "string" ? body.guestPassword.trim() : "";
    const rawImageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";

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

    let guestPasswordHash: string | null = null;
    if (!user) {
      if (!isValidGuestPin(guestPassword)) {
        return NextResponse.json(
          { error: "비로그인 글 작성 시 숫자 4자리 비밀번호를 입력해주세요." },
          { status: 400 }
        );
      }
      guestPasswordHash = await hashPassword(guestPassword);
    }

    let imageUrl: string | null = null;
    if (rawImageUrl) {
      if (!user || user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "이미지는 관리자만 등록할 수 있습니다." },
          { status: 403 }
        );
      }
      imageUrl = rawImageUrl;
    }

    const post = await prisma.storyPost.create({
      data: {
        title,
        content,
        imageUrl,
        authorId: user ? user.id : null,
        guestPasswordHash,
      },
      select: {
        id: true,
        seqNo: true,
      },
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("Create story error:", error);
    return NextResponse.json({ error: "게시글 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
