import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminUserManager } from "@/components/AdminUserManager";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const currentAdmin = await getCurrentUser();
  if (!currentAdmin || currentAdmin.role !== "ADMIN") {
    redirect("/");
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

  return (
    <AdminUserManager
      currentAdminId={currentAdmin.id}
      initialUsers={users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
    />
  );
}
