"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Flame, Rocket, Search, ShoppingBag, Sparkles } from "lucide-react";
import type { ShoppingCategoryRow, ShoppingPlatform, ShoppingProductRow } from "@/lib/shopping";

function trackClick(productId: string) {
  try {
    const payload = JSON.stringify({ productId });
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/shopping/click", blob);
    } else {
      fetch("/api/shopping/click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Ignore analytics errors
  }
}

function ProductCard({ product }: { product: ShoppingProductRow }) {
  return (
    <a
      href={product.affiliateUrl}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      onClick={() => trackClick(product.id)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/50 transition hover:-translate-y-0.5 hover:border-rose-500/50 hover:bg-zinc-900"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-zinc-950">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-700">
            <ShoppingBag className="h-10 w-10" />
          </div>
        )}

        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {product.isDeal && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
              <Flame className="h-2.5 w-2.5" />
              특가
            </span>
          )}
          {product.isPinned && !product.isDeal && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950 shadow">
              <Sparkles className="h-2.5 w-2.5" />
              PICK
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="mb-1 flex items-center justify-between gap-2 text-[10px] text-zinc-400">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 font-bold ${
                product.platform === "aliexpress"
                  ? "bg-orange-500/20 text-orange-300"
                  : "bg-sky-500/15 text-sky-300"
              }`}
            >
              {product.platform === "aliexpress" ? "알리" : "쿠팡"}
            </span>
            <span className="truncate">{product.categoryName}</span>
          </div>
          {product.platform === "coupang" && product.isRocket && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-sky-500/15 px-1.5 py-0.5 font-semibold text-sky-300">
              <Rocket className="h-2.5 w-2.5" />
              로켓배송
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 min-h-[2.6em] text-xs font-medium leading-snug text-zinc-100 group-hover:text-rose-200 sm:text-[13px]">
          {product.title}
        </h3>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="text-sm font-bold text-white sm:text-base">
            {product.price > 0 ? `${product.price.toLocaleString()}원` : "가격 확인"}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-800 px-2 py-1 text-[10px] font-semibold text-zinc-200 transition group-hover:bg-rose-600 group-hover:text-white">
            보러가기
            <ExternalLink className="h-2.5 w-2.5" />
          </span>
        </div>
      </div>
    </a>
  );
}

export function ShoppingClient({
  categories,
  products,
}: {
  categories: ShoppingCategoryRow[];
  products: ShoppingProductRow[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedPlatform, setSelectedPlatform] = useState<"all" | ShoppingPlatform>("all");
  const [onlyRocket, setOnlyRocket] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"recommended" | "popular" | "price_asc" | "price_desc">(
    "recommended"
  );

  const dealProducts = useMemo(() => {
    return products.filter((p) => p.isDeal);
  }, [products]);

  const hasAliProducts = useMemo(
    () => products.some((p) => p.platform === "aliexpress"),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) return false;
      if (selectedPlatform !== "all" && p.platform !== selectedPlatform) return false;
      if (onlyRocket && !p.isRocket) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === "popular") {
      sorted.sort(
        (a, b) =>
          b.clickCount - a.clickCount ||
          Number(b.isPinned) - Number(a.isPinned) ||
          a.sortOrder - b.sortOrder
      );
    } else if (sort === "price_asc") {
      sorted.sort(
        (a, b) =>
          (a.price || Number.MAX_SAFE_INTEGER) - (b.price || Number.MAX_SAFE_INTEGER) ||
          a.sortOrder - b.sortOrder
      );
    } else if (sort === "price_desc") {
      sorted.sort((a, b) => b.price - a.price || a.sortOrder - b.sortOrder);
    } else {
      sorted.sort(
        (a, b) =>
          Number(b.isPinned) - Number(a.isPinned) ||
          a.sortOrder - b.sortOrder ||
          Number(b.isDeal) - Number(a.isDeal) ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return sorted;
  }, [products, selectedCategory, selectedPlatform, onlyRocket, query, sort]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
            <ShoppingBag className="h-6 w-6 text-rose-400" />
            밤의 쇼핑
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            밤의 백과가 엄선한 어른들의 라이프스타일 · 활력 · 무드 추천 아이템
          </p>
        </div>
        <span className="text-xs text-zinc-500">전체 {products.length.toLocaleString()}개 상품</span>
      </div>

      {/* Affiliate Disclosure (clearly visible, calm styling) */}
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-4 py-2.5 text-center text-xs text-zinc-300">
        이 포스팅은 쿠팡 파트너스 및 알리익스프레스 어필리에이트 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
        <span className="ml-2 hidden text-zinc-500 sm:inline">
          · 가격 및 재고는 각 쇼핑몰 기준과 다를 수 있습니다.
        </span>
      </div>

      {/* Special Deals Section */}
      {dealProducts.length > 0 && (
        <section className="space-y-3 rounded-3xl border border-rose-500/25 bg-gradient-to-br from-rose-950/30 via-zinc-900/40 to-zinc-950 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-white">
              <Flame className="h-4 w-4 text-rose-400" />
              오늘의 특가 상품
            </h2>
            <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
              {dealProducts.length}개 특가
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {dealProducts.map((product) => (
              <ProductCard key={`deal-${product.id}`} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Category Tabs & Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCategory === "all"
                ? "border-rose-500 bg-rose-600 text-white"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-600 hover:text-white"
            }`}
          >
            전체
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat.slug
                  ? "border-rose-500 bg-rose-600 text-white"
                  : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="상품명 검색..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>

          {hasAliProducts && (
            <div className="inline-flex items-center rounded-xl border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]">
              {(
                [
                  { id: "all", label: "전체 몰" },
                  { id: "coupang", label: "쿠팡" },
                  { id: "aliexpress", label: "알리" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlatform(tab.id);
                    if (tab.id === "aliexpress") setOnlyRocket(false);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    selectedPlatform === tab.id
                      ? tab.id === "aliexpress"
                        ? "bg-orange-500/20 text-orange-300"
                        : "bg-zinc-800 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {selectedPlatform !== "aliexpress" && (
            <button
              type="button"
              onClick={() => setOnlyRocket((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                onlyRocket
                  ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Rocket className="h-3.5 w-3.5" />
              로켓배송만
            </button>
          )}

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 outline-none focus:border-rose-500"
          >
            <option value="recommended">추천순</option>
            <option value="popular">인기 클릭순</option>
            <option value="price_asc">낮은 가격순</option>
            <option value="price_desc">높은 가격순</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/30 py-16 text-center text-sm text-zinc-500">
          {products.length === 0
            ? "아직 등록된 상품이 없습니다. 관리자 페이지에서 상품을 추가해주세요."
            : "조건에 맞는 상품이 없습니다."}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
