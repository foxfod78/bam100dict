import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureShoppingTables } from "@/lib/shopping";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureShoppingTables();
    const { id } = await context.params;
    const body = await req.json();

    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      SELECT id, category_id, title, price, image_url, is_rocket, is_free_shipping, is_deal, is_pinned, is_visible
      FROM shopping_products
      WHERE id = ${id}
      LIMIT 1
    `;
    const current = rows[0];
    if (!current) {
      return NextResponse.json({ error: "상품을 찾을 수 없습니다." }, { status: 404 });
    }

    const nextCategoryId =
      typeof body.categoryId === "string" && body.categoryId.trim()
        ? body.categoryId.trim()
        : String(current.category_id);
    const nextTitle =
      typeof body.title === "string" && body.title.trim()
        ? body.title.trim()
        : String(current.title);
    const nextPrice =
      body.price !== undefined
        ? Math.max(0, Math.round(Number(body.price) || 0))
        : Number(current.price) || 0;
    const nextImageUrl =
      typeof body.imageUrl === "string" ? body.imageUrl.trim() : String(current.image_url);
    const nextIsRocket =
      typeof body.isRocket === "boolean" ? body.isRocket : Boolean(current.is_rocket);
    const nextIsFreeShipping =
      typeof body.isFreeShipping === "boolean"
        ? body.isFreeShipping
        : Boolean(current.is_free_shipping);
    const nextIsDeal = typeof body.isDeal === "boolean" ? body.isDeal : Boolean(current.is_deal);
    const nextIsPinned =
      typeof body.isPinned === "boolean" ? body.isPinned : Boolean(current.is_pinned);
    const nextIsVisible =
      typeof body.isVisible === "boolean" ? body.isVisible : Boolean(current.is_visible);

    await prisma.$executeRaw`
      UPDATE shopping_products
      SET
        category_id = ${nextCategoryId},
        title = ${nextTitle},
        price = ${nextPrice},
        image_url = ${nextImageUrl},
        is_rocket = ${nextIsRocket},
        is_free_shipping = ${nextIsFreeShipping},
        is_deal = ${nextIsDeal},
        is_pinned = ${nextIsPinned},
        is_visible = ${nextIsVisible},
        updated_at = NOW()
      WHERE id = ${id}
    `;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update shopping product error:", error);
    return NextResponse.json({ error: "상품 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureShoppingTables();
    const { id } = await context.params;
    await prisma.$executeRaw`DELETE FROM shopping_products WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete shopping product error:", error);
    return NextResponse.json({ error: "상품 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
