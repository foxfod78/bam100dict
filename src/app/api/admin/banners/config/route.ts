import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { EXOCLICK_CONFIG_KEYS, isValidTimeString } from "@/lib/exoclick";
import {
  HOME_MID_BANNER_CONFIG_KEY,
  normalizeHomeMidBannerConfig,
} from "@/lib/home-mid-banner";

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const ops = [];

    if (body.slotMode !== undefined) {
      const slotMode = String(body.slotMode ?? "IMAGE_SLIDER");
      const adCode = String(body.adCode ?? "");

      if (!["IMAGE_SLIDER", "AD_CODE", "HIDDEN"].includes(slotMode)) {
        return NextResponse.json({ error: "올바르지 않은 배너 모드입니다." }, { status: 400 });
      }

      ops.push(
        prisma.siteConfig.upsert({
          where: { key: "banner_slot_mode" },
          update: { value: slotMode },
          create: { key: "banner_slot_mode", value: slotMode },
        }),
        prisma.siteConfig.upsert({
          where: { key: "banner_ad_code" },
          update: { value: adCode },
          create: { key: "banner_ad_code", value: adCode },
        })
      );
    }

    if (body.exoclick !== undefined && typeof body.exoclick === "object" && body.exoclick) {
      const exo = body.exoclick;
      const enabled = Boolean(exo.enabled);
      const scheduleEnabled = Boolean(exo.scheduleEnabled);
      const startTime = String(exo.startTime ?? "00:00");
      const endTime = String(exo.endTime ?? "23:59");

      if (!isValidTimeString(startTime) || !isValidTimeString(endTime)) {
        return NextResponse.json(
          { error: "노출 시간은 HH:mm 형식으로 입력해 주세요." },
          { status: 400 }
        );
      }

      ops.push(
        prisma.siteConfig.upsert({
          where: { key: EXOCLICK_CONFIG_KEYS.enabled },
          update: { value: String(enabled) },
          create: { key: EXOCLICK_CONFIG_KEYS.enabled, value: String(enabled) },
        }),
        prisma.siteConfig.upsert({
          where: { key: EXOCLICK_CONFIG_KEYS.scheduleEnabled },
          update: { value: String(scheduleEnabled) },
          create: { key: EXOCLICK_CONFIG_KEYS.scheduleEnabled, value: String(scheduleEnabled) },
        }),
        prisma.siteConfig.upsert({
          where: { key: EXOCLICK_CONFIG_KEYS.startTime },
          update: { value: startTime },
          create: { key: EXOCLICK_CONFIG_KEYS.startTime, value: startTime },
        }),
        prisma.siteConfig.upsert({
          where: { key: EXOCLICK_CONFIG_KEYS.endTime },
          update: { value: endTime },
          create: { key: EXOCLICK_CONFIG_KEYS.endTime, value: endTime },
        })
      );
    }

    if (body.homeMidBanner !== undefined && typeof body.homeMidBanner === "object" && body.homeMidBanner) {
      const normalized = normalizeHomeMidBannerConfig(body.homeMidBanner);
      ops.push(
        prisma.siteConfig.upsert({
          where: { key: HOME_MID_BANNER_CONFIG_KEY },
          update: { value: JSON.stringify(normalized) },
          create: { key: HOME_MID_BANNER_CONFIG_KEY, value: JSON.stringify(normalized) },
        })
      );
    }

    if (ops.length === 0) {
      return NextResponse.json({ error: "저장할 설정이 없습니다." }, { status: 400 });
    }

    await prisma.$transaction(ops);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update banner config error:", error);
    return NextResponse.json({ error: "설정 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
