"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { ShoppingCategoryRow, ShoppingPlatform, ShoppingProductRow } from "@/lib/shopping";
import type { CoupangSearchProduct } from "@/lib/coupang";
import type { ShoppingSyncConfig } from "@/lib/shopping-sync";

const PRESET_HOURS = [0, 3, 6, 9, 12, 15, 18, 21];

function formatKstTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

interface ConfigStatus {
  configured: boolean;
  source: "env" | "db" | "none";
  accessKeyMasked: string;
  searchQuota: { limit: number; used: number; remaining: number };
  deeplinkQuota: { limit: number; used: number; remaining: number };
}

export function AdminShoppingManager({
  initialConfig,
  initialSyncConfig,
  initialCategories,
  initialProducts,
}: {
  initialConfig: ConfigStatus;
  initialSyncConfig: ShoppingSyncConfig;
  initialCategories: ShoppingCategoryRow[];
  initialProducts: ShoppingProductRow[];
}) {
  const [config, setConfig] = useState<ConfigStatus>(initialConfig);
  const [syncConfig, setSyncConfig] = useState<ShoppingSyncConfig>(initialSyncConfig);
  const [savingSync, setSavingSync] = useState(false);
  const [runningSync, setRunningSync] = useState(false);
  const [categories, setCategories] = useState<ShoppingCategoryRow[]>(initialCategories);
  const [products, setProducts] = useState<ShoppingProductRow[]>(initialProducts);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // API keys form
  const [accessKey, setAccessKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [savingKeys, setSavingKeys] = useState(false);

  // URL import form
  const [urlInput, setUrlInput] = useState("");
  const [parsingUrl, setParsingUrl] = useState(false);
  const [urlWarning, setUrlWarning] = useState("");
  const [draftProduct, setDraftProduct] = useState<{
    externalProductId: string;
    categoryId: string;
    title: string;
    price: string;
    imageUrl: string;
    affiliateUrl: string;
    originUrl: string;
    isRocket: boolean;
    isDeal: boolean;
    isPinned: boolean;
  } | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  // Keyword search form
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchCategoryId, setSearchCategoryId] = useState(initialCategories[0]?.id || "");
  const [searchIsDeal, setSearchIsDeal] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<CoupangSearchProduct[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importingSearch, setImportingSearch] = useState(false);

  // Manual affiliate link form (AliExpress / Coupang)
  const [manualPlatform, setManualPlatform] = useState<ShoppingPlatform>("aliexpress");
  const [manualCategoryId, setManualCategoryId] = useState(initialCategories[0]?.id || "");
  const [manualTitle, setManualTitle] = useState("");
  const [manualPrice, setManualPrice] = useState("");
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [manualAffiliateUrl, setManualAffiliateUrl] = useState("");
  const [manualIsRocket, setManualIsRocket] = useState(false);
  const [manualIsDeal, setManualIsDeal] = useState(false);
  const [manualIsPinned, setManualIsPinned] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [fetchingManualMeta, setFetchingManualMeta] = useState(false);
  const [manualMetaWarning, setManualMetaWarning] = useState("");
  const [manualExternalId, setManualExternalId] = useState("");
  const [manualOriginUrl, setManualOriginUrl] = useState("");

  // Ordering state
  const [reordering, setReordering] = useState(false);

  // New category form
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [catNotice, setCatNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [savingCat, setSavingCat] = useState(false);

  async function reloadProducts() {
    const res = await fetch("/api/admin/shopping/products");
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products || []);
    }
  }

  async function handleSaveKeys(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setSavingKeys(true);
    try {
      const res = await fetch("/api/admin/shopping/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessKey, secretKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "API 키 저장 실패" });
        return;
      }
      setConfig(data.status);
      setAccessKey("");
      setSecretKey("");
      setNotice({ type: "ok", text: "쿠팡 파트너스 API 키가 저장되었습니다." });
    } finally {
      setSavingKeys(false);
    }
  }

  function toggleSyncHour(hour: number) {
    setSyncConfig((prev) => {
      const exists = prev.runHoursKst.includes(hour);
      const next = exists
        ? prev.runHoursKst.filter((h) => h !== hour)
        : [...prev.runHoursKst, hour].sort((a, b) => a - b);
      return { ...prev, runHoursKst: next };
    });
  }

  async function handleToggleSyncEnabled() {
    const nextEnabled = !syncConfig.enabled;
    setNotice(null);
    setSavingSync(true);
    try {
      const res = await fetch("/api/admin/shopping/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "자동 수집 상태 변경 실패" });
        return;
      }
      if (data.config) setSyncConfig(data.config);
      setNotice({
        type: "ok",
        text: nextEnabled
          ? "API 자동 수집이 ON 되었습니다. 설정된 시간에 자동으로 상품을 가져옵니다."
          : "API 자동 수집이 OFF 되었습니다. 수동 등록한 상품만 노출됩니다.",
      });
    } finally {
      setSavingSync(false);
    }
  }

  async function handleFetchManualMeta(targetUrl?: string) {
    const url = (targetUrl ?? manualAffiliateUrl).trim();
    if (!url || !/^https?:\/\//i.test(url)) return;
    setFetchingManualMeta(true);
    setManualMetaWarning("");
    setNotice(null);
    try {
      const res = await fetch("/api/admin/shopping/fetch-meta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setManualMetaWarning(data.error || "상품 정보를 자동으로 가져오지 못했습니다.");
        return;
      }
      if (data.platform === "aliexpress" || data.platform === "coupang") {
        setManualPlatform(data.platform);
      }
      if (data.externalProductId) setManualExternalId(String(data.externalProductId));
      if (data.originUrl) setManualOriginUrl(String(data.originUrl));
      if (data.title) setManualTitle(String(data.title));
      if (data.imageUrl) setManualImageUrl(String(data.imageUrl));
      if (data.price && Number(data.price) > 0) setManualPrice(String(data.price));
      if (data.fetchWarning) {
        setManualMetaWarning(String(data.fetchWarning));
      } else {
        setNotice({
          type: "ok",
          text: "트래킹 링크에서 상품 정보를 자동으로 가져왔습니다. 확인 후 [수동 상품 등록]을 눌러주세요.",
        });
      }
    } finally {
      setFetchingManualMeta(false);
    }
  }

  async function handleSaveManualProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!manualCategoryId || !manualTitle.trim() || !manualAffiliateUrl.trim()) return;
    setNotice(null);
    setSavingManual(true);
    try {
      const res = await fetch("/api/admin/shopping/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          externalProductId: manualExternalId || undefined,
          platform: manualPlatform,
          categoryId: manualCategoryId,
          title: manualTitle.trim(),
          price: Number(manualPrice || 0),
          imageUrl: manualImageUrl.trim(),
          affiliateUrl: manualAffiliateUrl.trim(),
          originUrl: manualOriginUrl || undefined,
          isRocket: manualPlatform === "coupang" ? manualIsRocket : false,
          isDeal: manualIsDeal,
          isPinned: manualIsPinned,
          isVisible: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "수동 상품 등록 실패" });
        return;
      }
      setManualTitle("");
      setManualPrice("");
      setManualImageUrl("");
      setManualAffiliateUrl("");
      setManualExternalId("");
      setManualOriginUrl("");
      setManualMetaWarning("");
      setManualIsRocket(false);
      setManualIsDeal(false);
      setManualIsPinned(false);
      await reloadProducts();
      setNotice({
        type: "ok",
        text: `[${manualPlatform === "aliexpress" ? "알리익스프레스" : "쿠팡"}] 수동 제휴 상품이 등록되었습니다.`,
      });
    } finally {
      setSavingManual(false);
    }
  }

  async function handleMoveProduct(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (reordering || targetIndex < 0 || targetIndex >= products.length) return;
    const nextList = [...products];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIndex, 0, moved);
    setProducts(nextList);
    setReordering(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/shopping/products/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: nextList.map((p) => p.id) }),
      });
      const data = await res.json();
      if (!res.ok) {
        await reloadProducts();
        setNotice({ type: "err", text: data.error || "노출 순서 저장 실패" });
        return;
      }
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
      setNotice({ type: "ok", text: "상품 노출 순서가 저장되었습니다." });
    } finally {
      setReordering(false);
    }
  }

  async function handleUpdateSortOrder(id: string, value: number) {
    if (!Number.isFinite(value)) return;
    setNotice(null);
    const res = await fetch(`/api/admin/shopping/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sortOrder: Math.round(value) }),
    });
    if (res.ok) {
      await reloadProducts();
      setNotice({ type: "ok", text: "노출 순서 값이 저장되었습니다." });
    }
  }

  async function handleSaveSyncConfig() {
    setNotice(null);
    setSavingSync(true);
    try {
      const res = await fetch("/api/admin/shopping/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: syncConfig.enabled,
          runHoursKst: syncConfig.runHoursKst,
          itemsPerCategory: syncConfig.itemsPerCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "스케줄 저장 실패" });
        return;
      }
      if (data.config) setSyncConfig(data.config);
      setNotice({ type: "ok", text: "자동 가져오기 스케줄 설정이 저장되었습니다." });
    } finally {
      setSavingSync(false);
    }
  }

  async function handleRunSyncNow() {
    if (runningSync) return;
    setNotice(null);
    setRunningSync(true);
    try {
      const res = await fetch("/api/admin/shopping/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "상품 가져오기 실패" });
        return;
      }
      if (data.config) setSyncConfig(data.config);
      if (data.searchQuota) {
        setConfig((prev) => ({ ...prev, searchQuota: data.searchQuota }));
      }
      await reloadProducts();
      if (data.errors && data.errors.length > 0 && data.importedCount === 0) {
        setNotice({ type: "err", text: data.errors.join(" / ") });
      } else {
        setNotice({
          type: "ok",
          text: `${data.config?.lastRunSummary || `상품 ${data.importedCount}개 반영 완료`}`,
        });
      }
    } finally {
      setRunningSync(false);
    }
  }

  async function handleUpdateCategoryKeywords(cat: ShoppingCategoryRow, keywords: string) {
    const res = await fetch("/api/admin/shopping/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, keywords }),
    });
    const data = await res.json();
    if (res.ok) {
      setCategories(data.categories);
      setNotice({ type: "ok", text: `[${cat.name}] 자동 수집 키워드가 저장되었습니다.` });
    }
  }

  async function handleParseUrl(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setUrlWarning("");
    setParsingUrl(true);
    try {
      const res = await fetch("/api/admin/shopping/parse-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "URL 분석 실패" });
        if (data.meta) {
          setUrlWarning(data.meta.fetchWarning || "");
        }
        return;
      }
      if (data.quota) {
        setConfig((prev) => ({ ...prev, deeplinkQuota: data.quota }));
      }
      setUrlWarning(data.meta?.fetchWarning || "");
      setDraftProduct({
        externalProductId: data.meta?.productId ? String(data.meta.productId) : "",
        categoryId: categories[0]?.id || "",
        title: data.meta?.title || "",
        price: data.meta?.price ? String(data.meta.price) : "",
        imageUrl: data.meta?.imageUrl || "",
        affiliateUrl: data.affiliateUrl || "",
        originUrl: data.originUrl || urlInput,
        isRocket: false,
        isDeal: false,
        isPinned: false,
      });
    } finally {
      setParsingUrl(false);
    }
  }

  async function handleSaveDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!draftProduct) return;
    setNotice(null);
    setSavingDraft(true);
    try {
      const res = await fetch("/api/admin/shopping/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          externalProductId: draftProduct.externalProductId,
          categoryId: draftProduct.categoryId,
          title: draftProduct.title,
          price: Number(draftProduct.price || 0),
          imageUrl: draftProduct.imageUrl,
          affiliateUrl: draftProduct.affiliateUrl,
          originUrl: draftProduct.originUrl,
          isRocket: draftProduct.isRocket,
          isDeal: draftProduct.isDeal,
          isPinned: draftProduct.isPinned,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "상품 등록 실패" });
        return;
      }
      setDraftProduct(null);
      setUrlInput("");
      setUrlWarning("");
      await reloadProducts();
      setNotice({ type: "ok", text: "상품이 밤의 쇼핑에 등록되었습니다." });
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleKeywordSearch(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setSearching(true);
    try {
      const res = await fetch("/api/admin/shopping/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: searchKeyword, limit: 10 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "키워드 검색 실패" });
        return;
      }
      if (data.quota) {
        setConfig((prev) => ({ ...prev, searchQuota: data.quota }));
      }
      const list: CoupangSearchProduct[] = data.products || [];
      setSearchResults(list);
      setSelectedIds(new Set(list.map((p) => p.productId)));
      if (list.length === 0) {
        setNotice({ type: "err", text: "검색 결과가 없습니다." });
      }
    } finally {
      setSearching(false);
    }
  }

  async function handleImportSelected() {
    const picked = searchResults.filter((p) => selectedIds.has(p.productId));
    if (picked.length === 0 || !searchCategoryId) return;
    setImportingSearch(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/shopping/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: picked.map((p) => ({
            externalProductId: p.productId,
            categoryId: searchCategoryId,
            title: p.productName,
            price: p.productPrice,
            imageUrl: p.productImage,
            affiliateUrl: p.productUrl,
            isRocket: p.isRocket,
            isFreeShipping: p.isFreeShipping,
            isDeal: searchIsDeal,
            sourceKeyword: searchKeyword.trim(),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "선택 상품 추가 실패" });
        return;
      }
      setSearchResults([]);
      setSelectedIds(new Set());
      await reloadProducts();
      setNotice({ type: "ok", text: `${data.products.length}개 상품이 추가되었습니다.` });
    } finally {
      setImportingSearch(false);
    }
  }

  async function handlePatchProduct(id: string, patch: Record<string, unknown>) {
    const res = await fetch(`/api/admin/shopping/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await reloadProducts();
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!confirm("이 상품을 삭제하시겠습니까?")) return;
    const res = await fetch(`/api/admin/shopping/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setCatNotice(null);
    setSavingCat(true);
    try {
      const res = await fetch("/api/admin/shopping/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCatName.trim(),
          slug: newCatSlug.trim(),
          sortOrder: categories.length + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCatNotice({ type: "err", text: data.error || "카테고리 추가 실패" });
        setNotice({ type: "err", text: data.error || "카테고리 추가 실패" });
        return;
      }
      setCategories(data.categories);
      setNewCatName("");
      setNewCatSlug("");
      setCatNotice({ type: "ok", text: "카테고리가 추가되었습니다." });
      setNotice({ type: "ok", text: "카테고리가 추가되었습니다." });
    } finally {
      setSavingCat(false);
    }
  }

  async function handleDeleteCategory(cat: ShoppingCategoryRow) {
    if (!confirm(`'${cat.name}' 카테고리를 삭제하시겠습니까?`)) return;
    setCatNotice(null);
    let res = await fetch(`/api/admin/shopping/categories?id=${encodeURIComponent(cat.id)}`, {
      method: "DELETE",
    });
    let data = await res.json();

    if (res.status === 409 && data.requireForce) {
      const forceOk = confirm(
        `'${cat.name}' 카테고리에 등록된 상품이 ${data.productCount}개 있습니다.\n카테고리와 함께 해당 상품도 모두 삭제하시겠습니까?`
      );
      if (!forceOk) return;
      res = await fetch(
        `/api/admin/shopping/categories?id=${encodeURIComponent(cat.id)}&force=1`,
        { method: "DELETE" }
      );
      data = await res.json();
    }

    if (!res.ok) {
      setCatNotice({ type: "err", text: data.error || "카테고리 삭제 실패" });
      setNotice({ type: "err", text: data.error || "카테고리 삭제 실패" });
      return;
    }

    setCategories(data.categories);
    await reloadProducts();
    const deletedMsg =
      data.deletedProducts > 0
        ? `'${cat.name}' 카테고리(상품 ${data.deletedProducts}개 포함)가 삭제되었습니다.`
        : `'${cat.name}' 카테고리가 삭제되었습니다.`;
    setCatNotice({ type: "ok", text: deletedMsg });
    setNotice({ type: "ok", text: deletedMsg });
  }

  async function handleToggleCategory(cat: ShoppingCategoryRow) {
    const res = await fetch("/api/admin/shopping/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, isActive: !cat.isActive }),
    });
    const data = await res.json();
    if (res.ok) {
      setCategories(data.categories);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
            <ShoppingBag className="h-6 w-6 text-rose-400" />
            밤의 쇼핑 관리
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            쿠팡 파트너스 API 키 연동, URL 개별 등록, 키워드 검색 수집, 특가/고정 상품 관리를 수행합니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-zinc-300">
            Search 잔여:{" "}
            <strong className="text-amber-300">
              {config.searchQuota.remaining}/{config.searchQuota.limit}
            </strong>
            /시간
          </span>
          <span className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-zinc-300">
            Deeplink 잔여:{" "}
            <strong className="text-emerald-300">
              {config.deeplinkQuota.remaining}/{config.deeplinkQuota.limit}
            </strong>
            /시간
          </span>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* 1. API Key Config */}
      <form
        onSubmit={handleSaveKeys}
        className="space-y-3 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <KeyRound className="h-4 w-4 text-amber-400" />
            쿠팡 파트너스 API 키 설정
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              config.configured
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {config.configured
              ? `연동됨 (${config.accessKeyMasked} · ${config.source === "env" ? "환경변수" : "DB"})`
              : "미설정"}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            placeholder="Access Key 입력"
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-rose-500"
          />
          <input
            type="password"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            placeholder="Secret Key 입력"
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-rose-500"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingKeys || !accessKey.trim() || !secretKey.trim()}
            className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
          >
            {savingKeys ? "저장 중..." : "API 키 저장"}
          </button>
        </div>
      </form>

      {/* 2. Scheduler & Sync Now */}
      <div className="space-y-4 rounded-3xl border border-emerald-500/25 bg-zinc-900/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Clock className="h-4 w-4 text-emerald-400" />
              자동 가져오기 스케줄러
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              활성 카테고리 키워드로 쿠팡 상품을 주기적으로 자동 수집합니다. (시간당 10회 제한 준수)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunSyncNow}
              disabled={runningSync || !config.configured}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${runningSync ? "animate-spin" : ""}`} />
              {runningSync ? "가져오는 중..." : "지금 가져오기"}
            </button>
          </div>
        </div>

        <div className="grid gap-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="flex items-center justify-between gap-3 text-xs font-semibold text-zinc-200">
              <span>
                API 자동 수집{" "}
                <span
                  className={`ml-1 text-[11px] font-bold ${
                    syncConfig.enabled ? "text-emerald-400" : "text-zinc-500"
                  }`}
                >
                  ({syncConfig.enabled ? "ON" : "OFF"})
                </span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={syncConfig.enabled}
                disabled={savingSync}
                onClick={handleToggleSyncEnabled}
                className={`relative inline-flex h-7 w-[60px] items-center rounded-full border px-0.5 text-[10px] font-bold transition disabled:opacity-60 ${
                  syncConfig.enabled
                    ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                    : "border-zinc-700 bg-zinc-900 text-zinc-400"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full transition ${
                    syncConfig.enabled
                      ? "translate-x-[32px] bg-emerald-400"
                      : "translate-x-0 bg-zinc-500"
                  }`}
                />
                <span
                  className={`pointer-events-none absolute text-[9px] font-bold ${
                    syncConfig.enabled ? "left-2 text-emerald-200" : "right-1.5 text-zinc-400"
                  }`}
                >
                  {syncConfig.enabled ? "ON" : "OFF"}
                </span>
              </button>
            </label>
            <p className="text-[11px] text-zinc-500">
              스위치를 누르면 즉시 저장됩니다. OFF 시 자동 수집이 중단되고 수동 등록 상품만 유지됩니다.
            </p>

            <div className="flex items-center justify-between gap-3 pt-1 text-xs text-zinc-300">
              <span>카테고리당 수집 개수</span>
              <select
                value={syncConfig.itemsPerCategory}
                onChange={(e) =>
                  setSyncConfig((prev) => ({
                    ...prev,
                    itemsPerCategory: Number(e.target.value),
                  }))
                }
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-white"
              >
                {[2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}개
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-zinc-200">실행 시간 (한국시간 KST)</div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_HOURS.map((h) => {
                const active = syncConfig.runHoursKst.includes(h);
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => toggleSyncHour(h)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {String(h).padStart(2, "0")}시
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
          <div>
            {syncConfig.lastRunAt ? (
              <span>
                최근 실행: <strong className="text-zinc-200">{formatKstTime(syncConfig.lastRunAt)}</strong>
                {syncConfig.lastRunSummary ? ` · ${syncConfig.lastRunSummary}` : ""}
              </span>
            ) : (
              <span>아직 실행된 이력이 없습니다.</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleSaveSyncConfig}
            disabled={savingSync}
            className="rounded-xl bg-zinc-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
          >
            {savingSync ? "저장 중..." : "스케줄 저장"}
          </button>
        </div>
      </div>

      {/* 3. Manual Affiliate Link Registration (AliExpress / Coupang) */}
      <form
        onSubmit={handleSaveManualProduct}
        className="space-y-4 rounded-3xl border border-orange-500/25 bg-zinc-900/40 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Plus className="h-4 w-4 text-orange-400" />
            수동 제휴링크 직접 등록 (알리익스프레스 · 쿠팡)
          </div>
          <div className="inline-flex items-center rounded-xl border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setManualPlatform("aliexpress")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                manualPlatform === "aliexpress"
                  ? "bg-orange-500/20 text-orange-300"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              알리익스프레스
            </button>
            <button
              type="button"
              onClick={() => setManualPlatform("coupang")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                manualPlatform === "coupang"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              쿠팡
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
          <div className="aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
            {manualImageUrl ? (
              <img
                src={manualImageUrl}
                alt={manualTitle || "미리보기"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-600">
                이미지 미리보기
              </div>
            )}
          </div>
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                value={manualAffiliateUrl}
                onChange={(e) => setManualAffiliateUrl(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text").trim();
                  if (/^https?:\/\//i.test(pasted) && !manualTitle.trim()) {
                    setTimeout(() => {
                      void handleFetchManualMeta(pasted);
                    }, 50);
                  }
                }}
                required
                placeholder={
                  manualPlatform === "aliexpress"
                    ? "트래킹 링크 붙여넣기 * (예: https://s.click.aliexpress.com/e/...)"
                    : "트래킹 링크 붙여넣기 * (예: https://link.coupang.com/a/...)"
                }
                className="min-w-[220px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-orange-500"
              />
              <button
                type="button"
                disabled={fetchingManualMeta || !/^https?:\/\//i.test(manualAffiliateUrl.trim())}
                onClick={() => handleFetchManualMeta()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-700 disabled:opacity-50"
              >
                {fetchingManualMeta ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 text-orange-300" />
                )}
                {fetchingManualMeta ? "불러오는 중..." : "정보 자동 조회"}
              </button>
            </div>
            {manualMetaWarning && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                {manualMetaWarning}
              </div>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                required
                placeholder="상품명 *"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-orange-500"
              />
              <input
                type="number"
                value={manualPrice}
                onChange={(e) => setManualPrice(e.target.value)}
                min={0}
                placeholder="가격 (원, 비우면 '가격 확인')"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-orange-500"
              />
            </div>
            <input
              type="url"
              value={manualImageUrl}
              onChange={(e) => setManualImageUrl(e.target.value)}
              placeholder="이미지 URL (선택, https://...)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-orange-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-zinc-300">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={manualCategoryId}
                  onChange={(e) => setManualCategoryId(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={manualIsDeal}
                    onChange={(e) => setManualIsDeal(e.target.checked)}
                  />
                  특가
                </label>
                {manualPlatform === "coupang" && (
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={manualIsRocket}
                      onChange={(e) => setManualIsRocket(e.target.checked)}
                    />
                    로켓배송
                  </label>
                )}
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={manualIsPinned}
                    onChange={(e) => setManualIsPinned(e.target.checked)}
                  />
                  상단 고정
                </label>
              </div>
              <button
                type="submit"
                disabled={savingManual || !manualCategoryId}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-500 disabled:opacity-50"
              >
                {savingManual && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                수동 상품 등록
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* 4. Add Product by URL (Coupang API) */}
      <div className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Link2 className="h-4 w-4 text-sky-400" />
          쿠팡 URL로 상품 개별 추가 (이미지 · 제품명 · 가격 자동 조회)
        </div>
        <form onSubmit={handleParseUrl} className="flex flex-wrap gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            required
            placeholder="https://www.coupang.com/vp/products/..."
            className="min-w-[240px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-rose-500"
          />
          <button
            type="submit"
            disabled={parsingUrl || !config.configured}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {parsingUrl && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            정보 가져오기 · 딥링크 생성
          </button>
        </form>

        {urlWarning && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            {urlWarning}
          </div>
        )}

        {draftProduct && (
          <form
            onSubmit={handleSaveDraft}
            className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 sm:grid-cols-[120px_1fr]"
          >
            <div className="aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
              {draftProduct.imageUrl ? (
                <img
                  src={draftProduct.imageUrl}
                  alt={draftProduct.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-zinc-600">
                  <ShoppingBag className="h-7 w-7" />
                </div>
              )}
            </div>
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={draftProduct.title}
                  onChange={(e) => setDraftProduct({ ...draftProduct, title: e.target.value })}
                  required
                  placeholder="제품명 *"
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  value={draftProduct.price}
                  onChange={(e) => setDraftProduct({ ...draftProduct, price: e.target.value })}
                  placeholder="가격 (원)"
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                value={draftProduct.imageUrl}
                onChange={(e) => setDraftProduct({ ...draftProduct, imageUrl: e.target.value })}
                placeholder="이미지 URL"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
              />
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                <select
                  value={draftProduct.categoryId}
                  onChange={(e) => setDraftProduct({ ...draftProduct, categoryId: e.target.value })}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={draftProduct.isDeal}
                    onChange={(e) => setDraftProduct({ ...draftProduct, isDeal: e.target.checked })}
                  />
                  특가 상품
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={draftProduct.isRocket}
                    onChange={(e) =>
                      setDraftProduct({ ...draftProduct, isRocket: e.target.checked })
                    }
                  />
                  로켓배송
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={draftProduct.isPinned}
                    onChange={(e) =>
                      setDraftProduct({ ...draftProduct, isPinned: e.target.checked })
                    }
                  />
                  상단 고정
                </label>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="truncate text-[11px] text-emerald-400">
                  제휴 링크: {draftProduct.affiliateUrl}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDraftProduct(null)}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={savingDraft}
                    className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                  >
                    {savingDraft ? "저장 중..." : "상품 등록"}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* 3. Keyword Search Import */}
      <div className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Search className="h-4 w-4 text-rose-400" />
            키워드 검색으로 상품 일괄 추가
          </div>
          <span className="text-[11px] text-zinc-400">
            쿠팡 Search API는 시간당 10회 제한 (1회당 최대 10개 조회)
          </span>
        </div>

        <form onSubmit={handleKeywordSearch} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            required
            placeholder="예: 콘돔, 아르기닌, 남자 향수, 마사지건"
            className="min-w-[200px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-rose-500"
          />
          <button
            type="submit"
            disabled={searching || !config.configured}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {searching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            쿠팡 검색
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span>선택됨: {selectedIds.size}개</span>
                <select
                  value={searchCategoryId}
                  onChange={(e) => setSearchCategoryId(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-white"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={searchIsDeal}
                    onChange={(e) => setSearchIsDeal(e.target.checked)}
                  />
                  특가로 등록
                </label>
              </div>
              <button
                type="button"
                disabled={importingSearch || selectedIds.size === 0}
                onClick={handleImportSelected}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {importingSearch ? "추가 중..." : `선택한 ${selectedIds.size}개 추가`}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {searchResults.map((item) => {
                const checked = selectedIds.has(item.productId);
                return (
                  <button
                    key={item.productId}
                    type="button"
                    onClick={() => {
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (next.has(item.productId)) next.delete(item.productId);
                        else next.add(item.productId);
                        return next;
                      });
                    }}
                    className={`relative flex flex-col overflow-hidden rounded-xl border p-2 text-left transition ${
                      checked
                        ? "border-emerald-500 bg-emerald-500/10"
                        : "border-zinc-800 bg-zinc-950/60 opacity-60"
                    }`}
                  >
                    <span
                      className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-white ${
                        checked ? "bg-emerald-500" : "bg-zinc-800"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                    <div className="mt-2 line-clamp-2 text-[11px] text-zinc-200">
                      {item.productName}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] font-bold text-white">
                      <span>{item.productPrice.toLocaleString()}원</span>
                      {item.isRocket && <Rocket className="h-3 w-3 text-sky-400" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 4. Categories */}
      <div className="space-y-3 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-white">
            카테고리 · 자동 수집 키워드 관리 ({categories.length}개)
          </div>
          <span className="text-[11px] text-zinc-500">
            카테고리 클릭: 노출 ON/OFF · slug 미입력 시 자동 생성
          </span>
        </div>

        {catNotice && (
          <div
            className={`rounded-xl border px-3 py-2 text-xs font-medium ${
              catNotice.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/40 bg-rose-500/10 text-rose-200"
            }`}
          >
            {catNotice.text}
          </div>
        )}

        <div className="space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2"
            >
              <button
                type="button"
                onClick={() => handleToggleCategory(cat)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  cat.isActive
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-zinc-700 bg-zinc-950 text-zinc-500 line-through"
                }`}
              >
                {cat.name}
              </button>
              <span className="shrink-0 text-[10px] text-zinc-500">({cat.slug})</span>
              <input
                type="text"
                defaultValue={cat.keywords}
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (val !== cat.keywords) {
                    void handleUpdateCategoryKeywords(cat, val);
                  }
                }}
                placeholder="키워드 쉼표로 구분 (예: 콘돔,수용성 젤)"
                className="min-w-[180px] flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-rose-500"
              />
              <button
                type="button"
                onClick={() => handleDeleteCategory(cat)}
                title="카테고리 삭제"
                className="shrink-0 rounded-lg border border-zinc-800 p-1.5 text-zinc-500 transition hover:border-rose-500/40 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-2 pt-1">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            required
            placeholder="새 카테고리명 *"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
          />
          <input
            type="text"
            value={newCatSlug}
            onChange={(e) => setNewCatSlug(e.target.value)}
            placeholder="영문 slug (선택, 비우면 자동 생성)"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
          />
          <button
            type="submit"
            disabled={savingCat}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {savingCat ? "추가 중..." : "추가"}
          </button>
        </form>
      </div>

      {/* 5. Registered Products */}
      <div className="space-y-3 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-white">등록된 상품 ({products.length}개)</div>
          <span className="text-[11px] text-zinc-400">
            노출 순서: 상단 고정 우선 → 순서 번호(오름차순) → 특가 → 최신순
          </span>
        </div>
        {products.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-500">등록된 상품이 없습니다.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-800/80">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 text-zinc-400">
                <tr>
                  <th className="w-[116px] px-3 py-2.5 text-center">노출 순서</th>
                  <th className="px-3 py-2.5">플랫폼 / 상품</th>
                  <th className="px-3 py-2.5">카테고리</th>
                  <th className="px-3 py-2.5 text-right">가격</th>
                  <th className="px-3 py-2.5 text-right">클릭</th>
                  <th className="px-3 py-2.5 text-center">특가 / 고정 / 노출</th>
                  <th className="px-3 py-2.5 text-center">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 bg-zinc-950/30">
                {products.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-zinc-900/50">
                    <td className="whitespace-nowrap px-2 py-2.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={reordering || idx === 0}
                          onClick={() => handleMoveProduct(idx, -1)}
                          title="위로 이동"
                          className="rounded border border-zinc-800 p-1 text-zinc-400 hover:border-zinc-600 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={reordering || idx === products.length - 1}
                          onClick={() => handleMoveProduct(idx, 1)}
                          title="아래로 이동"
                          className="rounded border border-zinc-800 p-1 text-zinc-400 hover:border-zinc-600 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <input
                          key={`${p.id}-${p.sortOrder}`}
                          type="number"
                          defaultValue={p.sortOrder}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && Math.round(val) !== p.sortOrder) {
                              void handleUpdateSortOrder(p.id, val);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              (e.target as HTMLInputElement).blur();
                            }
                          }}
                          title="직접 순서 번호 입력 (작을수록 먼저 노출)"
                          className="w-11 rounded border border-zinc-800 bg-zinc-900 px-1 py-0.5 text-center text-[11px] text-zinc-200 outline-none focus:border-rose-500"
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.title}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 shrink-0 rounded-lg bg-zinc-800" />
                        )}
                        <div className="min-w-0">
                          <span
                            className={`mb-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              p.platform === "aliexpress"
                                ? "bg-orange-500/20 text-orange-300"
                                : "bg-sky-500/15 text-sky-300"
                            }`}
                          >
                            {p.platform === "aliexpress" ? "알리" : "쿠팡"}
                          </span>
                          <a
                            href={p.affiliateUrl}
                            target="_blank"
                            rel="nofollow sponsored noopener noreferrer"
                            className="line-clamp-2 max-w-[260px] text-zinc-100 hover:text-rose-300"
                          >
                            {p.title}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-zinc-400">
                      <select
                        value={p.categoryId}
                        onChange={async (e) => {
                          const nextCategoryId = e.target.value;
                          if (nextCategoryId === p.categoryId) return;
                          await handlePatchProduct(p.id, { categoryId: nextCategoryId });
                          const nextCat = categories.find((c) => c.id === nextCategoryId);
                          setNotice({
                            type: "ok",
                            text: `'${p.title.slice(0, 20)}${p.title.length > 20 ? "..." : ""}' 카테고리가 '${nextCat?.name ?? ""}'(으)로 변경되었습니다.`,
                          });
                        }}
                        aria-label={`${p.title} 카테고리 변경`}
                        className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-rose-500"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-white">
                      {p.price > 0 ? `${p.price.toLocaleString()}원` : "-"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right text-sky-300">
                      {p.clickCount.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePatchProduct(p.id, { isDeal: !p.isDeal })}
                          title="특가 토글"
                          className={`rounded-lg border p-1.5 transition ${
                            p.isDeal
                              ? "border-rose-500/50 bg-rose-500/20 text-rose-300"
                              : "border-zinc-800 text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          <Flame className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePatchProduct(p.id, { isPinned: !p.isPinned })}
                          title="고정 토글"
                          className={`rounded-lg border p-1.5 transition ${
                            p.isPinned
                              ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                              : "border-zinc-800 text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePatchProduct(p.id, { isVisible: !p.isVisible })}
                          title="노출 토글"
                          className={`rounded-lg border p-1.5 transition ${
                            p.isVisible
                              ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                              : "border-zinc-800 text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          {p.isVisible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
