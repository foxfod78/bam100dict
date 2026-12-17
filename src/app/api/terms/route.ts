import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const categorySlug = (searchParams.get("category") ?? "").trim();

  const where = {
    status: "APPROVED" as const,
    ...(categorySlug ? { category: { slug: categorySlug, targetType: "TERM" as const } } : {}),
    ...(q
      ? {
          OR: [
            { word: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const terms = await prisma.term.findMany({
    where,
    orderBy: [{ likeCount: "desc" }, { approvedAt: "desc" }],
    include: {
      category: { select: { id: true, name: true, slug: true } },
      author: { select: { nickname: true, level: true, titleName: true } },
      _count: { select: { comments: true } },
    },
    take: 50,
  });

  if (q.length >= 1) {
    const user = await getCurrentUser();
    await prisma.searchLog.create({
      data: {
        keyword: q,
        termId: terms.length === 1 ? terms[0].id : null,
        userId: user?.id ?? null,
      },
    });
  }

  return NextResponse.json({ terms });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const word = String(body.word ?? "").trim();
    const categoryId = String(body.categoryId ?? "").trim();
    const summary = String(body.summary ?? "").trim();
    const description = String(body.description ?? "").trim();
    const example = String(body.example ?? "").trim() || null;

    if (!word || !categoryId || !summary || !description) {
      return NextResponse.json(
        { error: "용어명, 카테고리, 한 줄 요약, 상세 설명을 모두 입력해 주세요." },
        { status: 400 }
      );
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, targetType: "TERM", isActive: true },
      select: { id: true },
    });
    if (!category) {
      return NextResponse.json({ error: "올바른 카테고리를 선택해 주세요." }, { status: 400 });
    }

    const term = await prisma.term.create({
      data: {
        word,
        categoryId,
        summary,
        description,
        example,
        status: "PENDING",
        authorId: user.id,
      },
      select: {
        id: true,
        word: true,
        status: true,
      },
    });

    return NextResponse.json({ term }, { status: 201 });
  } catch (error) {
    console.error("Create term error:", error);
    return NextResponse.json({ error: "용어 등록 신청 중 오류가 발생했습니다." }, { status: 500 });
  }
}
