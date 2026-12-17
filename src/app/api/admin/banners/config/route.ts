import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const slotMode = String(body.slotMode ?? "IMAGE_SLIDER");
    const adCode = String(body.adCode ?? "");

    if (!["IMAGE_SLIDER", "AD_CODE", "HIDDEN"].includes(slotMode)) {
      return NextResponse.json({ error: "올바르지 않은 배너 모드입니다." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.siteConfig.upsert({
        where: { key: "banner_slot_mode" },
        update: { value: slotMode },
        create: { key: "banner_slot_mode", value: slotMode },
      }),
      prisma.siteConfig.upsert({
        where: { key: "banner_ad_code" },
        update: { value: adCode },
        create: { key: "banner_ad_code", value: adCode },
      }),
    ]);

    return NextResponse.json({ ok: true, slotMode, adCode });
  } catch (error) {
    console.error("Update banner config error:", error);
    return NextResponse.json({ error: "설정 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
