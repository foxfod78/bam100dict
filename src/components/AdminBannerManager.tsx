"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload, Eye, EyeOff, Save, Code2, Image as ImageIcon, Clock } from "lucide-react";
import type { HomeMidBannerConfig } from "@/lib/home-mid-banner";

export interface AdminExoclickConfig {
  enabled: boolean;
  scheduleEnabled: boolean;
  startTime: string;
  endTime: string;
}

export interface AdminBannerItem {
  id: string;
  sortOrder: number;
  title: string | null;
  imageUrl: string;
  linkUrl: string | null;
  isActive: boolean;
}

export function AdminBannerManager({
  initialBanners,
  initialSlotMode,
  initialAdCode,
  initialExoclick,
  initialExoclickActiveNow,
  initialHomeMidBanner,
}: {
  initialBanners: AdminBannerItem[];
  initialSlotMode: string;
  initialAdCode: string;
  initialExoclick: AdminExoclickConfig;
  initialExoclickActiveNow: boolean;
  initialHomeMidBanner: HomeMidBannerConfig;
}) {
  const router = useRouter();
  const [banners, setBanners] = useState<AdminBannerItem[]>(initialBanners);
  const [slotMode, setSlotMode] = useState(initialSlotMode);
  const [adCode, setAdCode] = useState(initialAdCode);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState("");

  const [exoEnabled, setExoEnabled] = useState(initialExoclick.enabled);
  const [exoScheduleEnabled, setExoScheduleEnabled] = useState(initialExoclick.scheduleEnabled);
  const [exoStartTime, setExoStartTime] = useState(initialExoclick.startTime);
  const [exoEndTime, setExoEndTime] = useState(initialExoclick.endTime);
  const [savingExo, setSavingExo] = useState(false);
  const [exoMsg, setExoMsg] = useState("");

  const [midBanner, setMidBanner] = useState<HomeMidBannerConfig>(initialHomeMidBanner);
  const [savingMid, setSavingMid] = useState(false);
  const [uploadingMidPc, setUploadingMidPc] = useState(false);
  const [uploadingMidMo, setUploadingMidMo] = useState(false);
  const [midMsg, setMidMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [sortOrder, setSortOrder] = useState(1);
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function reloadBanners() {
    const res = await fetch("/api/admin/banners");
    if (res.ok) {
      const data = await res.json();
      setBanners(data.banners);
      router.refresh();
    }
  }

  async function handleSaveConfig() {
    setSavingConfig(true);
    setConfigMsg("");
    try {
      const res = await fetch("/api/admin/banners/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotMode, adCode }),
      });
      if (res.ok) {
        setConfigMsg("배너/광고 노출 설정이 저장되었습니다.");
        router.refresh();
      }
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleSaveExoclick() {
    setSavingExo(true);
    setExoMsg("");
    try {
      const res = await fetch("/api/admin/banners/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exoclick: {
            enabled: exoEnabled,
            scheduleEnabled: exoScheduleEnabled,
            startTime: exoStartTime,
            endTime: exoEndTime,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setExoMsg("ExoClick 광고 노출/시간 설정이 저장되었습니다.");
        router.refresh();
      } else {
        setExoMsg(data.error ?? "설정 저장에 실패했습니다.");
      }
    } finally {
      setSavingExo(false);
    }
  }

  async function handleMidUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    target: "desktopImageUrl" | "mobileImageUrl"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === "desktopImageUrl") setUploadingMidPc(true);
    else setUploadingMidMo(true);
    setMidMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setMidMsg({ type: "err", text: data.error || "이미지 업로드에 실패했습니다." });
        return;
      }
      setMidBanner((prev) => ({ ...prev, [target]: data.url }));
    } finally {
      if (target === "desktopImageUrl") setUploadingMidPc(false);
      else setUploadingMidMo(false);
      e.target.value = "";
    }
  }

  async function handleSaveMidBanner() {
    setSavingMid(true);
    setMidMsg(null);
    try {
      const res = await fetch("/api/admin/banners/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeMidBanner: midBanner }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMidMsg({ type: "ok", text: "홈 중간 배너 설정이 저장되었습니다." });
        router.refresh();
      } else {
        setMidMsg({ type: "err", text: data.error || "설정 저장에 실패했습니다." });
      }
    } finally {
      setSavingMid(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "업로드에 실패했습니다.");
        return;
      }
      setImageUrl(data.url);
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateBanner(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sortOrder,
          title,
          imageUrl,
          linkUrl,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "배너 등록에 실패했습니다.");
        return;
      }
      setTitle("");
      setImageUrl("");
      setLinkUrl("");
      setSortOrder((prev) => prev + 1);
      await reloadBanners();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(item: AdminBannerItem) {
    await fetch(`/api/admin/banners/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await reloadBanners();
  }

  async function handleUpdateOrder(item: AdminBannerItem, newOrder: number) {
    await fetch(`/api/admin/banners/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sortOrder: newOrder }),
    });
    await reloadBanners();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 배너를 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/banners/${id}`, { method: "DELETE" });
    await reloadBanners();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">상단 배너 · 광고 관리</h1>
        <p className="mt-1 text-sm text-zinc-400">
          상단 GNB와 공지사항 사이의 배너 영역을 이미지 슬라이드로 쓰거나, Google AD 등 광고 코드로 전환할 수 있습니다.
        </p>
      </div>

      {/* 1. 슬롯 모드 및 광고 코드 설정 */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-white">
          <Code2 className="h-4 w-4 text-rose-400" />
          배너 영역 표시 방식 (이미지 슬라이드 vs Google AD / 광고)
        </h2>

        <div className="flex flex-wrap gap-2">
          {[
            { value: "IMAGE_SLIDER", label: "이미지 슬라이드 배너" },
            { value: "AD_CODE", label: "Google AD / 커스텀 광고 코드" },
            { value: "HIDDEN", label: "영역 숨김" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSlotMode(opt.value)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                slotMode === opt.value
                  ? "bg-rose-600 text-white"
                  : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {slotMode === "AD_CODE" && (
          <div>
            <label className="mb-1.5 block text-xs text-zinc-400">
              Google AdSense 또는 광고 HTML/Script 스니펫
            </label>
            <textarea
              rows={5}
              value={adCode}
              onChange={(e) => setAdCode(e.target.value)}
              placeholder={'<ins class="adsbygoogle" ...></ins>\n<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>'}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-zinc-200 outline-none focus:border-rose-500"
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          {configMsg ? <span className="text-xs text-emerald-400">{configMsg}</span> : <span />}
          <button
            type="button"
            disabled={savingConfig}
            onClick={handleSaveConfig}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingConfig ? "저장 중..." : "표시 설정 저장"}
          </button>
        </div>
      </section>

      {/* 1-2. ExoClick 광고 배너 노출/시간 설정 */}
      <section className="space-y-4 rounded-3xl border border-amber-500/30 bg-zinc-900/50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Clock className="h-4 w-4 text-amber-400" />
            ExoClick 광고 배너 노출 · 시간 설정
          </h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              initialExoclickActiveNow
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {initialExoclickActiveNow
              ? "현재 노출 중"
              : !initialExoclick.enabled
                ? "현재 숨김 (OFF)"
                : "현재 숨김 (시간 외)"}
          </span>
        </div>

        <p className="text-xs text-zinc-400">
          홈 중앙 · 용어 사전 목록 · 전체 하단(푸터 위) ExoClick 광고 배너를 일괄 제어합니다. OFF로
          설정하면 광고 스크립트와 영역이 아예 렌더링되지 않습니다.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-zinc-200">
            <input
              type="checkbox"
              checked={exoEnabled}
              onChange={(e) => setExoEnabled(e.target.checked)}
              className="accent-amber-500"
            />
            ExoClick 광고 사용 ({exoEnabled ? "ON" : "OFF"})
          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-zinc-200">
            <input
              type="checkbox"
              checked={exoScheduleEnabled}
              disabled={!exoEnabled}
              onChange={(e) => setExoScheduleEnabled(e.target.checked)}
              className="accent-amber-500 disabled:opacity-40"
            />
            지정된 시간에만 노출 (KST 기준)
          </label>
        </div>

        {exoEnabled && exoScheduleEnabled && (
          <div className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">노출 시작 시간 (한국시간)</label>
              <input
                type="time"
                value={exoStartTime}
                onChange={(e) => setExoStartTime(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">노출 종료 시간 (한국시간)</label>
              <input
                type="time"
                value={exoEndTime}
                onChange={(e) => setExoEndTime(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
              />
            </div>
            <p className="text-[11px] text-zinc-500 sm:col-span-2">
              시작 시간이 종료 시간보다 늦으면 자정을 넘는 야간 시간대(예: 22:00 ~ 06:00)로 자동
              적용됩니다. 시작·종료 시간이 같으면 24시간 노출됩니다.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          {exoMsg ? <span className="text-xs text-emerald-400">{exoMsg}</span> : <span />}
          <button
            type="button"
            disabled={savingExo}
            onClick={handleSaveExoclick}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingExo ? "저장 중..." : "ExoClick 설정 저장"}
          </button>
        </div>
      </section>

      {/* 2. 이미지 배너 등록 */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
          <Plus className="h-4 w-4 text-rose-400" />
          슬라이드 이미지 배너 등록
        </h2>

        <form onSubmit={handleCreateBanner} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">노출 순서 *</label>
              <input
                type="number"
                required
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs text-zinc-400">배너 설명 (선택)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 신규 회원 이벤트 배너"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">이미지 URL 또는 파일 업로드 *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... 또는 /banners/banner-1.svg"
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "업로드중" : "업로드"}
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">클릭 시 이동할 URL (선택)</label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="예: /register 또는 https://example.com"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
              />
            </div>
          </div>

          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              {submitting ? "등록 중..." : "배너 등록"}
            </button>
          </div>
        </form>
      </section>

      {/* 3. 등록된 배너 목록 */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">등록된 이미지 배너 ({banners.length})</h2>
        <div className="space-y-3">
          {banners.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <img
                  src={item.imageUrl}
                  alt={item.title ?? "배너"}
                  className="h-16 w-40 rounded-xl border border-zinc-800 object-cover"
                />
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{item.title || "(제목 없음)"}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        item.isActive
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-zinc-700/40 text-zinc-400"
                      }`}
                    >
                      {item.isActive ? "노출 중" : "숨김"}
                    </span>
                  </div>
                  <p className="text-zinc-400">이미지: {item.imageUrl}</p>
                  <p className="text-zinc-500">이동 URL: {item.linkUrl || "-"}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                  순서
                  <input
                    type="number"
                    defaultValue={item.sortOrder}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val !== item.sortOrder) handleUpdateOrder(item, val);
                    }}
                    className="w-16 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-white"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleToggleActive(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  {item.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {item.isActive ? "숨기기" : "노출"}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  삭제
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Home Middle Banner (between 사전 검색 & 새로 등록한 용어) */}
      <section className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <ImageIcon className="h-4 w-4 text-rose-400" />
              홈 중간 배너 (사전 검색 ↔ 새로 등록한 용어)
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              PC 권장: <code>1104×250px</code> (2배수 <code>2208×500px</code>) · 모바일 권장:{" "}
              <code>720×288px</code> (미등록 시 PC 이미지 자동 사용)
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={midBanner.enabled}
            onClick={() => setMidBanner((prev) => ({ ...prev, enabled: !prev.enabled }))}
            className={`relative inline-flex h-7 w-[64px] items-center rounded-full border px-0.5 text-[10px] font-bold transition ${
              midBanner.enabled
                ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                : "border-zinc-700 bg-zinc-950 text-zinc-400"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full transition ${
                midBanner.enabled
                  ? "translate-x-[36px] bg-emerald-400"
                  : "translate-x-0 bg-zinc-500"
              }`}
            />
            <span
              className={`pointer-events-none absolute text-[9px] font-bold ${
                midBanner.enabled ? "left-2 text-emerald-200" : "right-2 text-zinc-400"
              }`}
            >
              {midBanner.enabled ? "ON" : "OFF"}
            </span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">배너명 (대체 텍스트)</label>
            <input
              type="text"
              value={midBanner.title}
              onChange={(e) => setMidBanner((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="예: Meetle 랜덤쪽지 서비스"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">이동 링크 URL</label>
            <input
              type="text"
              value={midBanner.linkUrl}
              onChange={(e) => setMidBanner((prev) => ({ ...prev, linkUrl: e.target.value }))}
              placeholder="예: https://meetle.today 또는 /shopping"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">PC 배너 이미지</span>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-700">
                <Upload className="h-3 w-3" />
                {uploadingMidPc ? "업로드 중..." : "이미지 업로드"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleMidUpload(e, "desktopImageUrl")}
                />
              </label>
            </div>
            <input
              type="text"
              value={midBanner.desktopImageUrl}
              onChange={(e) =>
                setMidBanner((prev) => ({ ...prev, desktopImageUrl: e.target.value }))
              }
              placeholder="이미지 URL 직접 입력 또는 업로드"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-rose-500"
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
              <span>PC 세로 높이 (px)</span>
              <input
                type="number"
                min={24}
                max={480}
                value={midBanner.desktopHeight}
                onChange={(e) =>
                  setMidBanner((prev) => ({ ...prev, desktopHeight: Number(e.target.value) || 250 }))
                }
                className="w-20 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-right text-xs text-white"
              />
            </div>
            {midBanner.desktopImageUrl && (
              <div className="overflow-hidden rounded-xl border border-zinc-800">
                <img
                  src={midBanner.desktopImageUrl}
                  alt="PC 미리보기"
                  style={{ height: `${Math.min(midBanner.desktopHeight, 120)}px` }}
                  className="w-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="space-y-2 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">모바일 배너 이미지 (선택)</span>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-700">
                <Upload className="h-3 w-3" />
                {uploadingMidMo ? "업로드 중..." : "이미지 업로드"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleMidUpload(e, "mobileImageUrl")}
                />
              </label>
            </div>
            <input
              type="text"
              value={midBanner.mobileImageUrl}
              onChange={(e) =>
                setMidBanner((prev) => ({ ...prev, mobileImageUrl: e.target.value }))
              }
              placeholder="비워두면 PC 이미지를 사용합니다"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-rose-500"
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
              <span>모바일 세로 높이 (px)</span>
              <input
                type="number"
                min={24}
                max={360}
                value={midBanner.mobileHeight}
                onChange={(e) =>
                  setMidBanner((prev) => ({ ...prev, mobileHeight: Number(e.target.value) || 140 }))
                }
                className="w-20 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-right text-xs text-white"
              />
            </div>
            {midBanner.mobileImageUrl && (
              <div className="overflow-hidden rounded-xl border border-zinc-800">
                <img
                  src={midBanner.mobileImageUrl}
                  alt="모바일 미리보기"
                  style={{ height: `${Math.min(midBanner.mobileHeight, 120)}px` }}
                  className="w-full object-cover"
                />
              </div>
            )}
          </div>
        </div>

        {midMsg && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
              midMsg.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/40 bg-rose-500/10 text-rose-200"
            }`}
          >
            {midMsg.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSaveMidBanner}
            disabled={savingMid}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingMid ? "저장 중..." : "홈 중간 배너 저장"}
          </button>
        </div>
      </section>
    </div>
  );
}
