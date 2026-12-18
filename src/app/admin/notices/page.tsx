import { prisma } from "@/lib/prisma";
import { AdminNoticeManager } from "@/components/AdminNoticeManager";

export const dynamic = "force-dynamic";

export default async function AdminNoticesPage() {
  const notices = await prisma.notice.findMany({
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: { author: { select: { nickname: true } } },
  });

  return (
    <AdminNoticeManager
      initialNotices={notices.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      }))}
    />
  );
}
