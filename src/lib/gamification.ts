export interface TitleTier {
  minXp: number;
  name: string;
  colorClass: string;
}

export const TITLE_TIERS: TitleTier[] = [
  { minXp: 3000, name: "전설의 편찬자", colorClass: "bg-amber-500/15 text-amber-300 border-amber-500/40" },
  { minXp: 1500, name: "성인어 마스터", colorClass: "bg-orange-500/15 text-orange-300 border-orange-500/40" },
  { minXp: 700, name: "밤의 지식인", colorClass: "bg-purple-500/15 text-purple-300 border-purple-500/40" },
  { minXp: 300, name: "수다쟁이 백과", colorClass: "bg-blue-500/15 text-blue-300 border-blue-500/40" },
  { minXp: 100, name: "용어 탐험가", colorClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" },
  { minXp: 0, name: "호기심 새싹", colorClass: "bg-zinc-500/15 text-zinc-300 border-zinc-500/40" },
];

export function getTitleByXp(xp: number): TitleTier {
  return TITLE_TIERS.find((tier) => xp >= tier.minXp) ?? TITLE_TIERS[TITLE_TIERS.length - 1];
}

export function calculateLevel(xp: number, approvedTermCount: number): number {
  const xpLevel = Math.floor(xp / 100) + 1;
  const termBonus = Math.floor(approvedTermCount / 2);
  return Math.max(1, Math.min(99, xpLevel + termBonus));
}
