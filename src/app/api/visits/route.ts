import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getKstDateKey } from "@/lib/date";
import { logAnalyticsEvent } from "@/lib/analytics";

const VISIT_COOKIE = "bam100_visit_date";
const EVER_VISITED_COOKIE = "bam100_ever_visited";

export async function POST() {
  try {
    const todayKey = getKstDateKey();
    const cookieStore = await cookies();
    const lastVisit = cookieStore.get(VISIT_COOKIE)?.value;
    const everVisited = cookieStore.get(EVER_VISITED_COOKIE)?.value;

    if (lastVisit === todayKey) {
      return NextResponse.json({ counted: false, dateKey: todayKey });
    }

    await prisma.dailyVisitStat.upsert({
      where: { dateKey: todayKey },
      update: { count: { increment: 1 } },
      create: { dateKey: todayKey, count: 1 },
    });

    if (!everVisited) {
      await logAnalyticsEvent("NEW_VISIT", todayKey);
      cookieStore.set(EVER_VISITED_COOKIE, "1", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 365 * 2,
      });
    }

    cookieStore.set(VISIT_COOKIE, todayKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return NextResponse.json({ counted: true, dateKey: todayKey, isNew: !everVisited });
  } catch (error) {
    console.error("Visit count error:", error);
    return NextResponse.json({ counted: false }, { status: 500 });
  }
}
