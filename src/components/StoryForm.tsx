"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { requestPushPrompt } from "@/lib/web-push-client";
import Link from "next/link";
import { ArrowLeft, Image as ImageIcon, Lock, Upload, X } from "lucide-react";
import { ANONYMOUS_NICKNAME } from "@/lib/story";

interface FormUser {
  id: string;
  nickname: string;
  role: "USER" | "ADMIN";
  level: number;
  titleName: string;
}

export function StoryForm({ user }: { user: FormUser | null }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [guestPassword, setGuestPassword] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "stories");
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "이미지 업로드에 실패했습니다.");
      } else {
        setImageUrl(data.url);
      }
    } catch {
      setError("이미지 업로드 중 오류가 발생했습니다.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!user && !/^\d{4}$/.test(guestPassword.trim())) {
      setError("비로그인 글 작성 시 숫자 4자리 비밀번호를 입력해주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          guestPassword: user ? undefined : guestPassword.trim(),
          imageUrl: user?.role === "ADMIN" ? imageUrl : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "글 등록에 실패했습니다.");
        setSubmitting(false);
        return;
      }

      requestPushPrompt("post");
      router.push(`/stories/${data.post.id}`);
      router.refresh();
    } catch {
      setError("글 등록 중 오류가 발생했습니다.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/stories"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          목록으로
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-zinc-800/80 bg-zinc-900/50 p-6 sm:p-8"
      >
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">밤의 이야기 글쓰기</h1>
          <p className="mt-1 text-xs text-zinc-400">
            HTML 태그는 사용할 수 없으며, 순수 텍스트와 줄바꿈만 작성 가능합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-xs">
          <span className="text-zinc-400">작성자:</span>
          {user ? (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-white">{user.nickname}</span>
              <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                Lv.{user.level}
              </span>
              <span className="text-zinc-400">{user.titleName}</span>
            </div>
          ) : (
            <span className="font-semibold text-rose-300">{ANONYMOUS_NICKNAME}</span>
          )}
        </div>

        {!user && (
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <Lock className="h-3.5 w-3.5 text-rose-400" />
              수정/삭제용 비밀번호 (숫자 4자리) *
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={guestPassword}
              onChange={(e) => setGuestPassword(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="숫자 4자리 입력 (예: 1234)"
              required
              className="w-full max-w-xs rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              추후 게시글을 수정할 때 이 비밀번호가 필요합니다.
            </p>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">제목 *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
            placeholder="제목을 입력해주세요 (최대 120자)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">내용 *</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            maxLength={5000}
            required
            placeholder="이야기를 자유롭게 작성해주세요. (HTML 태그 불가, 줄바꿈 가능)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm leading-relaxed text-white outline-none focus:border-rose-500"
          />
          <div className="mt-1 text-right text-[11px] text-zinc-500">{content.length} / 5000</div>
        </div>

        {user?.role === "ADMIN" && (
          <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <ImageIcon className="h-4 w-4" />
                관리자 전용 이미지 첨부
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "업로드 중..." : "이미지 업로드"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
            {imageUrl && (
              <div className="relative inline-block">
                <img
                  src={imageUrl}
                  alt="첨부 이미지 미리보기"
                  className="max-h-56 rounded-xl border border-zinc-700 object-contain"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  className="absolute -right-2 -top-2 rounded-full bg-zinc-900 p-1 text-zinc-300 shadow hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Link
            href="/stories"
            className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
          >
            취소
          </Link>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            {submitting ? "등록 중..." : "등록하기"}
          </button>
        </div>
      </form>
    </div>
  );
}
