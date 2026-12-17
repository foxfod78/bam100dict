import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { PolicyStatus, PolicyType } from "@prisma/client";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const rawType = searchParams.get("type")?.toUpperCase();
  const typeFilter = rawType === "TERMS" || rawType === "PRIVACY" ? (rawType as PolicyType) : undefined;

  const policies = await prisma.policyDocument.findMany({
    where: typeFilter ? { type: typeFilter } : undefined,
    orderBy: [{ type: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ policies });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const type: PolicyType = body.type === "PRIVACY" ? "PRIVACY" : "TERMS";
    const version = String(body.version ?? "").trim();
    const title = String(body.title ?? "").trim();
    const content = String(body.content ?? "").trim();
    const publishNow = Boolean(body.publishNow);

    if (!version || !title || !content) {
      return NextResponse.json({ error: "버전, 제목, 본문을 모두 입력해 주세요." }, { status: 400 });
    }

    const exists = await prisma.policyDocument.findUnique({
      where: { type_version: { type, version } },
      select: { id: true },
    });
    if (exists) {
      return NextResponse.json({ error: `이미 존재하는 버전(${version})입니다.` }, { status: 409 });
    }

    const status: PolicyStatus = publishNow ? "PUBLISHED" : "DRAFT";
    const policy = await prisma.policyDocument.create({
      data: {
        type,
        version,
        title,
        content,
        status,
        publishedAt: publishNow ? new Date() : null,
      },
    });

    return NextResponse.json({ policy }, { status: 201 });
  } catch (error) {
    console.error("Admin create policy error:", error);
    return NextResponse.json({ error: "약관 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
