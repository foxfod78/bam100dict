import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listShoppingProducts, reorderShoppingProducts } from "@/lib/shopping";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const orderedIds = Array.isArray(body.orderedIds)
      ? body.orderedIds.map((id: unknown) => String(id ?? "").trim()).filter(Boolean)
      : [];

    if (orderedIds.length === 0) {
      return NextResponse.json({ error: "정렬할 상품 목록이 비어 있습니다." }, { status: 400 });
    }

    await reorderShoppingProducts(orderedIds);
    const products = await listShoppingProducts({ onlyVisible: false, limit: 500 });
    return NextResponse.json({ ok: true, products });
  } catch (error) {
    console.error("Reorder shopping products error:", error);
    return NextResponse.json({ error: "노출 순서 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
