import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminSidebar } from "@/components/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/");
  }

  const [pendingTerms, pendingRevs] = await Promise.all([
    prisma.term.count({ where: { status: "PENDING" } }),
    prisma.termRevision.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar pendingApprovals={pendingTerms + pendingRevs} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
