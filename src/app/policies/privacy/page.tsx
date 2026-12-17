import { prisma } from "@/lib/prisma";
import { PolicyViewer } from "@/components/PolicyViewer";

export const dynamic = "force-dynamic";

export default async function PrivacyPolicyPage() {
  const rows = await prisma.policyDocument.findMany({
    where: { type: "PRIVACY", status: "PUBLISHED" },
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

  return <PolicyViewer heading="개인정보처리방침" policies={policies} />;
}
