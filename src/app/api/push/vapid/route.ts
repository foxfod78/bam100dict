import { NextResponse } from "next/server";
import { getVapidKeys } from "@/lib/push";

export async function GET() {
  try {
    const { publicKey } = await getVapidKeys();
    return NextResponse.json({ publicKey });
  } catch (error) {
    console.error("Get VAPID key error:", error);
    return NextResponse.json({ error: "푸시 키 조회에 실패했습니다." }, { status: 500 });
  }
}
