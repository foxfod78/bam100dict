import { prisma } from "@/lib/prisma";
import { AdminCommentManager } from "@/components/AdminCommentManager";

export const dynamic = "force-dynamic";

export default async function AdminCommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab =
    tab === "stories" ? "stories" : tab === "guides" ? "guides" : "terms";

  const [comments, storyComments, guideComments] = await Promise.all([
    prisma.comment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        term: { select: { id: true, word: true } },
        user: { select: { nickname: true, level: true } },
      },
      take: 200,
    }),
    prisma.storyComment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        post: { select: { id: true, seqNo: true, title: true } },
        author: { select: { nickname: true, level: true, titleName: true } },
      },
      take: 200,
    }),
    prisma.guideComment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        post: { select: { id: true, seqNo: true, title: true } },
        author: { select: { nickname: true, level: true, titleName: true } },
      },
      take: 200,
    }),
  ]);

  return (
    <AdminCommentManager
      initialTab={initialTab}
      initialComments={comments.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
      }))}
      initialStoryComments={storyComments.map((c) => ({
        id: c.id,
        content: c.content,
        likeCount: c.likeCount,
        isVisible: c.isVisible,
        parentId: c.parentId,
        createdAt: c.createdAt.toISOString(),
        post: c.post,
        author: c.author,
      }))}
      initialGuideComments={guideComments.map((c) => ({
        id: c.id,
        content: c.content,
        likeCount: c.likeCount,
        isVisible: c.isVisible,
        parentId: c.parentId,
        createdAt: c.createdAt.toISOString(),
        post: c.post,
        author: c.author,
      }))}
    />
  );
}
