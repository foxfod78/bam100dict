import { prisma } from "@/lib/prisma";
import { AdminConsultManager } from "@/components/AdminConsultManager";

export const dynamic = "force-dynamic";

export default async function AdminConsultPage() {
  const questions = await prisma.consultQuestion.findMany({
    orderBy: [{ isPinned: "desc" }, { seqNo: "desc" }],
    include: {
      author: { select: { nickname: true } },
      _count: { select: { answers: { where: { parentId: null } } } },
    },
  });

  return (
    <AdminConsultManager
      initialQuestions={questions.map((q) => ({
        id: q.id,
        seqNo: q.seqNo,
        category: q.category,
        title: q.title,
        displayNickname: q.displayNickname,
        authorNickname: q.author.nickname,
        acceptedAnswerId: q.acceptedAnswerId,
        isPinned: q.isPinned,
        isVisible: q.isVisible,
        viewCount: q.viewCount,
        likeCount: q.likeCount,
        answerCount: q._count.answers,
        createdAt: q.createdAt.toISOString(),
      }))}
    />
  );
}
