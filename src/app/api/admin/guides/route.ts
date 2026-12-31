import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { containsHtmlTag, normalizePlainText } from "@/lib/story";
import { sanitizeGuideHtml, stripHtmlToText } from "@/lib/html";
import {
  getGuidePostCategoryIdMap,
  listGuideCategories,
  setGuidePostCategory,
} from "@/lib/guide-categories";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const [guides, categories, categoryMap] = await Promise.all([
    prisma.guidePost.findMany({
      orderBy: [{ isPinned: "desc" }, { seqNo: "desc" }],
      include: {
        author: {
          select: { id: true, nickname: true, level: true, titleName: true },
        },
        _count: {
          select: { comments: true },
        },
      },
    }),
    listGuideCategories({ onlyActive: false }),
    getGuidePostCategoryIdMap(),
  ]);

  const catById = new Map(categories.map((c) => [c.id, c]));

  return NextResponse.json({
    categories,
    guides: guides.map((g) => {
      const catId = categoryMap.get(g.id) ?? null;
      const cat = catId ? catById.get(catId) : null;
      return {
        id: g.id,
        seqNo: g.seqNo,
        title: g.title,
        content: g.content,
        imageUrl: g.imageUrl,
        categoryId: catId,
        categoryName: cat?.name ?? null,
        categorySlug: cat?.slug ?? null,
        isPinned: g.isPinned,
        isVisible: g.isVisible,
        likeCount: g.likeCount,
        viewCount: g.viewCount,
        commentCount: g._count.comments,
        createdAt: g.createdAt,
        updatedAt: g.updatedAt,
        author: g.author,
      };
    }),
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
    const content = sanitizeGuideHtml(String(body.content ?? ""));
    const plainContent = stripHtmlToText(content);
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    const isPinned = Boolean(body.isPinned);
    const isVisible = body.isVisible !== false;

    if (!title || title.length > 120 || containsHtmlTag(title)) {
      return NextResponse.json({ error: "제목은 1~120자로 입력해주세요." }, { status: 400 });
    }
    if (!plainContent || content.length > 40000) {
      return NextResponse.json({ error: "내용을 입력해 주세요. (최대 40,000자)" }, { status: 400 });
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

    if (typeof body.categoryId === "string") {
      await setGuidePostCategory(post.id, body.categoryId.trim() || null);
    }

    return NextResponse.json({ guide: post }, { status: 201 });
  } catch (error) {
    console.error("Admin create guide error:", error);
    return NextResponse.json({ error: "게시글 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
