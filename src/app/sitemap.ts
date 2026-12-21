import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bam100.xyz";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/dictionary`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/stories`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/guides`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/quiz`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/support`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.5 },
    { url: `${BASE_URL}/support/notices`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.5 },
    { url: `${BASE_URL}/support/faq`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/support/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/policies/terms`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE_URL}/policies/privacy`, changeFrequency: "monthly", priority: 0.3 },
  ];

  try {
    const [terms, stories, guides, notices, quizzes] = await Promise.all([
      prisma.term.findMany({
        where: { status: "APPROVED" },
        select: { id: true, updatedAt: true },
        orderBy: { approvedAt: "desc" },
      }),
      prisma.storyPost.findMany({
        where: { isVisible: true },
        select: { id: true, updatedAt: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.guidePost.findMany({
        where: { isVisible: true },
        select: { id: true, updatedAt: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.notice.findMany({
        where: { isVisible: true },
        select: { id: true, updatedAt: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.quizSet.findMany({
        where: { isActive: true },
        select: { id: true, updatedAt: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    return [
      ...staticRoutes,
      ...quizzes.map((q) => ({
        url: `${BASE_URL}/quiz/${q.id}`,
        lastModified: q.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.85,
      })),
      ...terms.map((t) => ({
        url: `${BASE_URL}/terms/${t.id}`,
        lastModified: t.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...stories.map((s) => ({
        url: `${BASE_URL}/stories/${s.id}`,
        lastModified: s.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.8,
      })),
      ...guides.map((g) => ({
        url: `${BASE_URL}/guides/${g.id}`,
        lastModified: g.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.85,
      })),
      ...notices.map((n) => ({
        url: `${BASE_URL}/support/notices/${n.id}`,
        lastModified: n.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
