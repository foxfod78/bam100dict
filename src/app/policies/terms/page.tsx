import { prisma } from "@/lib/prisma";
import { PolicyViewer } from "@/components/PolicyViewer";

export const dynamic = "force-dynamic";

export default async function TermsPolicyPage() {
  const rows = await prisma.policyDocument.findMany({
    where: { type: "TERMS", status: "PUBLISHED" },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      type: true,
      version: true,
      title: true,
      content: true,
      publishedAt: true,
    },
  });

  const policies = rows.map((r) => ({
    ...r,
    publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
  }));

  return <PolicyViewer heading="서비스 이용약관" policies={policies} />;
}
