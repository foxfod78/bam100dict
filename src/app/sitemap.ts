import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bam100.xyz";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const globalForSitemap = globalThis as unknown as {
  __bam100SitemapCache?: {
    data: MetadataRoute.Sitemap;
    expiresAt: number;
  };
};

function buildStaticRoutes(now: Date): MetadataRoute.Sitemap {
  return [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/dictionary`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/stories`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/guides`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/consult`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/quiz`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/shopping`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/support`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${BASE_URL}/support/notices`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${BASE_URL}/support/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/support/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/policies/terms`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE_URL}/policies/privacy`, changeFrequency: "monthly", priority: 0.3 },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const nowMs = Date.now();
  const cached = globalForSitemap.__bam100SitemapCache;
  if (cached && cached.expiresAt > nowMs) {
    return cached.data;
  }

  const staticRoutes = buildStaticRoutes(new Date(nowMs));

  try {
    const [terms, stories, guides, consults, notices, quizzes] = await Promise.all([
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
      prisma.consultQuestion.findMany({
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

    const result: MetadataRoute.Sitemap = [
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
      ...consults.map((c) => ({
        url: `${BASE_URL}/consult/${c.id}`,
        lastModified: c.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.8,
      })),
      ...notices.map((n) => ({
        url: `${BASE_URL}/support/notices/${n.id}`,
        lastModified: n.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
    ];

    globalForSitemap.__bam100SitemapCache = {
      data: result,
      expiresAt: nowMs + CACHE_TTL_MS,
    };

    return result;
  } catch (error) {
    console.error("Sitemap generation error:", error);
    // Serve last known good cached sitemap on transient DB errors
    if (cached) {
      return cached.data;
    }
    return staticRoutes;
  }
}
