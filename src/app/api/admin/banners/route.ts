import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const [banners, configs] = await Promise.all([
    prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
    prisma.siteConfig.findMany({
      where: { key: { in: ["banner_slot_mode", "banner_ad_code"] } },
    }),
  ]);

  const configMap = new Map(configs.map((c) => [c.key, c.value]));
  return NextResponse.json({
    banners,
    slotMode: configMap.get("banner_slot_mode") ?? "IMAGE_SLIDER",
    adCode: configMap.get("banner_ad_code") ?? "",
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0;
    const imageUrl = String(body.imageUrl ?? "").trim();
    const linkUrl = String(body.linkUrl ?? "").trim() || null;
    const title = String(body.title ?? "").trim() || null;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    if (!imageUrl) {
      return NextResponse.json({ error: "이미지 URL 또는 업로드된 이미지가 필요합니다." }, { status: 400 });
    }

    const banner = await prisma.banner.create({
      data: {
        sortOrder,
        imageUrl,
        linkUrl,
        title,
        isActive,
      },
    });

    return NextResponse.json({ banner }, { status: 201 });
  } catch (error) {
    console.error("Create banner error:", error);
    return NextResponse.json({ error: "배너 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
