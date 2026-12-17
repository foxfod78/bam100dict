import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { AdminPolicyManager } from "@/components/AdminPolicyManager";

export const dynamic = "force-dynamic";

export default async function AdminPoliciesPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/");
  }

  const rows = await prisma.policyDocument.findMany({
    orderBy: [{ type: "asc" }, { createdAt: "desc" }],
  });

  const initialPolicies = rows.map((r) => ({
    ...r,
    publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div>
      <AdminNav />
      <AdminPolicyManager initialPolicies={initialPolicies} />
    </div>
  );
}
