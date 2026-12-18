import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { InquiryStatus } from "@prisma/client";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const status = body.status as InquiryStatus | undefined;

  const updated = await prisma.inquiry.update({
    where: { id },
    data: {
      ...(status && ["PENDING", "COMPLETED"].includes(status) ? { status } : {}),
      ...(body.adminNote !== undefined ? { adminNote: String(body.adminNote).trim() || null } : {}),
    },
  });

  return NextResponse.json({ inquiry: updated });
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;
  await prisma.inquiry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
