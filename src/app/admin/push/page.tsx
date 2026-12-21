import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { AdminPushManager } from "@/components/AdminPushManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "푸시 알림 발송 | 관리자",
};

export default async function AdminPushPage() {
  const subscriberCount = await prisma.pushSubscription.count();
  return <AdminPushManager initialSubscriberCount={subscriberCount} />;
}
