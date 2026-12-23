import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getAdminPushHistory } from "@/lib/push";
import { AdminPushManager } from "@/components/AdminPushManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "푸시 알림 발송 | 관리자",
};

export default async function AdminPushPage() {
  const [subscriberCount, history] = await Promise.all([
    prisma.pushSubscription.count(),
    getAdminPushHistory(),
  ]);
  return (
    <AdminPushManager
      initialSubscriberCount={subscriberCount}
      initialHistory={history}
    />
  );
}
