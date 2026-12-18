import { prisma } from "@/lib/prisma";
import { AdminCommentManager } from "@/components/AdminCommentManager";

export const dynamic = "force-dynamic";

export default async function AdminCommentsPage() {
  const comments = await prisma.comment.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      term: { select: { id: true, word: true } },
      user: { select: { nickname: true, level: true } },
    },
    take: 200,
  });

  return (
    <AdminCommentManager
      initialComments={comments.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
      }))}
    />
  );
}
