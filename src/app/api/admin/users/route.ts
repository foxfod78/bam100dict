import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { Role } from "@prisma/client";

export async function GET() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      email: true,
      nickname: true,
      role: true,
      status: true,
      xp: true,
      level: true,
      approvedTermCount: true,
      titleName: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const nickname = String(body.nickname ?? "").trim();
    const password = String(body.password ?? "");
    const role: Role = body.role === "ADMIN" ? "ADMIN" : "USER";

    if (!email || !nickname || password.length < 6) {
      return NextResponse.json(
        { error: "이메일, 닉네임, 6자 이상의 비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    const exists = await prisma.user.findFirst({
      where: { OR: [{ email }, { nickname }] },
      select: { id: true },
    });
    if (exists) {
      return NextResponse.json({ error: "이미 사용 중인 이메일 또는 닉네임입니다." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.user.create({
      data: {
        email,
        nickname,
        passwordHash,
        role,
        isAdultVerified: true,
      },
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        status: true,
        xp: true,
        level: true,
        approvedTermCount: true,
        titleName: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    console.error("Admin create user error:", error);
    return NextResponse.json({ error: "회원 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
