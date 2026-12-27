import { NextResponse } from "next/server";
import { runBotSchedules } from "@/lib/bot-runner";
import { runBotProfiles } from "@/lib/bot-profiles";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    const url = new URL(req.url);
    const querySecret = url.searchParams.get("secret");
    if (authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const [results, profileResults] = await Promise.all([
      runBotSchedules({ force: false }),
      runBotProfiles({ force: false }),
    ]);
    return NextResponse.json({
      ok: true,
      results,
      profileResults,
      executedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Cron bot run error:", error);
    return NextResponse.json({ error: "Bot cron execution failed" }, { status: 500 });
  }
}
