import { NextResponse } from "next/server";
import { logAnalyticsEvent, type AnalyticsEventType } from "@/lib/analytics";

const ALLOWED_CLIENT_EVENTS = new Set<AnalyticsEventType>(["QUIZ_START", "SHARE"]);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const eventType = String(body.eventType ?? "") as AnalyticsEventType;
    if (!ALLOWED_CLIENT_EVENTS.has(eventType)) {
      return NextResponse.json({ error: "Invalid eventType" }, { status: 400 });
    }
    const targetId = typeof body.targetId === "string" ? body.targetId.slice(0, 100) : undefined;
    const meta = typeof body.meta === "string" ? body.meta.slice(0, 100) : undefined;
    await logAnalyticsEvent(eventType, targetId, meta);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
