import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCoupangConfigStatus, saveCoupangCredentials } from "@/lib/coupang";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const status = await getCoupangConfigStatus();
  return NextResponse.json(status);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const accessKey = String(body.accessKey ?? "").trim();
    const secretKey = String(body.secretKey ?? "").trim();

    if (!accessKey || !secretKey) {
      return NextResponse.json(
        { error: "Access Key와 Secret Key를 모두 입력해주세요." },
        { status: 400 }
      );
    }

    await saveCoupangCredentials(accessKey, secretKey);
    const status = await getCoupangConfigStatus();
    return NextResponse.json({ ok: true, status });
  } catch (error) {
    console.error("Save Coupang config error:", error);
    return NextResponse.json({ error: "API 키 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
