import { prisma } from "./prisma";

export const HOME_MID_BANNER_CONFIG_KEY = "home_mid_banner_config";

export interface HomeMidBannerConfig {
  enabled: boolean;
  title: string;
  linkUrl: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  desktopHeight: number;
  mobileHeight: number;
}

export const DEFAULT_HOME_MID_BANNER_CONFIG: HomeMidBannerConfig = {
  enabled: false,
  title: "",
  linkUrl: "",
  desktopImageUrl: "",
  mobileImageUrl: "",
  desktopHeight: 250,
  mobileHeight: 140,
};

function clampHeight(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(Math.max(Math.round(num), min), max);
}

export function normalizeHomeMidBannerConfig(raw: unknown): HomeMidBannerConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    enabled: Boolean(obj.enabled),
    title: String(obj.title ?? "").trim(),
    linkUrl: String(obj.linkUrl ?? "").trim(),
    desktopImageUrl: String(obj.desktopImageUrl ?? "").trim(),
    mobileImageUrl: String(obj.mobileImageUrl ?? "").trim(),
    desktopHeight: clampHeight(obj.desktopHeight, 250, 24, 480),
    mobileHeight: clampHeight(obj.mobileHeight, 140, 24, 360),
  };
}

export async function getHomeMidBannerConfig(): Promise<HomeMidBannerConfig> {
  try {
    const row = await prisma.siteConfig.findUnique({
      where: { key: HOME_MID_BANNER_CONFIG_KEY },
    });
    if (!row) return { ...DEFAULT_HOME_MID_BANNER_CONFIG };
    const parsed = JSON.parse(row.value);
    return normalizeHomeMidBannerConfig(parsed);
  } catch {
    return { ...DEFAULT_HOME_MID_BANNER_CONFIG };
  }
}
