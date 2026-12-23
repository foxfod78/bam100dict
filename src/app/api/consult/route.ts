import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { awardUserXp, CONSULT_XP, isValidConsultCategory } from "@/lib/consult";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = (searchParams.get("category") || "").trim();
  const status = (searchParams.get("status") || "all").trim(); // "all" | "open" | "solved"
  const sort = (searchParams.get("sort") || "latest").trim(); // "latest" | "answers" | "views" | "likes"
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = 20;

  const where = {
    isVisible: true,
    ...(category && isValidConsultCategory(category) ? { category } : {}),
    ...(status === "open" ? { acceptedAnswerId: null } : {}),
    ...(status === "solved" ? { acceptedAnswerId: { not: null } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { content: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const orderBy =
    sort === "views"
      ? [{ isPinned: "desc" as const }, { viewCount: "desc" as const }, { seqNo: "desc" as const }]
      : sort === "likes"
        ? [{ isPinned: "desc" as const }, { likeCount: "desc" as const }, { seqNo: "desc" as const }]
        : sort === "answers"
          ? [{ isPinned: "desc" as const }, { answers: { _count: "desc" as const } }, { seqNo: "desc" as const }]
          : [{ isPinned: "desc" as const }, { seqNo: "desc" as const }];

  const [questions, total] = await Promise.all([
    prisma.consultQuestion.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        seqNo: true,
        category: true,
        title: true,
        content: true,
        displayNickname: true,
        acceptedAnswerId: true,
        isPinned: true,
        viewCount: true,
        likeCount: true,
        createdAt: true,
        _count: {
          select: {
            answers: { where: { isVisible: true, parentId: null } },
          },
        },
      },
    }),
    prisma.consultQuestion.count({ where }),
  ]);

  return NextResponse.json({
    questions: questions.map((item) => ({
      ...item,
      answerCount: item._count.answers,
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
        { error: "밤의 상담소 질문은 로그인 후 작성할 수 있습니다." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const category = String(body.category ?? "etc").trim();
    const title = normalizePlainText(String(body.title ?? ""));
    const content = normalizePlainText(String(body.content ?? ""));
    const rawDisplayNickname = normalizePlainText(String(body.displayNickname ?? "")).trim();
    const displayNickname = rawDisplayNickname || user.nickname;

    if (!isValidConsultCategory(category)) {
      return NextResponse.json({ error: "올바른 카테고리를 선택해 주세요." }, { status: 400 });
    }
    if (!displayNickname || displayNickname.length > 20 || containsHtmlTag(displayNickname)) {
      return NextResponse.json(
        { error: "표시 닉네임은 1자 이상 20자 이하로 입력해 주세요." },
        { status: 400 }
      );
    }
    if (!title || title.length > 120 || containsHtmlTag(title)) {
      return NextResponse.json(
        { error: "제목은 1자 이상 120자 이하로 입력해 주세요. (HTML 태그 불가)" },
        { status: 400 }
      );
    }
    if (!content || content.length > 5000 || containsHtmlTag(content)) {
      return NextResponse.json(
        { error: "내용은 1자 이상 5,000자 이하로 입력해 주세요. (HTML 태그 불가)" },
        { status: 400 }
      );
    }

    const question = await prisma.consultQuestion.create({
      data: {
        category,
        title,
        content,
        authorId: user.id,
        displayNickname,
      },
      select: { id: true, seqNo: true },
    });

    await awardUserXp(user.id, CONSULT_XP.QUESTION, "밤의 상담소 질문 등록");

    return NextResponse.json({ question }, { status: 201 });
  } catch (error) {
    console.error("Create consult question error:", error);
    return NextResponse.json({ error: "질문 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
