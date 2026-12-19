import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const comments = await prisma.storyComment.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      post: {
        select: { id: true, seqNo: true, title: true },
      },
      author: {
        select: { nickname: true, level: true, titleName: true },
      },
    },
  });

  return NextResponse.json({ comments });
}
