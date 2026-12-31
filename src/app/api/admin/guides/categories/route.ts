import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  ensureGuideCategoryTables,
  listGuideCategories,
  makeGuideCategorySlug,
} from "@/lib/guide-categories";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const categories = await listGuideCategories({ onlyActive: false });
  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureGuideCategoryTables();
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    if (!name || name.length > 40) {
      return NextResponse.json({ error: "카테고리명은 1~40자로 입력해주세요." }, { status: 400 });
    }

    const slug = makeGuideCategorySlug(String(body.slug ?? ""), name);
    const sortOrder = Number.isFinite(Number(body.sortOrder))
      ? Math.round(Number(body.sortOrder))
      : 99;

    const existingSlug = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM guide_categories WHERE slug = ${slug} LIMIT 1
    `;
    if (existingSlug.length > 0) {
      return NextResponse.json(
        { error: `이미 사용 중인 slug(${slug})입니다. 다른 값을 입력해주세요.` },
        { status: 409 }
      );
    }

    const id = `gcat_${crypto.randomBytes(6).toString("hex")}`;
    await prisma.$executeRaw`
      INSERT INTO guide_categories (id, name, slug, sort_order, is_active)
      VALUES (${id}, ${name}, ${slug}, ${sortOrder}, TRUE)
    `;

    const categories = await listGuideCategories({ onlyActive: false });
    return NextResponse.json({ ok: true, id, categories }, { status: 201 });
  } catch (error) {
    console.error("Create guide category error:", error);
    return NextResponse.json({ error: "카테고리 추가 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureGuideCategoryTables();
    const body = await req.json();
    const id = String(body.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ error: "카테고리 ID가 필요합니다." }, { status: 400 });
    }

    const rows = await prisma.$queryRaw<
      Array<{ id: string; name: string; slug: string; sort_order: number; is_active: boolean }>
    >`
      SELECT id, name, slug, sort_order, is_active FROM guide_categories WHERE id = ${id} LIMIT 1
    `;
    const current = rows[0];
    if (!current) {
      return NextResponse.json({ error: "카테고리를 찾을 수 없습니다." }, { status: 404 });
    }

    const nextName =
      typeof body.name === "string" && body.name.trim() ? body.name.trim() : current.name;
    const nextSortOrder =
      body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))
        ? Math.round(Number(body.sortOrder))
        : Number(current.sort_order) || 0;
    const nextIsActive =
      typeof body.isActive === "boolean" ? body.isActive : Boolean(current.is_active);

    await prisma.$executeRaw`
      UPDATE guide_categories
      SET name = ${nextName}, sort_order = ${nextSortOrder}, is_active = ${nextIsActive}, updated_at = NOW()
      WHERE id = ${id}
    `;

    const categories = await listGuideCategories({ onlyActive: false });
    return NextResponse.json({ ok: true, categories });
  } catch (error) {
    console.error("Update guide category error:", error);
    return NextResponse.json({ error: "카테고리 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    await ensureGuideCategoryTables();
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "카테고리 ID가 필요합니다." }, { status: 400 });
    }

    // Unlink posts instead of deleting them so no columns are lost
    await prisma.$executeRaw`
      UPDATE guide_posts SET category_id = NULL WHERE category_id = ${id}
    `;
    await prisma.$executeRaw`
      DELETE FROM guide_categories WHERE id = ${id}
    `;

    const categories = await listGuideCategories({ onlyActive: false });
    return NextResponse.json({ ok: true, categories });
  } catch (error) {
    console.error("Delete guide category error:", error);
    return NextResponse.json({ error: "카테고리 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }
}
