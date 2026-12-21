import * as webpush from "web-push";
import { prisma } from "./prisma";

const VAPID_PUBLIC_KEY_CONFIG = "vapid_public_key";
const VAPID_PRIVATE_KEY_CONFIG = "vapid_private_key";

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
