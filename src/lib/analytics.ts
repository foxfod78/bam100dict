import { prisma } from "./prisma";

export type AnalyticsEventType =
  | "NEW_VISIT"
  | "STORY_VIEW"
  | "GUIDE_VIEW"
  | "CONSULT_VIEW"
  | "STORY_LIKE"
  | "STORY_COMMENT_LIKE"
  | "GUIDE_LIKE"
  | "GUIDE_COMMENT_LIKE"
  | "CONSULT_LIKE"
  | "CONSULT_ANSWER_LIKE"
  | "QUIZ_START"
  | "SHARE"
  | "SHOPPING_VIEW"
  | "SHOPPING_CLICK";

export async function logAnalyticsEvent(
  eventType: AnalyticsEventType,
  targetId?: string,
  meta?: string
) {
  try {
    await prisma.analyticsEvent.create({
      data: {
        eventType,
        targetId: targetId || null,
        meta: meta || null,
      },
    });
  } catch (err) {
    console.error("logAnalyticsEvent error:", err);
  }
}

export function getKstYesterdayRange(now: Date = new Date()): {
  dateKey: string;
  startUtc: Date;
  endUtc: Date;
} {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstNow = new Date(kstMs);
  // Start of today in KST (represented in UTC fields)
  const kstTodayStart = new Date(
    Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate(), 0, 0, 0, 0)
  );
  const kstYesterdayStart = new Date(kstTodayStart.getTime() - 24 * 60 * 60 * 1000);
  const kstYesterdayEnd = new Date(kstTodayStart.getTime() - 1);

  const y = kstYesterdayStart.getUTCFullYear();
  const m = String(kstYesterdayStart.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kstYesterdayStart.getUTCDate()).padStart(2, "0");

  return {
    dateKey: `${y}-${m}-${d}`,
    startUtc: new Date(kstYesterdayStart.getTime() - 9 * 60 * 60 * 1000),
    endUtc: new Date(kstYesterdayEnd.getTime() - 9 * 60 * 60 * 1000),
  };
}
