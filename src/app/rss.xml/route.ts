import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripHtmlToText } from "@/lib/html";

export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bam100.xyz";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const globalForRss = globalThis as unknown as {
  __bam100RssCache?: {
    xml: string;
    expiresAt: number;
  };
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function xmlResponse(xml: string) {
  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

export async function GET() {
  const nowMs = Date.now();
  const cached = globalForRss.__bam100RssCache;
  if (cached && cached.expiresAt > nowMs) {
    return xmlResponse(cached.xml);
  }

  try {
    const [terms, guides, stories, consults] = await Promise.all([
      prisma.term.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
        select: { id: true, word: true, summary: true, approvedAt: true, createdAt: true },
        take: 40,
      }),
      prisma.guidePost.findMany({
        where: { isVisible: true },
        orderBy: { seqNo: "desc" },
        select: { id: true, title: true, content: true, createdAt: true },
        take: 30,
      }),
      prisma.storyPost.findMany({
        where: { isVisible: true },
        orderBy: { seqNo: "desc" },
        select: { id: true, title: true, content: true, createdAt: true },
        take: 30,
      }),
      prisma.consultQuestion.findMany({
        where: { isVisible: true },
        orderBy: { seqNo: "desc" },
        select: { id: true, title: true, content: true, createdAt: true },
        take: 25,
      }),
    ]);

    const items: Array<{
      title: string;
      link: string;
      description: string;
      pubDate: Date;
    }> = [
      ...guides.map((g) => ({
        title: `[밤의 칼럼] ${g.title}`,
        link: `${BASE_URL}/guides/${g.id}`,
        description: stripHtmlToText(g.content).slice(0, 200),
        pubDate: g.createdAt,
      })),
      ...stories.map((s) => ({
        title: `[밤의 이야기] ${s.title}`,
        link: `${BASE_URL}/stories/${s.id}`,
        description: s.content.replace(/\s+/g, " ").trim().slice(0, 200),
        pubDate: s.createdAt,
      })),
      ...consults.map((c) => ({
        title: `[밤의 상담소] ${c.title}`,
        link: `${BASE_URL}/consult/${c.id}`,
        description: c.content.replace(/\s+/g, " ").trim().slice(0, 200),
        pubDate: c.createdAt,
      })),
      ...terms.map((t) => ({
        title: `${t.word} 뜻 · 의미`,
        link: `${BASE_URL}/terms/${t.id}`,
        description: t.summary,
        pubDate: t.approvedAt ?? t.createdAt,
      })),
    ]
      .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime())
      .slice(0, 100);

    const itemsXml = items
      .map(
        (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <description>${escapeXml(item.description)}</description>
      <pubDate>${item.pubDate.toUTCString()}</pubDate>
    </item>`
      )
      .join("\n");

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>밤의 백과 - 성인 용어 · 지식 오픈 사전</title>
    <link>${BASE_URL}</link>
    <atom:link href="${BASE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    <description>궁금했지만 물어보기 어려웠던 성인 용어, 연애 신조어, 밤문화 은어, 실용 밤의 칼럼을 한곳에서 찾아보는 오픈 백과사전</description>
    <language>ko</language>
    <lastBuildDate>${new Date(nowMs).toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

    globalForRss.__bam100RssCache = {
      xml: rssXml,
      expiresAt: nowMs + CACHE_TTL_MS,
    };

    return xmlResponse(rssXml);
  } catch (error) {
    console.error("RSS generation error:", error);
    if (cached) {
      return xmlResponse(cached.xml);
    }
    return NextResponse.json({ error: "RSS 피드 생성 중 오류가 발생했습니다." }, { status: 500 });
  }
}
