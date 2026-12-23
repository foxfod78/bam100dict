import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureShoppingTables, listShoppingCategories } from "@/lib/shopping";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const categories = await listShoppingCategories(false);
  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureShoppingTables();
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const sanitizedSlug = String(body.slug ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "");
    const rawSlug = sanitizedSlug || `cat-${crypto.randomBytes(3).toString("hex")}`;
    const keywords = String(body.keywords ?? "").trim();
    const sortOrder = Number(body.sortOrder ?? 10) || 10;

    if (!name) {
      return NextResponse.json({ error: "카테고리명을 입력해주세요." }, { status: 400 });
    }

    // Check duplicate slug and return a clear message
    const existing = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM shopping_categories WHERE slug = ${rawSlug} LIMIT 1
    `;
    if (existing.length > 0) {
      return NextResponse.json(
        { error: `이미 사용 중인 slug(${rawSlug})입니다. 다른 영문 slug를 입력하거나 비워두세요.` },
        { status: 409 }
      );
    }

    const id = `scat_${crypto.randomBytes(8).toString("hex")}`;
    await prisma.$executeRaw`
      INSERT INTO shopping_categories (id, name, slug, keywords, sort_order, is_active)
      VALUES (${id}, ${name}, ${rawSlug}, ${keywords}, ${sortOrder}, TRUE)
    `;
    const categories = await listShoppingCategories(false);
    return NextResponse.json({ ok: true, categories }, { status: 201 });
  } catch (error) {
    console.error("Create shopping category error:", error);
    return NextResponse.json(
      { error: "카테고리 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureShoppingTables();
    const body = await req.json();
    const id = String(body.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ error: "카테고리 ID가 필요합니다." }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : null;
    const keywords = typeof body.keywords === "string" ? body.keywords.trim() : null;
    const isActive = typeof body.isActive === "boolean" ? body.isActive : null;
    const sortOrder = body.sortOrder !== undefined ? Number(body.sortOrder) || 0 : null;

    await prisma.$executeRaw`
      UPDATE shopping_categories
      SET
        name = COALESCE(${name}, name),
        keywords = COALESCE(${keywords}, keywords),
        is_active = COALESCE(${isActive}, is_active),
        sort_order = COALESCE(${sortOrder}, sort_order),
        updated_at = NOW()
      WHERE id = ${id}
    `;

    const categories = await listShoppingCategories(false);
    return NextResponse.json({ ok: true, categories });
  } catch (error) {
    console.error("Update shopping category error:", error);
    return NextResponse.json({ error: "카테고리 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureShoppingTables();
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    const force = searchParams.get("force") === "1";

    if (!id) {
      return NextResponse.json({ error: "삭제할 카테고리 ID가 필요합니다." }, { status: 400 });
    }

    const countRows = await prisma.$queryRaw<Array<{ cnt: bigint }>>`
      SELECT COUNT(*)::bigint AS cnt FROM shopping_products WHERE category_id = ${id}
    `;
    const productCount = Number(countRows[0]?.cnt ?? 0);

    if (productCount > 0 && !force) {
      return NextResponse.json(
        {
          error: `이 카테고리에 등록된 상품이 ${productCount}개 있습니다.`,
          requireForce: true,
          productCount,
        },
        { status: 409 }
      );
    }

    if (productCount > 0 && force) {
      await prisma.$executeRaw`DELETE FROM shopping_products WHERE category_id = ${id}`;
    }

    await prisma.$executeRaw`DELETE FROM shopping_categories WHERE id = ${id}`;
    const categories = await listShoppingCategories(false);
    return NextResponse.json({ ok: true, deletedProducts: productCount, categories });
  } catch (error) {
    console.error("Delete shopping category error:", error);
    return NextResponse.json({ error: "카테고리 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
