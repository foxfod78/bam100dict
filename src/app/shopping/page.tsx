import type { Metadata } from "next";
import { listShoppingCategories, listShoppingProducts } from "@/lib/shopping";
import { logAnalyticsEvent } from "@/lib/analytics";
import { ShoppingClient } from "@/components/ShoppingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 쇼핑",
  description:
    "밤의 백과가 엄선한 성인 라이프스타일, 활력, 데이트·무드, 그루밍 추천 상품과 특가 아이템을 만나보세요.",
};

export default async function ShoppingPage() {
  void logAnalyticsEvent("SHOPPING_VIEW");

  const [categories, products] = await Promise.all([
    listShoppingCategories(true),
    listShoppingProducts({ onlyVisible: true, sort: "recommended", limit: 300 }),
  ]);

  return <ShoppingClient categories={categories} products={products} />;
}
