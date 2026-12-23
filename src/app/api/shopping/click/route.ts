import { NextResponse } from "next/server";
import { recordShoppingProductClick } from "@/lib/shopping";
import { logAnalyticsEvent } from "@/lib/analytics";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const productId = typeof body.productId === "string" ? body.productId.trim() : "";
    if (!productId) {
      return NextResponse.json({ error: "productId가 필요합니다." }, { status: 400 });
    }

    const url = await recordShoppingProductClick(productId);
    if (!url) {
      return NextResponse.json({ error: "상품을 찾을 수 없습니다." }, { status: 404 });
    }

    void logAnalyticsEvent("SHOPPING_CLICK", productId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Shopping click error:", error);
    return NextResponse.json({ error: "클릭 기록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
