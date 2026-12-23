import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ConsultDetailClient } from "@/components/ConsultDetailClient";
import { logAnalyticsEvent } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const q = await prisma.consultQuestion.findUnique({
    where: { id },
    select: { title: true, content: true, isVisible: true },
  });
  if (!q || !q.isVisible) {
    return { title: "밤의 상담소" };
  }
  const desc = q.content.replace(/\s+/g, " ").trim().slice(0, 140);
  return {
    title: `${q.title} | 밤의 상담소`,
    description: desc,
    alternates: { canonical: `/consult/${id}` },
    openGraph: {
      title: `${q.title} | 밤의 상담소 - 밤의 백과`,
      description: desc,
      url: `/consult/${id}`,
      type: "article",
    },
  };
}

export default async function ConsultDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const question = await prisma.consultQuestion.findUnique({
    where: { id },
    include: {
      answers: {
        where: { isVisible: true, parentId: null },
        orderBy: [{ isAccepted: "desc" }, { likeCount: "desc" }, { createdAt: "desc" }],
        include: {
          author: { select: { id: true, nickname: true, level: true, titleName: true } },
          replies: {
            where: { isVisible: true },
            orderBy: { createdAt: "asc" },
            include: {
              author: { select: { id: true, nickname: true, level: true, titleName: true } },
            },
          },
        },
      },
    },
  });

  if (!question || (!question.isVisible && user?.role !== "ADMIN")) {
    notFound();
  }

  await prisma.consultQuestion.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });
  await logAnalyticsEvent("CONSULT_VIEW", id);

  let initialLiked = false;
  let initialLikedAnswerIds: string[] = [];
  const allAnswerIds = question.answers.flatMap((a) => [a.id, ...a.replies.map((r) => r.id)]);

  if (user) {
    const [qLike, aLikes] = await Promise.all([
      prisma.consultQuestionLike.findUnique({
        where: { questionId_userId: { questionId: id, userId: user.id } },
      }),
      allAnswerIds.length
        ? prisma.consultAnswerLike.findMany({
            where: { userId: user.id, answerId: { in: allAnswerIds } },
            select: { answerId: true },
          })
        : Promise.resolve([]),
    ]);
    initialLiked = Boolean(qLike);
    initialLikedAnswerIds = aLikes.map((l) => l.answerId);
  }

  const accepted = question.answers.find((a) => a.isAccepted);
  const qaJsonLd = {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: question.title,
      text: question.content,
      answerCount: question.answers.length,
      upvoteCount: question.likeCount,
      dateCreated: question.createdAt.toISOString(),
      author: { "@type": "Person", name: question.displayNickname },
      ...(accepted
        ? {
            acceptedAnswer: {
              "@type": "Answer",
              text: accepted.content,
              upvoteCount: accepted.likeCount,
              dateCreated: accepted.createdAt.toISOString(),
              author: { "@type": "Person", name: accepted.author.nickname },
            },
          }
        : {}),
    },
  };

  return (
    <div className="mx-auto max-w-4xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(qaJsonLd) }}
      />
      <ConsultDetailClient
        initialQuestion={{
          id: question.id,
          seqNo: question.seqNo,
          category: question.category,
          title: question.title,
          content: question.content,
          authorId: question.authorId,
          displayNickname: question.displayNickname,
          acceptedAnswerId: question.acceptedAnswerId,
          isPinned: question.isPinned,
          isVisible: question.isVisible,
          viewCount: question.viewCount + 1,
          likeCount: question.likeCount,
          createdAt: question.createdAt.toISOString(),
          updatedAt: question.updatedAt.toISOString(),
          answers: question.answers.map((a) => ({
            id: a.id,
            parentId: a.parentId,
            content: a.content,
            isAccepted: a.isAccepted,
            likeCount: a.likeCount,
            createdAt: a.createdAt.toISOString(),
            updatedAt: a.updatedAt.toISOString(),
            author: a.author,
            replies: a.replies.map((r) => ({
              id: r.id,
              parentId: r.parentId,
              content: r.content,
              isAccepted: r.isAccepted,
              likeCount: r.likeCount,
              createdAt: r.createdAt.toISOString(),
              updatedAt: r.updatedAt.toISOString(),
              author: r.author,
              replies: [],
            })),
          })),
        }}
        currentUser={
          user
            ? {
                id: user.id,
                nickname: user.nickname,
                role: user.role,
                level: user.level,
                titleName: user.titleName,
              }
            : null
        }
        initialLiked={initialLiked}
        initialLikedAnswerIds={initialLikedAnswerIds}
      />
    </div>
  );
}
