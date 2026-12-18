import { prisma } from "@/lib/prisma";
import { AdminTermManager } from "@/components/AdminTermManager";

export const dynamic = "force-dynamic";

export default async function AdminTermsPage() {
  const [terms, categories] = await Promise.all([
    prisma.term.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
        category: { select: { id: true, name: true } },
        author: { select: { nickname: true } },
      },
      take: 1000,
    }),
    prisma.category.findMany({
      where: { targetType: "TERM", isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return <AdminTermManager initialTerms={terms} categories={categories} />;
}
