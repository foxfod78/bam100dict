import { prisma } from "@/lib/prisma";
import { AdminFaqManager } from "@/components/AdminFaqManager";

export const dynamic = "force-dynamic";

export default async function AdminFaqsPage() {
  const faqs = await prisma.faq.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return <AdminFaqManager initialFaqs={faqs} />;
}
