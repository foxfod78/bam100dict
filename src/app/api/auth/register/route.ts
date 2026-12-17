import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const nickname = String(body.nickname ?? "").trim();
    const adultConfirmed = Boolean(body.adultConfirmed);
    const termsAgreed = Boolean(body.termsAgreed);
    const privacyAgreed = Boolean(body.privacyAgreed);

    if (!adultConfirmed) {
      return NextResponse.json({ error: "만 19세 이상 성인 확인에 동의해야 가입할 수 있습니다." }, { status: 400 });
    }
    if (!termsAgreed || !privacyAgreed) {
      return NextResponse.json({ error: "이용약관 및 개인정보처리방침에 모두 동의해 주세요." }, { status: 400 });
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "올바른 이메일 주소를 입력해 주세요." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "비밀번호는 6자 이상이어야 합니다." }, { status: 400 });
    }
    if (nickname.length < 2 || nickname.length > 16) {
      return NextResponse.json({ error: "닉네임은 2자 이상 16자 이하로 입력해 주세요." }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { nickname }] },
      select: { email: true, nickname: true },
    });

    if (existing) {
      if (existing.email === email) {
        return NextResponse.json({ error: "이미 가입된 이메일입니다." }, { status: 409 });
      }
      return NextResponse.json({ error: "이미 사용 중인 닉네임입니다." }, { status: 409 });
    }

    const [latestTerms, latestPrivacy] = await Promise.all([
      prisma.policyDocument.findFirst({
        where: { type: "TERMS", status: "PUBLISHED" },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        select: { version: true },
      }),
      prisma.policyDocument.findFirst({
        where: { type: "PRIVACY", status: "PUBLISHED" },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        select: { version: true },
      }),
    ]);

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        nickname,
        role: "USER",
        titleName: "호기심 새싹",
        level: 1,
        xp: 0,
        agreedTermsVersion: latestTerms?.version ?? "1.0",
        agreedPrivacyVersion: latestPrivacy?.version ?? "1.0",
      },
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        level: true,
        titleName: true,
      },
    });

    await setSessionCookie({
      userId: user.id,
      role: user.role,
      nickname: user.nickname,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "회원가입 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
