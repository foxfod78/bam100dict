import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AccountSidebar } from "@/components/AccountSidebar";

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        <AccountSidebar
          nickname={user.nickname}
          level={user.level}
          titleName={user.titleName}
          avatarUrl={user.avatarUrl}
        />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
