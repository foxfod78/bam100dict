"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Trash2, Upload, User as UserIcon } from "lucide-react";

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
          프로필 썸네일, 닉네임, 비밀번호를 변경할 수 있습니다.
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
