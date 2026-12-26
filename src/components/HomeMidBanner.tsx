import Link from "next/link";
import type { HomeMidBannerConfig } from "@/lib/home-mid-banner";

export function HomeMidBanner({ config }: { config: HomeMidBannerConfig }) {
  if (!config.enabled) return null;

  const desktopSrc = config.desktopImageUrl || config.mobileImageUrl;
  const mobileSrc = config.mobileImageUrl || config.desktopImageUrl;
  if (!desktopSrc && !mobileSrc) return null;

  const altText = config.title || "서비스 배너";
  const isExternal = /^https?:\/\//i.test(config.linkUrl);

  const inner = (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900 shadow-sm sm:rounded-3xl">
      {/* Desktop */}
      <div className="hidden w-full sm:block" style={{ height: `${config.desktopHeight}px` }}>
        <img
          src={desktopSrc}
          alt={altText}
          className="h-full w-full object-cover"
        />
      </div>
      {/* Mobile */}
      <div className="block w-full sm:hidden" style={{ height: `${config.mobileHeight}px` }}>
        <img
          src={mobileSrc}
          alt={altText}
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );

  if (!config.linkUrl) {
    return inner;
  }

  if (isExternal) {
    return (
      <a
        href={config.linkUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block transition hover:opacity-95"
      >
        {inner}
      </a>
    );
  }

  return (
    <Link href={config.linkUrl} className="block transition hover:opacity-95">
      {inner}
    </Link>
  );
}
