import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  appendAdminPushHistory,
  getAdminPushHistory,
  getConfiguredWebPush,
} from "@/lib/push";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const [count, history] = await Promise.all([
    prisma.pushSubscription.count(),
    getAdminPushHistory(),
  ]);
  return NextResponse.json({ subscriberCount: count, history });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title ?? "").trim() || "밤의 백과";
    const message = String(body.body ?? "").trim();
    const url = String(body.url ?? "/").trim() || "/";

    if (!message) {
      return NextResponse.json({ error: "알림 내용을 입력해주세요." }, { status: 400 });
    }

    const { webpush } = await getConfiguredWebPush();
    const subscriptions = await prisma.pushSubscription.findMany();

    let sent = 0;
    let failed = 0;
    const expiredIds: string[] = [];

    const payload = JSON.stringify({
      title,
      body: message,
      url,
      icon: "/icons/icon-192.png",
    });

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload
          );
          sent++;
        } catch (err: unknown) {
          failed++;
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            expiredIds.push(sub.id);
          }
        }
      })
    );

    if (expiredIds.length > 0) {
      await prisma.pushSubscription.deleteMany({
        where: { id: { in: expiredIds } },
      });
    }

    const log = await appendAdminPushHistory({
      targetCount: subscriptions.length,
      sentCount: sent,
      failedCount: failed,
      cleanedCount: expiredIds.length,
      title,
      body: message,
      url,
      senderId: user.id,
      senderNickname: user.nickname,
    });

    return NextResponse.json({
      sent,
      failed,
      cleaned: expiredIds.length,
      targetCount: subscriptions.length,
      subscriberCount: Math.max(0, subscriptions.length - expiredIds.length),
      log,
    });
  } catch (error) {
    console.error("Send push error:", error);
    return NextResponse.json({ error: "푸시 발송 중 오류가 발생했습니다." }, { status: 500 });
  }
}
