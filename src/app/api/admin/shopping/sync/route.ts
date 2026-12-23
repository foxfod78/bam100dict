import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getShoppingSyncConfig,
  runShoppingSync,
  saveShoppingSyncConfig,
} from "@/lib/shopping-sync";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const config = await getShoppingSyncConfig();
  return NextResponse.json({ config });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === "run") {
      const result = await runShoppingSync(true);
      return NextResponse.json(result);
    }

    const config = await saveShoppingSyncConfig({
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
      runHoursKst: Array.isArray(body.runHoursKst) ? body.runHoursKst : undefined,
      itemsPerCategory:
        body.itemsPerCategory !== undefined ? Number(body.itemsPerCategory) : undefined,
    });

    return NextResponse.json({ ok: true, config });
  } catch (error) {
    console.error("Admin shopping sync error:", error);
    return NextResponse.json(
      { error: "스케줄러 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
