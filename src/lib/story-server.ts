import { cookies } from "next/headers";
import { STORY_VISITOR_COOKIE } from "./story";

export async function getOrCreateStoryVisitorKey(): Promise<{
  visitorKey: string;
  isNew: boolean;
}> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(STORY_VISITOR_COOKIE)?.value;
  if (existing && existing.length >= 8) {
    return { visitorKey: existing, isNew: false };
  }
  const created = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  return { visitorKey: created, isNew: true };
}

export function attachVisitorCookie(
  res: Response,
  visitorKey: string,
  isNew: boolean
) {
  if (!isNew) return;
  const maxAge = 60 * 60 * 24 * 365;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.headers.append(
    "Set-Cookie",
    `${STORY_VISITOR_COOKIE}=${visitorKey}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`
  );
}
