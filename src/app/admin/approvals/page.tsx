import { prisma } from "@/lib/prisma";
import { AdminApprovalManager } from "@/components/AdminApprovalManager";

export const dynamic = "force-dynamic";

export default async function AdminApprovalsPage() {
  const [pendingTerms, pendingRevisions] = await Promise.all([
    prisma.term.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: {
        category: { select: { name: true } },
        author: { select: { nickname: true, level: true, titleName: true } },
      },
    }),
    prisma.termRevision.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: {
        term: { select: { id: true, word: true, summary: true, description: true } },
        proposer: { select: { nickname: true, level: true, titleName: true } },
      },
    }),
  ]);

  return (
    <AdminApprovalManager
      initialTerms={pendingTerms.map((t) => ({
        ...t,
        createdAt: t.createdAt.toISOString(),
      }))}
      initialRevisions={pendingRevisions.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}
