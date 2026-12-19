import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { AdminGuideManager } from "@/components/AdminGuideManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "지식 가이드 관리 | 관리자",
};

export default async function AdminGuidesPage() {
  const guides = await prisma.guidePost.findMany({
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
    <AdminGuideManager
      initialGuides={guides.map((g) => ({
        id: g.id,
        seqNo: g.seqNo,
        title: g.title,
        content: g.content,
        imageUrl: g.imageUrl,
        isPinned: g.isPinned,
        isVisible: g.isVisible,
        likeCount: g.likeCount,
        viewCount: g.viewCount,
        commentCount: g._count.comments,
        createdAt: g.createdAt.toISOString(),
        author: g.author,
      }))}
    />
  );
}
