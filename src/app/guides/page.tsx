import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  getGuidePostCategoryIdMap,
  getGuidePostIdsByCategoryId,
  listGuideCategories,
} from "@/lib/guide-categories";
import { GuideBoardClient } from "@/components/GuideBoardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 칼럼",
  description: "레벨 10 이상 회원이 작성하는 성인 지식 · 관계 가이드 게시판",
};

const PAGE_SIZE = 20;

export default async function GuidesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; cat?: string }>;
}) {
  const { q = "", page: pageParam = "1", cat = "all" } = await searchParams;
  const trimmedQ = q.trim();
  const page = Math.max(1, Number(pageParam) || 1);
  const activeCatSlug = cat.trim() || "all";
  const [user, categories, categoryMap, totalVisibleAll] = await Promise.all([
    getCurrentUser(),
    listGuideCategories({ onlyActive: true, onlyVisibleCounts: true }),
    getGuidePostCategoryIdMap(),
    prisma.guidePost.count({ where: { isVisible: true } }),
  ]);

  const selectedCategory =
    activeCatSlug !== "all" ? categories.find((c) => c.slug === activeCatSlug) ?? null : null;

  const filteredIds = selectedCategory
    ? await getGuidePostIdsByCategoryId(selectedCategory.id)
    : null;

  const where = {
    isVisible: true,
    ...(filteredIds !== null ? { id: { in: filteredIds } } : {}),
    ...(trimmedQ
      ? {
          OR: [
            { title: { contains: trimmedQ, mode: "insensitive" as const } },
            { content: { contains: trimmedQ, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [posts, total] = await Promise.all([
    prisma.guidePost.findMany({
      where,
      orderBy: [{ isPinned: "desc" }, { seqNo: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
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

  const catById = new Map(categories.map((c) => [c.id, c]));
  const canWrite = Boolean(user && (user.level >= 10 || user.role === "ADMIN"));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <GuideBoardClient
        initialPosts={posts.map((p) => {
          const catId = categoryMap.get(p.id) ?? null;
          const catInfo = catId ? catById.get(catId) : null;
          return {
            id: p.id,
            seqNo: p.seqNo,
            title: p.title,
            imageUrl: p.imageUrl,
            categoryName: catInfo?.name ?? null,
            categorySlug: catInfo?.slug ?? null,
            isPinned: p.isPinned,
            likeCount: p.likeCount,
            viewCount: p.viewCount,
            commentCount: p._count.comments,
            createdAt: p.createdAt.toISOString(),
            author: p.author,
          };
        })}
        categories={categories}
        totalAllCount={totalVisibleAll}
        initialCategorySlug={selectedCategory ? selectedCategory.slug : "all"}
        initialTotal={total}
        initialPage={page}
        initialQuery={trimmedQ}
        pageSize={PAGE_SIZE}
        canWrite={canWrite}
        userLevel={user?.level ?? null}
        isLoggedIn={Boolean(user)}
      />
    </div>
  );
}
