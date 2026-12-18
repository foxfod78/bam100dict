import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const faqs = await prisma.faq.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ faqs });
}

export async function POST(req: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const body = await req.json();
  const question = String(body.question ?? "").trim();
  const answer = String(body.answer ?? "").trim();
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0;
  const isVisible = body.isVisible !== undefined ? Boolean(body.isVisible) : true;

  if (!question || !answer) {
    return NextResponse.json({ error: "질문과 답변을 모두 입력해 주세요." }, { status: 400 });
  }

  const faq = await prisma.faq.create({
    data: { question, answer, sortOrder, isVisible },
  });

  return NextResponse.json({ faq }, { status: 201 });
}
