import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const questions = await prisma.consultQuestion.findMany({
    orderBy: [{ isPinned: "desc" }, { seqNo: "desc" }],
    include: {
      author: { select: { id: true, nickname: true, level: true } },
      _count: { select: { answers: { where: { parentId: null } } } },
    },
  });

  return NextResponse.json({
    questions: questions.map((q) => ({
      ...q,
      answerCount: q._count.answers,
    })),
  });
}
