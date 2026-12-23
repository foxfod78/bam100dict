import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { isValidConsultCategory } from "@/lib/consult";
import { ConsultBoardClient } from "@/components/ConsultBoardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 상담소 - 어른들의 고민 Q&A",
  description:
    "연애, 썸, 성관계, 성건강, 직장, 재테크 고민을 질문별 원하는 닉네임으로 올리고 경험자들의 답변을 채택해 보세요.",
  alternates: { canonical: "/consult" },
};

export default async function ConsultListPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    status?: string;
    sort?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const activeCategory = sp.category && isValidConsultCategory(sp.category) ? sp.category : "";
  const activeStatus = sp.status === "open" || sp.status === "solved" ? sp.status : "all";
  const activeSort =
    sp.sort === "answers" || sp.sort === "views" || sp.sort === "likes" ? sp.sort : "latest";
  const q = (sp.q || "").trim();
  const page = Math.max(1, Number(sp.page || 1));
  const pageSize = 20;

  const where = {
    isVisible: true,
    ...(activeCategory ? { category: activeCategory } : {}),
    ...(activeStatus === "open" ? { acceptedAnswerId: null } : {}),
    ...(activeStatus === "solved" ? { acceptedAnswerId: { not: null } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { content: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const orderBy =
    activeSort === "views"
      ? [{ isPinned: "desc" as const }, { viewCount: "desc" as const }, { seqNo: "desc" as const }]
      : activeSort === "likes"
        ? [{ isPinned: "desc" as const }, { likeCount: "desc" as const }, { seqNo: "desc" as const }]
        : activeSort === "answers"
          ? [
              { isPinned: "desc" as const },
              { answers: { _count: "desc" as const } },
              { seqNo: "desc" as const },
            ]
          : [{ isPinned: "desc" as const }, { seqNo: "desc" as const }];

  const [questions, total] = await Promise.all([
    prisma.consultQuestion.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        seqNo: true,
        category: true,
        title: true,
        content: true,
        displayNickname: true,
        acceptedAnswerId: true,
        isPinned: true,
        viewCount: true,
        likeCount: true,
        createdAt: true,
        _count: { select: { answers: { where: { isVisible: true, parentId: null } } } },
      },
    }),
    prisma.consultQuestion.count({ where }),
  ]);

  return (
    <ConsultBoardClient
      questions={questions.map((item) => ({
        ...item,
        answerCount: item._count.answers,
        createdAt: item.createdAt.toISOString(),
      }))}
      total={total}
      page={page}
      pageSize={pageSize}
      activeCategory={activeCategory}
      activeStatus={activeStatus}
      activeSort={activeSort}
      initialQuery={q}
    />
  );
}
