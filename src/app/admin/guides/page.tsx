import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getGuidePostCategoryIdMap, listGuideCategories } from "@/lib/guide-categories";
import { AdminGuideManager } from "@/components/AdminGuideManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 칼럼 관리 | 관리자",
};

export default async function AdminGuidesPage() {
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

  return (
    <AdminGuideManager
      initialCategories={categories}
      initialGuides={guides.map((g) => {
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
          createdAt: g.createdAt.toISOString(),
          author: g.author,
        };
      })}
    />
  );
}
