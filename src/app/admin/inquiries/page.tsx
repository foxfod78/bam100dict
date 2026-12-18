import { prisma } from "@/lib/prisma";
import { AdminInquiryManager } from "@/components/AdminInquiryManager";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  const inquiries = await prisma.inquiry.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return (
    <AdminInquiryManager
      initialInquiries={inquiries.map((i) => ({
        ...i,
        createdAt: i.createdAt.toISOString(),
      }))}
    />
  );
}
