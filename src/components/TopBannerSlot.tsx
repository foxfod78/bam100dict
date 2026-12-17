"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PublicBannerItem {
  id: string;
  sortOrder: number;
  title: string | null;
  imageUrl: string;
  linkUrl: string | null;
}

interface TopBannerSlotProps {
  slotMode: string;
  banners: PublicBannerItem[];
  adCode: string;
}

function AdCodeSlot({ adCode }: { adCode: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = "";
    const range = document.createRange();
    const fragment = range.createContextualFragment(adCode);
    el.appendChild(fragment);
  }, [adCode]);

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-3 text-center">
      <div className="mb-1 text-right text-[10px] uppercase tracking-wider text-zinc-500">AD</div>
      <div ref={containerRef} className="min-h-[90px] w-full" />
    </div>
  );
}

export function TopBannerSlot({ slotMode, banners, adCode }: TopBannerSlotProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slotMode !== "IMAGE_SLIDER" || banners.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slotMode, banners.length, paused]);

  if (slotMode === "HIDDEN") return null;

  if (slotMode === "AD_CODE") {
    if (!adCode.trim()) return null;
    return <AdCodeSlot adCode={adCode} />;
  }

  if (banners.length === 0) return null;

  const safeIndex = index % banners.length;
  const current = banners[safeIndex];
  const isExternal = current.linkUrl?.startsWith("http");

  const imageElement = (
    <img
      src={current.imageUrl}
      alt={current.title ?? "배너 이미지"}
      className="h-36 w-full object-cover sm:h-52 md:h-64"
    />
  );

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-900 shadow-lg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {current.linkUrl ? (
        isExternal ? (
          <a href={current.linkUrl} target="_blank" rel="noopener noreferrer" className="block">
            {imageElement}
          </a>
        ) : (
          <Link href={current.linkUrl} className="block">
            {imageElement}
          </Link>
        )
      ) : (
        imageElement
      )}

      {banners.length > 1 && (
        <>
          <button
            type="button"
            aria-label="이전 배너"
            onClick={() => setIndex((prev) => (prev - 1 + banners.length) % banners.length)}
            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/75"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="다음 배너"
            onClick={() => setIndex((prev) => (prev + 1) % banners.length)}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/75"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 backdrop-blur-sm">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                aria-label={`${i + 1}번 배너`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all ${
                  i === safeIndex ? "w-5 bg-rose-500" : "w-2 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
