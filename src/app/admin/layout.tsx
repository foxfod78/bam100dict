import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminSidebar } from "@/components/AdminSidebar";
import { getKstDateKey } from "@/lib/date";
import { Users, CalendarCheck } from "lucide-react";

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

  const todayKey = getKstDateKey();

  const [pendingTerms, pendingRevs, pendingInquiries, todayStat, totalAgg] = await Promise.all([
    prisma.term.count({ where: { status: "PENDING" } }),
    prisma.termRevision.count({ where: { status: "PENDING" } }),
    prisma.inquiry.count({ where: { status: "PENDING" } }),
    prisma.dailyVisitStat.findUnique({ where: { dateKey: todayKey } }),
    prisma.dailyVisitStat.aggregate({ _sum: { count: true } }),
  ]);

  const todayVisitors = todayStat?.count ?? 0;
  const totalVisitors = totalAgg._sum.count ?? 0;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar
        pendingApprovals={pendingTerms + pendingRevs}
        pendingInquiries={pendingInquiries}
      />
      <div className="min-w-0 flex-1 space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/50 px-5 py-4">
            <div>
              <div className="text-xs text-zinc-400">오늘 방문자 ({todayKey})</div>
              <div className="mt-1 text-2xl font-bold text-white">
                {todayVisitors.toLocaleString()}
                <span className="ml-1 text-xs font-normal text-zinc-400">명</span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <CalendarCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/50 px-5 py-4">
            <div>
              <div className="text-xs text-zinc-400">전체 누적 방문자</div>
              <div className="mt-1 text-2xl font-bold text-white">
                {totalVisitors.toLocaleString()}
                <span className="ml-1 text-xs font-normal text-zinc-400">명</span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
