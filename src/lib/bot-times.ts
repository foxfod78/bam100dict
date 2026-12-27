import { prisma } from "./prisma";

const TIMES_PREFIX = "bot_schedule_times:";
const FIRED_PREFIX = "bot_schedule_fired:";

export function isValidHHmm(val: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(val);
}

export function normalizeTimeList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const cleaned = raw
    .map((v) => String(v ?? "").trim())
    .filter((v) => isValidHHmm(v));
  return Array.from(new Set(cleaned)).sort();
}

export async function getScheduleTimes(scheduleId: string): Promise<string[]> {
  try {
    const row = await prisma.siteConfig.findUnique({
      where: { key: `${TIMES_PREFIX}${scheduleId}` },
    });
    if (!row) return [];
    return normalizeTimeList(JSON.parse(row.value));
  } catch {
    return [];
  }
}

export async function getAllScheduleTimesMap(
  scheduleIds: string[]
): Promise<Record<string, string[]>> {
  if (scheduleIds.length === 0) return {};
  try {
    const keys = scheduleIds.map((id) => `${TIMES_PREFIX}${id}`);
    const rows = await prisma.siteConfig.findMany({
      where: { key: { in: keys } },
    });
    const map: Record<string, string[]> = {};
    for (const id of scheduleIds) map[id] = [];
    for (const row of rows) {
      const id = row.key.slice(TIMES_PREFIX.length);
      try {
        map[id] = normalizeTimeList(JSON.parse(row.value));
      } catch {
        map[id] = [];
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function saveScheduleTimes(
  scheduleId: string,
  times: string[]
): Promise<string[]> {
  const normalized = normalizeTimeList(times);
  await prisma.siteConfig.upsert({
    where: { key: `${TIMES_PREFIX}${scheduleId}` },
    update: { value: JSON.stringify(normalized) },
    create: { key: `${TIMES_PREFIX}${scheduleId}`, value: JSON.stringify(normalized) },
  });
  return normalized;
}

function getKstDateAndMinutes(now: Date): { dateKey: string; minutesOfDay: number } {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  const hh = kst.getUTCHours();
  const mm = kst.getUTCMinutes();
  return {
    dateKey: `${y}-${m}-${d}`,
    minutesOfDay: hh * 60 + mm,
  };
}

/**
 * Checks whether the schedule should fire right now based on its configured KST HH:mm slots.
 * - If no times are configured, returns { due: true } (backward-compatible).
 * - If times are configured, matches any slot within [slot, slot + 14 min] that hasn't fired today.
 */
export async function checkAndMarkScheduleSlotDue(
  scheduleId: string,
  now: Date = new Date()
): Promise<{ due: boolean; reason?: string; slot?: string }> {
  const times = await getScheduleTimes(scheduleId);
  if (times.length === 0) {
    return { due: true };
  }

  const { dateKey, minutesOfDay } = getKstDateAndMinutes(now);
  const firedKey = `${FIRED_PREFIX}${scheduleId}`;
  const firedRow = await prisma.siteConfig.findUnique({ where: { key: firedKey } });
  let firedSlots: string[] = [];
  try {
    const parsed = firedRow ? JSON.parse(firedRow.value) : [];
    if (Array.isArray(parsed)) firedSlots = parsed.filter((s) => typeof s === "string");
  } catch {
    firedSlots = [];
  }

  // Keep only today's fired slots
  const todayPrefix = `${dateKey}@`;
  const todayFired = new Set(firedSlots.filter((s) => s.startsWith(todayPrefix)));

  for (const hhmm of times) {
    const [h, m] = hhmm.split(":").map(Number);
    const slotMinutes = h * 60 + m;
    const diff = minutesOfDay - slotMinutes;
    const slotToken = `${dateKey}@${hhmm}`;
    if (diff >= 0 && diff <= 14 && !todayFired.has(slotToken)) {
      todayFired.add(slotToken);
      await prisma.siteConfig.upsert({
        where: { key: firedKey },
        update: { value: JSON.stringify(Array.from(todayFired)) },
        create: { key: firedKey, value: JSON.stringify(Array.from(todayFired)) },
      });
      return { due: true, slot: hhmm };
    }
  }

  return {
    due: false,
    reason: `지정된 활동 시간(${times.join(", ")} KST)이 아닙니다.`,
  };
}
