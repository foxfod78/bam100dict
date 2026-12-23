import { prisma } from "./prisma";
import { calculateLevel, getTitleByXp } from "./gamification";

export interface ConsultCategoryDef {
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}

export const CONSULT_CATEGORIES: ConsultCategoryDef[] = [
  {
    slug: "love",
    label: "연애 · 썸 · 이별",
    shortLabel: "연애·썸",
    description: "소개팅 애프터, 권태기, 결혼 온도차, 이별 정리 고민",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  {
    slug: "intimacy",
    label: "성관계 · 테크닉",
    shortLabel: "성관계",
    description: "빈도 차이, 전희·소통, 오르가슴 갭, 첫 경험 고민",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
  {
    slug: "health",
    label: "성건강 · 피임 · 증상",
    shortLabel: "성건강",
    description: "피임법, 성병 검사 시기, 통증·증상, 비뇨기/산부인과 고민",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  {
    slug: "work-life",
    label: "직장 · 인간관계",
    shortLabel: "직장·관계",
    description: "권고사직, 상사 갈등, 친구 관계, 멘탈 관리 고민",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  {
    slug: "finance",
    label: "재테크 · 경제 · 법",
    shortLabel: "재테크·법",
    description: "전세사기 의심, 대출/저축, 법적 대응, 사기 예방 고민",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  {
    slug: "etc",
    label: "기타 비밀 고민",
    shortLabel: "기타",
    description: "어디에도 분류하기 애매한 어른들의 솔직한 고민",
    badgeClass: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  },
];

export const CONSULT_CATEGORY_MAP = new Map(CONSULT_CATEGORIES.map((c) => [c.slug, c]));

export function isValidConsultCategory(slug: string): boolean {
  return CONSULT_CATEGORY_MAP.has(slug);
}

export function getConsultCategory(slug: string): ConsultCategoryDef {
  return (
    CONSULT_CATEGORY_MAP.get(slug) ??
    CONSULT_CATEGORIES[CONSULT_CATEGORIES.length - 1]
  );
}

export function needsDisclaimer(categorySlug: string): boolean {
  return categorySlug === "health" || categorySlug === "finance";
}

export const CONSULT_XP = {
  QUESTION: 10,
  ANSWER: 15,
  ACCEPTED: 40,
} as const;

export async function awardUserXp(userId: string, amount: number, _reason?: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, approvedTermCount: true },
    });
    if (!user) return;
    const nextXp = Math.max(0, user.xp + amount);
    const nextLevel = calculateLevel(nextXp, user.approvedTermCount);
    const nextTitle = getTitleByXp(nextXp).name;
    await prisma.user.update({
      where: { id: userId },
      data: {
        xp: nextXp,
        level: nextLevel,
        titleName: nextTitle,
      },
    });
  } catch (err) {
    console.error("awardUserXp error:", err);
  }
}
