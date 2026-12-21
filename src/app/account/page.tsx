import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AccountProfileClient } from "@/components/AccountProfileClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "내 정보 관리 | 계정 관리",
};

export default async function AccountProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AccountProfileClient
      user={{
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
        xp: user.xp,
        level: user.level,
        titleName: user.titleName,
      }}
    />
  );
}
