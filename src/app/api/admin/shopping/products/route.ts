import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { detectShoppingPlatform, listShoppingProducts, upsertShoppingProduct } from "@/lib/shopping";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const products = await listShoppingProducts({ onlyVisible: false, limit: 500 });
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items : [body];

    const saved = [];
    for (const item of items) {
      const categoryId = String(item.categoryId ?? "").trim();
      const title = String(item.title ?? "").trim();
      const affiliateUrl = String(item.affiliateUrl ?? "").trim();
      if (!categoryId || !title || !affiliateUrl) {
        continue;
      }

      const platform = detectShoppingPlatform(
        affiliateUrl,
        typeof item.platform === "string" ? item.platform : undefined
      );
      const externalProductId =
        String(item.externalProductId ?? "").trim() ||
        `${platform === "aliexpress" ? "ali" : "manual"}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const row = await upsertShoppingProduct({
        externalProductId,
        platform,
        categoryId,
        title,
        price: Number(item.price ?? 0),
        imageUrl: String(item.imageUrl ?? ""),
        affiliateUrl,
        originUrl: String(item.originUrl ?? ""),
        isRocket: platform === "coupang" ? Boolean(item.isRocket) : false,
        isFreeShipping: Boolean(item.isFreeShipping),
        isDeal: Boolean(item.isDeal),
        isPinned: Boolean(item.isPinned),
        isVisible: item.isVisible !== false,
        sortOrder:
          item.sortOrder !== undefined && Number.isFinite(Number(item.sortOrder))
            ? Number(item.sortOrder)
            : undefined,
        sourceKeyword: item.sourceKeyword ? String(item.sourceKeyword) : null,
      });
      saved.push(row);
    }

    if (saved.length === 0) {
      return NextResponse.json(
        { error: "필수 정보(카테고리, 상품명, 제휴 링크)가 누락되었습니다." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, products: saved }, { status: 201 });
  } catch (error) {
    console.error("Save shopping product error:", error);
    return NextResponse.json({ error: "상품 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
