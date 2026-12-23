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
    const rawSlug = String(body.slug ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "");
    const keywords = String(body.keywords ?? "").trim();
    const sortOrder = Number(body.sortOrder ?? 10) || 10;

    if (!name || !rawSlug) {
      return NextResponse.json(
        { error: "카테고리명과 영문 slug를 입력해주세요." },
        { status: 400 }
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
      { error: "카테고리 생성 중 오류가 발생했습니다. (중복 slug 확인)" },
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
