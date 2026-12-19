import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { AdminStoryManager } from "@/components/AdminStoryManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 이야기 관리 | 관리자",
};

export default async function AdminStoriesPage() {
  const stories = await prisma.storyPost.findMany({
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: {
      author: {
        select: { id: true, nickname: true, level: true, titleName: true },
      },
      _count: {
        select: { comments: true },
      },
    },
  });

  return (
    <AdminStoryManager
      initialStories={stories.map((s) => ({
        id: s.id,
        seqNo: s.seqNo,
        title: s.title,
        content: s.content,
        imageUrl: s.imageUrl,
        isPinned: s.isPinned,
        isVisible: s.isVisible,
        likeCount: s.likeCount,
        viewCount: s.viewCount,
        commentCount: s._count.comments,
        createdAt: s.createdAt.toISOString(),
        author: s.author,
      }))}
    />
  );
}
