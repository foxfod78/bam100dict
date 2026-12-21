import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const body = await req.json();
    const action = typeof body.action === "string" ? body.action : "profile";

    if (action === "password") {
      const currentPassword = String(body.currentPassword ?? "");
      const newPassword = String(body.newPassword ?? "");

      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { error: "현재 비밀번호와 새 비밀번호를 모두 입력해주세요." },
          { status: 400 }
        );
      }
      if (newPassword.length < 6 || newPassword.length > 72) {
        return NextResponse.json(
          { error: "새 비밀번호는 6자 이상 72자 이하로 입력해주세요." },
          { status: 400 }
        );
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (!dbUser) {
        return NextResponse.json({ error: "사용자를 찾을 수 없습니다." }, { status: 404 });
      }

      const ok = await verifyPassword(currentPassword, dbUser.passwordHash);
      if (!ok) {
        return NextResponse.json(
          { error: "현재 비밀번호가 일치하지 않습니다." },
          { status: 400 }
        );
      }

      const passwordHash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });

      return NextResponse.json({ ok: true, message: "비밀번호가 변경되었습니다." });
    }

    // Profile update (nickname & avatarUrl)
    const data: { nickname?: string; avatarUrl?: string | null } = {};

    if (typeof body.nickname === "string") {
      const nickname = body.nickname.trim();
      if (nickname.length < 2 || nickname.length > 20) {
        return NextResponse.json(
          { error: "닉네임은 2자 이상 20자 이하로 입력해주세요." },
          { status: 400 }
        );
      }
      if (nickname !== user.nickname) {
        const dup = await prisma.user.findUnique({ where: { nickname } });
        if (dup) {
          return NextResponse.json(
            { error: "이미 사용 중인 닉네임입니다." },
            { status: 409 }
          );
        }
        data.nickname = nickname;
      }
    }

    if (body.avatarUrl !== undefined) {
      data.avatarUrl =
        typeof body.avatarUrl === "string" && body.avatarUrl.trim()
          ? body.avatarUrl.trim()
          : null;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: {
        id: true,
        nickname: true,
        avatarUrl: true,
        role: true,
        level: true,
        titleName: true,
      },
    });

    if (data.nickname) {
      await setSessionCookie({
        userId: updated.id,
        role: updated.role,
        nickname: updated.nickname,
      });
    }

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Update account profile error:", error);
    return NextResponse.json(
      { error: "계정 정보 수정 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
