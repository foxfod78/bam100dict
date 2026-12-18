import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const [pendingTerms, pendingRevisions] = await Promise.all([
    prisma.term.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: {
        category: { select: { name: true } },
        author: { select: { nickname: true, level: true, titleName: true } },
      },
    }),
    prisma.termRevision.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: {
        term: { select: { id: true, word: true, summary: true, description: true } },
        proposer: { select: { nickname: true, level: true, titleName: true } },
      },
    }),
  ]);

  return NextResponse.json({ pendingTerms, pendingRevisions });
}
