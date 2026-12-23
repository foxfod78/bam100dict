import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserPushPreferences, setUserPushPreferences } from "@/lib/push";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const preferences = await getUserPushPreferences(user.id);
  return NextResponse.json({ preferences });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const partial: { comment?: boolean; like?: boolean } = {};
    if (typeof body.comment === "boolean") partial.comment = body.comment;
    if (typeof body.like === "boolean") partial.like = body.like;

    const preferences = await setUserPushPreferences(user.id, partial);
    return NextResponse.json({ ok: true, preferences });
  } catch (error) {
    console.error("Update push preferences error:", error);
    return NextResponse.json({ error: "알림 설정 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
