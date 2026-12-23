import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCoupangConfigStatus } from "@/lib/coupang";
import { listShoppingCategories, listShoppingProducts } from "@/lib/shopping";
import { AdminShoppingManager } from "@/components/AdminShoppingManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 쇼핑 관리 | 관리자",
};

export default async function AdminShoppingPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/");
  }

  const [configStatus, categories, products] = await Promise.all([
    getCoupangConfigStatus(),
    listShoppingCategories(false),
    listShoppingProducts({ onlyVisible: false, limit: 500 }),
  ]);

  return (
    <AdminShoppingManager
      initialConfig={configStatus}
      initialCategories={categories}
      initialProducts={products}
    />
  );
}
