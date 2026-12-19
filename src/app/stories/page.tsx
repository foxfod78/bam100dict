import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { StoryBoardClient } from "@/components/StoryBoardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 이야기",
  description: "성인들이 자유롭게 이야기를 나누는 밤의 백과 자유 게시판",
};

const PAGE_SIZE = 20;

export default async function StoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q = "", page: pageParam = "1" } = await searchParams;
  const trimmedQ = q.trim();
  const page = Math.max(1, Number(pageParam) || 1);

  const where = {
    isVisible: true,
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
    prisma.storyPost.findMany({
      where,
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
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
    prisma.storyPost.count({ where }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <StoryBoardClient
        initialPosts={posts.map((p) => ({
          id: p.id,
          seqNo: p.seqNo,
          title: p.title,
          imageUrl: p.imageUrl,
          isPinned: p.isPinned,
          likeCount: p.likeCount,
          viewCount: p.viewCount,
          commentCount: p._count.comments,
          createdAt: p.createdAt.toISOString(),
          author: p.author,
        }))}
        initialTotal={total}
        initialPage={page}
        initialQuery={trimmedQ}
        pageSize={PAGE_SIZE}
      />
    </div>
  );
}
