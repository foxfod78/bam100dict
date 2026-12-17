import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { AdminBannerManager } from "@/components/AdminBannerManager";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/");
  }

  const [banners, configs] = await Promise.all([
    prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
    prisma.siteConfig.findMany({
      where: { key: { in: ["banner_slot_mode", "banner_ad_code"] } },
    }),
  ]);

  const configMap = new Map(configs.map((c) => [c.key, c.value]));

  return (
    <div>
      <AdminNav />
      <AdminBannerManager
        initialBanners={banners}
        initialSlotMode={configMap.get("banner_slot_mode") ?? "IMAGE_SLIDER"}
        initialAdCode={configMap.get("banner_ad_code") ?? ""}
      />
    </div>
  );
}
