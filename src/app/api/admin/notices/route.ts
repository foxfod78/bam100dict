import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const notices = await prisma.notice.findMany({
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: { author: { select: { nickname: true } } },
  });

  return NextResponse.json({ notices });
}

export async function POST(req: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const body = await req.json();
  const title = String(body.title ?? "").trim();
  const content = String(body.content ?? "").trim();
  const isPinned = Boolean(body.isPinned);
  const isVisible = body.isVisible !== undefined ? Boolean(body.isVisible) : true;

  if (!title || !content) {
    return NextResponse.json({ error: "제목과 내용을 모두 입력해 주세요." }, { status: 400 });
  }

  const notice = await prisma.notice.create({
    data: {
      title,
      content,
      isPinned,
      isVisible,
      authorId: admin.id,
    },
    include: { author: { select: { nickname: true } } },
  });

  return NextResponse.json({ notice }, { status: 201 });
}
