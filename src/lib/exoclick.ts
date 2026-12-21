import { prisma } from "./prisma";

export const EXOCLICK_CONFIG_KEYS = {
  enabled: "exoclick_enabled",
  scheduleEnabled: "exoclick_schedule_enabled",
  startTime: "exoclick_start_time",
  endTime: "exoclick_end_time",
} as const;

export interface ExoclickConfig {
  enabled: boolean;
  scheduleEnabled: boolean;
  startTime: string; // "HH:mm" (KST)
  endTime: string;   // "HH:mm" (KST)
}

export const DEFAULT_EXOCLICK_CONFIG: ExoclickConfig = {
  enabled: true,
  scheduleEnabled: false,
  startTime: "00:00",
  endTime: "23:59",
};

export function isValidTimeString(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Evaluates whether ExoClick ads should be displayed at the given instant (KST UTC+9).
 * Supports overnight windows (e.g. 22:00 ~ 06:00).
 */
export function isExoclickActiveNow(config: ExoclickConfig, now: Date = new Date()): boolean {
  if (!config.enabled) return false;
  if (!config.scheduleEnabled) return true;

  if (!isValidTimeString(config.startTime) || !isValidTimeString(config.endTime)) {
    return true;
  }

  const startMin = parseMinutes(config.startTime);
  const endMin = parseMinutes(config.endTime);

  if (startMin === endMin) return true;

  const kstDate = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const nowMin = kstDate.getUTCHours() * 60 + kstDate.getUTCMinutes();

  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  // Overnight window (e.g. 22:00 ~ 06:00)
  return nowMin >= startMin || nowMin < endMin;
}

export async function getExoclickConfig(): Promise<ExoclickConfig> {
  try {
    const rows = await prisma.siteConfig.findMany({
      where: {
        key: {
          in: Object.values(EXOCLICK_CONFIG_KEYS),
        },
      },
    });
    const map = new Map(rows.map((r) => [r.key, r.value]));

    const enabledRaw = map.get(EXOCLICK_CONFIG_KEYS.enabled);
    const scheduleRaw = map.get(EXOCLICK_CONFIG_KEYS.scheduleEnabled);
    const startRaw = map.get(EXOCLICK_CONFIG_KEYS.startTime);
    const endRaw = map.get(EXOCLICK_CONFIG_KEYS.endTime);

    return {
      enabled: enabledRaw === undefined ? DEFAULT_EXOCLICK_CONFIG.enabled : enabledRaw === "true",
      scheduleEnabled:
        scheduleRaw === undefined
          ? DEFAULT_EXOCLICK_CONFIG.scheduleEnabled
          : scheduleRaw === "true",
      startTime: isValidTimeString(startRaw) ? startRaw : DEFAULT_EXOCLICK_CONFIG.startTime,
      endTime: isValidTimeString(endRaw) ? endRaw : DEFAULT_EXOCLICK_CONFIG.endTime,
    };
  } catch (err) {
    console.error("getExoclickConfig error:", err);
    return DEFAULT_EXOCLICK_CONFIG;
  }
}
