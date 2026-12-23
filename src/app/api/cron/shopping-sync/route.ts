import { NextResponse } from "next/server";
import { runShoppingSync } from "@/lib/shopping-sync";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = req.headers.get("authorization") || "";
    const querySecret = searchParams.get("secret") || "";
    if (authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const force = searchParams.get("force") === "1";
  const result = await runShoppingSync(force);
  return NextResponse.json(result);
}
