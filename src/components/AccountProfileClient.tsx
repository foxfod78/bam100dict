"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, BellRing, KeyRound, Trash2, Upload, User as UserIcon } from "lucide-react";
import {
  getActivePushSubscription,
  isIosSafariWithoutStandalone,
  isWebPushSupported,
  subscribeWebPush,
  syncPushSubscriptionToServer,
  unsubscribeWebPush,
} from "@/lib/web-push-client";

interface ProfileUser {
  id: string;
  email: string;
  nickname: string;
  avatarUrl: string | null;
  xp: number;
  level: number;
  titleName: string;
}

export function AccountProfileClient({ user }: { user: ProfileUser }) {
  const router = useRouter();

  // Avatar & Nickname
  const [nickname, setNickname] = useState(user.nickname);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [uploading, setUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Push Notification (PC Web & Mobile Web)
  const [pushChecking, setPushChecking] = useState(true);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | "unsupported">("default");
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [iosNeedsHomeScreen, setIosNeedsHomeScreen] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushMsg, setPushMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pushPrefs, setPushPrefs] = useState<{ comment: boolean; like: boolean }>({
    comment: true,
    like: true,
  });
  const [pushPrefsSaving, setPushPrefsSaving] = useState<"comment" | "like" | null>(null);

  useEffect(() => {
    let mounted = true;

    async function checkPushState() {
      const iosFallback = isIosSafariWithoutStandalone();
      if (!mounted) return;
      setIosNeedsHomeScreen(iosFallback);

      fetch("/api/push/preferences")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (mounted && data?.preferences) {
            setPushPrefs({
              comment: Boolean(data.preferences.comment),
              like: Boolean(data.preferences.like),
            });
          }
        })
        .catch(() => {});

      if (!isWebPushSupported()) {
        setPushSupported(false);
        setPushPermission("unsupported");
        setPushChecking(false);
        return;
      }

      setPushSupported(true);
      setPushPermission(Notification.permission);

      try {
        const sub = await getActivePushSubscription();
        if (!mounted) return;
        setPushSubscribed(Boolean(sub));
        // If already subscribed in this browser, ensure it is linked to this logged-in user
        if (sub) {
          syncPushSubscriptionToServer(sub).catch(() => {});
        }
      } catch {
        // Ignore browser service worker lookup errors
      } finally {
        if (mounted) setPushChecking(false);
      }
    }

    checkPushState();

    const onPushChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ subscribed?: boolean }>).detail;
      if (typeof detail?.subscribed === "boolean") {
        setPushSubscribed(detail.subscribed);
      }
      if (typeof window !== "undefined" && "Notification" in window) {
        setPushPermission(Notification.permission);
      }
    };

    window.addEventListener("push-subscription-changed", onPushChanged);
    return () => {
      mounted = false;
      window.removeEventListener("push-subscription-changed", onPushChanged);
    };
  }, []);

  async function handleTogglePush() {
    if (!pushSupported || pushLoading || pushChecking) return;
    setPushLoading(true);
    setPushMsg(null);
    try {
      if (pushSubscribed) {
        const ok = await unsubscribeWebPush();
        if (ok) {
          setPushSubscribed(false);
          setPushMsg({ type: "ok", text: "이 기기(브라우저)의 푸시 알림이 해제되었습니다." });
        } else {
          setPushMsg({ type: "err", text: "푸시 알림 해제 중 오류가 발생했습니다." });
        }
        return;
      }

      const result = await subscribeWebPush();
      setPushPermission(Notification.permission);
      if (result.ok) {
        setPushSubscribed(true);
        setPushMsg({
          type: "ok",
          text: "푸시 알림이 켜졌습니다. 새로운 소식과 공지를 실시간으로 받아보실 수 있습니다.",
        });
      } else if (result.reason === "denied") {
        setPushMsg({
          type: "err",
          text: "브라우저 알림 권한이 차단되어 있습니다. 주소창 왼쪽 자물쇠/설정 아이콘에서 알림을 허용해 주세요.",
        });
      } else if (result.reason === "unsupported") {
        setPushMsg({
          type: "err",
          text: "현재 브라우저에서는 웹 푸시 알림을 지원하지 않습니다.",
        });
      } else {
        setPushMsg({
          type: "err",
          text: "푸시 알림 등록 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        });
      }
    } finally {
      setPushLoading(false);
    }
  }

  async function handleTogglePushPref(key: "comment" | "like") {
    if (pushPrefsSaving) return;
    const nextValue = !pushPrefs[key];
    setPushPrefsSaving(key);
    setPushMsg(null);
    setPushPrefs((prev) => ({ ...prev, [key]: nextValue }));

    try {
      const res = await fetch("/api/push/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: nextValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPushPrefs((prev) => ({ ...prev, [key]: !nextValue }));
        setPushMsg({ type: "err", text: data.error || "세부 알림 설정 저장에 실패했습니다." });
        return;
      }
      if (data.preferences) {
        setPushPrefs({
          comment: Boolean(data.preferences.comment),
          like: Boolean(data.preferences.like),
        });
      }
      const label = key === "comment" ? "댓글·답변 알림" : "좋아요 알림";
      setPushMsg({
        type: "ok",
        text: `${label}이 ${nextValue ? "ON" : "OFF"}로 저장되었습니다.`,
      });
    } catch {
      setPushPrefs((prev) => ({ ...prev, [key]: !nextValue }));
      setPushMsg({ type: "err", text: "세부 알림 설정 저장 중 오류가 발생했습니다." });
    } finally {
      setPushPrefsSaving(null);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProfileMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/account/avatar", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "업로드에 실패했습니다." });
        return;
      }
      setAvatarUrl(data.url);
      // Persist immediately
      const saveRes = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: data.url }),
      });
      if (saveRes.ok) {
        setProfileMsg({ type: "ok", text: "프로필 썸네일이 등록/변경되었습니다." });
        router.refresh();
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleRemoveAvatar() {
    setProfileMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: null }),
    });
    if (res.ok) {
      setAvatarUrl("");
      setProfileMsg({ type: "ok", text: "프로필 썸네일이 삭제되었습니다." });
      router.refresh();
    }
  }

  async function handleSaveNickname(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "닉네임 변경에 실패했습니다." });
        return;
      }
      setProfileMsg({ type: "ok", text: "닉네임이 변경되었습니다." });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: "err", text: "새 비밀번호가 서로 일치하지 않습니다." });
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "password",
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ type: "err", text: data.error || "비밀번호 변경에 실패했습니다." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg({ type: "ok", text: "비밀번호가 성공적으로 변경되었습니다." });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">내 정보 관리</h1>
        <p className="mt-1 text-sm text-zinc-400">
          프로필 썸네일, 닉네임, 비밀번호, 웹 푸시 알림을 관리할 수 있습니다.
        </p>
      </div>

      {/* Avatar & Nickname Card */}
      <div className="space-y-6 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-6">
        <div className="flex flex-wrap items-center gap-5 border-b border-zinc-800/80 pb-6">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={nickname}
              className="h-20 w-20 rounded-full border-2 border-rose-500/40 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-zinc-700 bg-zinc-950 text-rose-400">
              <UserIcon className="h-8 w-8" />
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-semibold text-zinc-300">프로필 썸네일</div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "업로드 중..." : avatarUrl ? "썸네일 변경" : "썸네일 등록"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  삭제
                </button>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">PNG, JPG, WEBP, GIF (최대 5MB)</p>
          </div>
        </div>

        <form onSubmit={handleSaveNickname} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-400">이메일</label>
              <input
                type="text"
                value={user.email}
                disabled
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/60 px-3.5 py-2.5 text-sm text-zinc-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-400">
                등급 / 경험치
              </label>
              <div className="flex h-[42px] items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/60 px-3.5 text-sm">
                <span className="rounded bg-purple-500/15 px-2 py-0.5 text-xs font-bold text-purple-300">
                  Lv.{user.level}
                </span>
                <span className="text-zinc-200">{user.titleName}</span>
                <span className="ml-auto text-xs text-zinc-400">{user.xp.toLocaleString()} XP</span>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">닉네임</label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                minLength={2}
                maxLength={20}
                required
                className="min-w-[220px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
              >
                {savingProfile ? "저장 중..." : "닉네임 변경"}
              </button>
            </div>
          </div>

          {profileMsg && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                profileMsg.type === "ok"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-300"
              }`}
            >
              {profileMsg.text}
            </div>
          )}
        </form>
      </div>

      {/* Push Notification Card (PC Web & Mobile Web) */}
      <div className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-base font-bold text-white">
              {pushSubscribed ? (
                <BellRing className="h-4 w-4 text-emerald-400" />
              ) : (
                <Bell className="h-4 w-4 text-amber-400" />
              )}
              푸시 알림 설정
              <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                PC 웹 · 모바일 웹
              </span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              새 칼럼, 공지사항, 이벤트 등 밤의 백과 소식을 현재 사용 중인 브라우저에서 바로 받아보실 수 있습니다.
              설정은 기기/브라우저별로 적용됩니다.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={pushSubscribed}
            aria-label="푸시 알림 켜기/끄기"
            disabled={pushChecking || !pushSupported || pushLoading}
            onClick={handleTogglePush}
            className={`relative inline-flex h-8 w-[76px] shrink-0 items-center rounded-full border px-1 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              pushSubscribed
                ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                : "border-zinc-700 bg-zinc-950 text-zinc-400"
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full shadow transition ${
                pushSubscribed
                  ? "translate-x-[42px] bg-emerald-400"
                  : "translate-x-0 bg-zinc-500"
              }`}
            />
            <span
              className={`pointer-events-none absolute text-[10px] font-bold tracking-tight ${
                pushSubscribed ? "left-2.5 text-emerald-200" : "right-2.5 text-zinc-400"
              }`}
            >
              {pushLoading ? "..." : pushSubscribed ? "ON" : "OFF"}
            </span>
          </button>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 px-4 py-3 text-xs text-zinc-300">
          {pushChecking ? (
            <span className="text-zinc-400">현재 브라우저의 알림 상태를 확인하는 중...</span>
          ) : iosNeedsHomeScreen && !pushSupported ? (
            <div className="flex items-start gap-2 text-amber-200/90">
              <BellOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                iOS Safari에서는 하단 <strong>공유 → 홈 화면에 추가</strong>로 앱을 설치한 뒤 실행하면
                푸시 알림을 켤 수 있습니다.
              </span>
            </div>
          ) : !pushSupported ? (
            <div className="flex items-start gap-2 text-zinc-400">
              <BellOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                현재 브라우저에서는 웹 푸시 알림을 지원하지 않습니다. Chrome, Edge, Safari(최신) 등
                지원 브라우저에서 이용해 주세요.
              </span>
            </div>
          ) : pushPermission === "denied" ? (
            <div className="flex items-start gap-2 text-rose-300">
              <BellOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                이 브라우저에서 알림 권한이 <strong>차단</strong>되어 있습니다. 브라우저 주소창 왼쪽의
                사이트 설정 아이콘에서 알림 권한을 <strong>허용</strong>으로 변경한 뒤 다시 켜주세요.
              </span>
            </div>
          ) : pushSubscribed ? (
            <div className="flex items-center gap-2 text-emerald-300">
              <BellRing className="h-3.5 w-3.5 shrink-0" />
              <span>현재 이 기기/브라우저에서 푸시 알림이 <strong>ON</strong> 상태입니다.</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-zinc-400">
              <Bell className="h-3.5 w-3.5 shrink-0" />
              <span>
                현재 이 기기/브라우저에서 푸시 알림이 <strong>OFF</strong> 상태입니다. 스위치를 켜면
                브라우저 알림 권한 요청이 표시됩니다.
              </span>
            </div>
          )}
        </div>

        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 px-4 py-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">댓글 · 답변 알림</div>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                내 글/질문에 댓글·대댓글·답변·채택 시
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pushPrefs.comment}
              aria-label="댓글·답변 알림 켜기/끄기"
              disabled={pushPrefsSaving === "comment"}
              onClick={() => handleTogglePushPref("comment")}
              className={`relative inline-flex h-7 w-[60px] shrink-0 items-center rounded-full border px-0.5 text-[10px] font-bold transition disabled:opacity-50 ${
                pushPrefs.comment
                  ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                  : "border-zinc-700 bg-zinc-900 text-zinc-400"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full shadow transition ${
                  pushPrefs.comment ? "translate-x-[32px] bg-emerald-400" : "translate-x-0 bg-zinc-500"
                }`}
              />
              <span
                className={`pointer-events-none absolute text-[9px] font-bold ${
                  pushPrefs.comment ? "left-2 text-emerald-200" : "right-1.5 text-zinc-400"
                }`}
              >
                {pushPrefs.comment ? "ON" : "OFF"}
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 px-4 py-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">좋아요 알림</div>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                내 글·댓글·질문·답변에 좋아요가 달릴 시
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pushPrefs.like}
              aria-label="좋아요 알림 켜기/끄기"
              disabled={pushPrefsSaving === "like"}
              onClick={() => handleTogglePushPref("like")}
              className={`relative inline-flex h-7 w-[60px] shrink-0 items-center rounded-full border px-0.5 text-[10px] font-bold transition disabled:opacity-50 ${
                pushPrefs.like
                  ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                  : "border-zinc-700 bg-zinc-900 text-zinc-400"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full shadow transition ${
                  pushPrefs.like ? "translate-x-[32px] bg-emerald-400" : "translate-x-0 bg-zinc-500"
                }`}
              />
              <span
                className={`pointer-events-none absolute text-[9px] font-bold ${
                  pushPrefs.like ? "left-2 text-emerald-200" : "right-1.5 text-zinc-400"
                }`}
              >
                {pushPrefs.like ? "ON" : "OFF"}
              </span>
            </button>
          </div>
        </div>

        {pushMsg && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              pushMsg.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
            }`}
          >
            {pushMsg.text}
          </div>
        )}
      </div>

      {/* Password Change Card */}
      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-6"
      >
        <div className="flex items-center gap-2 text-base font-bold text-white">
          <KeyRound className="h-4 w-4 text-amber-400" />
          비밀번호 변경
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">현재 비밀번호</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">새 비밀번호 (6자 이상)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              maxLength={72}
              required
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">새 비밀번호 확인</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              maxLength={72}
              required
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>
        </div>

        {pwMsg && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              pwMsg.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
            }`}
          >
            {pwMsg.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPw}
            className="rounded-xl border border-zinc-700 bg-zinc-800 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {savingPw ? "변경 중..." : "비밀번호 변경"}
          </button>
        </div>
      </form>
    </div>
  );
}
