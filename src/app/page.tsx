import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { TopBannerSlot } from "@/components/TopBannerSlot";
import { RecentTermsSection } from "@/components/RecentTermsSection";
import { HomeMagsrvAd } from "@/components/HomeMagsrvAd";
import { HotRankingsSection, BoardRankSet, RankItem } from "@/components/HotRankingsSection";
import { getTitleByXp } from "@/lib/gamification";
import { getHomeMidBannerConfig } from "@/lib/home-mid-banner";
import { HomeMidBanner } from "@/components/HomeMidBanner";
import { stripHtmlToText } from "@/lib/html";
import { Search, Megaphone, Sparkles, Trophy } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

function formatKstDateTime(date: Date): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const mm = String(kst.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm} KST`;
}

export default async function HomePage() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    pinnedNotice,
    banners,
    bannerConfigs,
    recentTermsRaw,
    allApprovedTerms,
    recentViewEvents,
    recentLikeEvents,
    recentComments,
    topXpUsers,
    visibleStories,
    visibleGuides,
    homeMidBanner,
  ] = await Promise.all([
    prisma.notice.findFirst({
      where: { isPinned: true, isVisible: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: { id: true, sortOrder: true, title: true, imageUrl: true, linkUrl: true },
    }),
    prisma.siteConfig.findMany({
      where: { key: { in: ["banner_slot_mode", "banner_ad_code"] } },
    }),
    prisma.term.findMany({
      where: {
        status: "APPROVED",
        OR: [{ approvedAt: { gte: sevenDaysAgo } }, { createdAt: { gte: sevenDaysAgo } }],
      },
      orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { name: true } },
        author: { select: { nickname: true, level: true } },
      },
      take: 30,
    }),
    prisma.term.findMany({
      where: { status: "APPROVED" },
      include: {
        category: { select: { name: true } },
        _count: { select: { comments: true } },
      },
    }),
    prisma.viewEvent.groupBy({
      by: ["termId"],
      where: { createdAt: { gte: sevenDaysAgo } },
      _count: { termId: true },
    }),
    prisma.likeEvent.groupBy({
      by: ["termId"],
      where: { createdAt: { gte: sevenDaysAgo } },
      _count: { termId: true },
    }),
    prisma.comment.groupBy({
      by: ["termId"],
      where: { createdAt: { gte: sevenDaysAgo }, isBlinded: false },
      _count: { termId: true },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ xp: "desc" }, { approvedTermCount: "desc" }],
      select: {
        id: true,
        nickname: true,
        level: true,
        titleName: true,
        xp: true,
        approvedTermCount: true,
      },
      take: 10,
    }),
    prisma.storyPost.findMany({
      where: { isVisible: true },
      select: {
        id: true,
        title: true,
        viewCount: true,
        likeCount: true,
        createdAt: true,
        _count: { select: { comments: { where: { isVisible: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.guidePost.findMany({
      where: { isVisible: true },
      select: {
        id: true,
        title: true,
        viewCount: true,
        likeCount: true,
        createdAt: true,
        _count: { select: { comments: { where: { isVisible: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    getHomeMidBannerConfig(),
  ]);

  const bannerConfigMap = new Map(bannerConfigs.map((c) => [c.key, c.value]));
  const slotMode = bannerConfigMap.get("banner_slot_mode") ?? "IMAGE_SLIDER";
  const adCode = bannerConfigMap.get("banner_ad_code") ?? "";

  const recentTerms = recentTermsRaw.map((t) => ({
    id: t.id,
    word: t.word,
    summary: t.summary,
    categoryName: t.category.name,
    authorNickname: t.author.nickname,
    authorLevel: t.author.level,
    likeCount: t.likeCount,
    viewCount: t.viewCount,
  }));

  const viewEventMap = new Map(recentViewEvents.map((e) => [e.termId, e._count.termId]));
  const likeEventMap = new Map(recentLikeEvents.map((e) => [e.termId, e._count.termId]));
  const commentEventMap = new Map(recentComments.map((e) => [e.termId, e._count.termId]));

  const buildTermTop10 = (
    scoreFn: (t: (typeof allApprovedTerms)[number]) => number
  ): RankItem[] =>
    [...allApprovedTerms]
      .map((t) => ({
        id: t.id,
        title: t.word,
        score: scoreFn(t),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

  const termsRankSet: BoardRankSet = {
    viewTop10: buildTermTop10((t) => viewEventMap.get(t.id) ?? t.viewCount),
    likeTop10: buildTermTop10((t) => likeEventMap.get(t.id) ?? t.likeCount),
    commentTop10: buildTermTop10((t) => commentEventMap.get(t.id) ?? t._count.comments),
  };

  function buildBoardRankSet(
    rows: Array<{
      id: string;
      title: string;
      viewCount: number;
      likeCount: number;
      createdAt: Date;
      _count: { comments: number };
    }>
  ): BoardRankSet {
    const recent = rows.filter((r) => r.createdAt >= sevenDaysAgo);
    const pool = recent.length > 0 ? recent : rows;
    const rankBy = (fn: (r: (typeof rows)[number]) => number): RankItem[] =>
      [...pool]
        .map((r) => ({ id: r.id, title: r.title, score: fn(r) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
    return {
      viewTop10: rankBy((r) => r.viewCount),
      likeTop10: rankBy((r) => r.likeCount),
      commentTop10: rankBy((r) => r._count.comments),
    };
  }

  const storiesRankSet = buildBoardRankSet(visibleStories);
  const guidesRankSet = buildBoardRankSet(visibleGuides);

  return (
    <div className="space-y-10">
      <TopBannerSlot slotMode={slotMode} banners={banners} adCode={adCode} />

      {pinnedNotice && (
        <Link
          href={`/support/notices/${pinnedNotice.id}`}
          className="flex items-center gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 transition hover:border-amber-500/45 hover:bg-amber-500/15"
        >
          <Megaphone className="h-4 w-4 shrink-0 text-amber-400" />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">[공지] {pinnedNotice.title}</div>
            <p className="truncate text-xs text-amber-200/80">{stripHtmlToText(pinnedNotice.content)}</p>
          </div>
          <span className="shrink-0 text-xs font-medium text-amber-300">자세히 →</span>
        </Link>
      )}

      <section className="rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 p-6 sm:p-10">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-300">
            <Sparkles className="h-3.5 w-3.5" />
            쉽게 묻고 편하게 찾는 성인 오픈 지식사전
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
            궁금했지만 물어보기 어려웠던
            <br />
            성인 용어, 여기서 편하게 찾아보세요
          </h1>
          <p className="text-sm text-zinc-400 sm:text-base">
            검수된 용어 풀이부터 실용 지식, 가벼운 퀴즈까지 함께 만들어가는 19+ 오픈 백과입니다.
          </p>
        </div>

        <form action="/dictionary" method="GET" className="mt-6 flex max-w-2xl gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              name="q"
              placeholder="궁금한 용어나 키워드를 검색해 보세요 (예: 에어석션, 러브젤, 세이프워드)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-500"
          >
            사전 검색
          </button>
        </form>
      </section>

      <HomeMidBanner config={homeMidBanner} />

      <RecentTermsSection terms={recentTerms} />

      <HomeMagsrvAd />

      <HotRankingsSection
        calculatedAtLabel={formatKstDateTime(now)}
        terms={termsRankSet}
        stories={storiesRankSet}
        guides={guidesRankSet}
      />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">경험치 랭킹 회원</h2>
          </div>
          <span className="text-xs text-zinc-500">닉네임을 클릭하면 등록한 단어를 볼 수 있습니다.</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {topXpUsers.map((u, idx) => {
            const tier = getTitleByXp(u.xp);
            return (
              <Link
                key={u.id}
                href={`/users/${encodeURIComponent(u.nickname)}`}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4 transition hover:border-amber-500/40 hover:bg-zinc-900"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold ${
                      idx === 0
                        ? "bg-amber-500/20 text-amber-300"
                        : idx < 3
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-purple-300">
                    Lv.{u.level}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="truncate text-sm font-bold text-white">{u.nickname}</div>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${tier.colorClass}`}
                  >
                    {u.titleName}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-400">
                  <span>{u.xp.toLocaleString()} XP</span>
                  <span>단어 {u.approvedTermCount}개</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
