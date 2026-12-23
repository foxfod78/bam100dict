import * as webpush from "web-push";
import { prisma } from "./prisma";

const VAPID_PUBLIC_KEY_CONFIG = "vapid_public_key";
const VAPID_PRIVATE_KEY_CONFIG = "vapid_private_key";
const USER_PUSH_PREF_PREFIX = "push_pref:";
const ADMIN_PUSH_HISTORY_CONFIG = "admin_push_history";
const MAX_PUSH_HISTORY_ITEMS = 200;

export interface PushBroadcastLog {
  id: string;
  sentAt: string;
  targetCount: number;
  sentCount: number;
  failedCount: number;
  cleanedCount: number;
  title: string;
  body: string;
  url: string;
  senderId: string;
  senderNickname: string;
}

export interface UserPushPreferences {
  comment: boolean;
  like: boolean;
}

export type PushNotificationKind = "comment" | "like";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  icon?: string;
}

export async function getVapidKeys(): Promise<{
  publicKey: string;
  privateKey: string;
}> {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    };
  }

  const rows = await prisma.siteConfig.findMany({
    where: { key: { in: [VAPID_PUBLIC_KEY_CONFIG, VAPID_PRIVATE_KEY_CONFIG] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const existingPub = map.get(VAPID_PUBLIC_KEY_CONFIG);
  const existingPriv = map.get(VAPID_PRIVATE_KEY_CONFIG);

  if (existingPub && existingPriv) {
    return { publicKey: existingPub, privateKey: existingPriv };
  }

  const generated = webpush.generateVAPIDKeys();
  await prisma.$transaction([
    prisma.siteConfig.upsert({
      where: { key: VAPID_PUBLIC_KEY_CONFIG },
      update: { value: generated.publicKey },
      create: { key: VAPID_PUBLIC_KEY_CONFIG, value: generated.publicKey },
    }),
    prisma.siteConfig.upsert({
      where: { key: VAPID_PRIVATE_KEY_CONFIG },
      update: { value: generated.privateKey },
      create: { key: VAPID_PRIVATE_KEY_CONFIG, value: generated.privateKey },
    }),
  ]);

  return generated;
}

export async function getConfiguredWebPush() {
  const { publicKey, privateKey } = await getVapidKeys();
  webpush.setVapidDetails("mailto:biz@bam100.xyz", publicKey, privateKey);
  return { webpush, publicKey };
}

export async function getUserPushPreferences(userId: string): Promise<UserPushPreferences> {
  try {
    const row = await prisma.siteConfig.findUnique({
      where: { key: `${USER_PUSH_PREF_PREFIX}${userId}` },
    });
    if (!row) return { comment: true, like: true };
    const parsed = JSON.parse(row.value) as Partial<UserPushPreferences>;
    return {
      comment: typeof parsed.comment === "boolean" ? parsed.comment : true,
      like: typeof parsed.like === "boolean" ? parsed.like : true,
    };
  } catch {
    return { comment: true, like: true };
  }
}

export async function setUserPushPreferences(
  userId: string,
  partial: Partial<UserPushPreferences>
): Promise<UserPushPreferences> {
  const current = await getUserPushPreferences(userId);
  const next: UserPushPreferences = {
    comment: typeof partial.comment === "boolean" ? partial.comment : current.comment,
    like: typeof partial.like === "boolean" ? partial.like : current.like,
  };
  await prisma.siteConfig.upsert({
    where: { key: `${USER_PUSH_PREF_PREFIX}${userId}` },
    update: { value: JSON.stringify(next) },
    create: { key: `${USER_PUSH_PREF_PREFIX}${userId}`, value: JSON.stringify(next) },
  });
  return next;
}

function truncateText(text: string, maxLen: number): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen)}…`;
}

export async function sendPushToUser(
  userId: string | null | undefined,
  payload: PushPayload,
  kind: PushNotificationKind
): Promise<void> {
  if (!userId) return;

  try {
    const prefs = await getUserPushPreferences(userId);
    if (!prefs[kind]) return;

    const subscriptions = await prisma.pushSubscription.findMany({
      where: { userId },
    });
    if (subscriptions.length === 0) return;

    const { webpush: wp } = await getConfiguredWebPush();
    const message = JSON.stringify({
      title: truncateText(payload.title, 60),
      body: truncateText(payload.body, 110),
      url: payload.url || "/",
      icon: payload.icon || "/icons/icon-192.png",
    });

    const expiredIds: string[] = [];
    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await wp.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            message
          );
        } catch (err: unknown) {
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
  } catch (error) {
    console.error("sendPushToUser error:", error);
  }
}

export async function getAdminPushHistory(): Promise<PushBroadcastLog[]> {
  try {
    const row = await prisma.siteConfig.findUnique({
      where: { key: ADMIN_PUSH_HISTORY_CONFIG },
    });
    if (!row) return [];
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? (parsed as PushBroadcastLog[]) : [];
  } catch {
    return [];
  }
}

export async function appendAdminPushHistory(
  entry: Omit<PushBroadcastLog, "id" | "sentAt">
): Promise<PushBroadcastLog> {
  const newLog: PushBroadcastLog = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sentAt: new Date().toISOString(),
  };
  const current = await getAdminPushHistory();
  const next = [newLog, ...current].slice(0, MAX_PUSH_HISTORY_ITEMS);
  await prisma.siteConfig.upsert({
    where: { key: ADMIN_PUSH_HISTORY_CONFIG },
    update: { value: JSON.stringify(next) },
    create: { key: ADMIN_PUSH_HISTORY_CONFIG, value: JSON.stringify(next) },
  });
  return newLog;
}
