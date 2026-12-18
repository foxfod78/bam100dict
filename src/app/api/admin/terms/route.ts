import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ContentStatus } from "@prisma/client";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const status = (searchParams.get("status") ?? "").trim();
  const categoryId = (searchParams.get("categoryId") ?? "").trim();

  const where = {
    ...(status && ["PENDING", "APPROVED", "REJECTED"].includes(status)
      ? { status: status as ContentStatus }
      : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(q
      ? {
          OR: [
            { word: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const terms = await prisma.term.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    include: {
      category: { select: { id: true, name: true } },
      author: { select: { nickname: true } },
    },
    take: 1000,
  });

  return NextResponse.json({ terms });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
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

    const term = await prisma.term.create({
      data: {
        word,
        categoryId,
        summary,
        description,
        example,
        status: "APPROVED",
        authorId: user.id,
        reviewerId: user.id,
        approvedAt: new Date(),
      },
      include: {
        category: { select: { id: true, name: true } },
        author: { select: { nickname: true } },
      },
    });

    return NextResponse.json({ term }, { status: 201 });
  } catch (error) {
    console.error("Admin create term error:", error);
    return NextResponse.json({ error: "단어 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
