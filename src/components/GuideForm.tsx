"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Image as ImageIcon, Upload, X } from "lucide-react";

interface FormUser {
  id: string;
  nickname: string;
  role: "USER" | "ADMIN";
  level: number;
  titleName: string;
}

export function GuideForm({ user }: { user: FormUser }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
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
      formData.append("folder", "guides");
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
    setSubmitting(true);
    try {
      const res = await fetch("/api/guides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          imageUrl: user.role === "ADMIN" ? imageUrl : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "가이드 등록에 실패했습니다.");
        setSubmitting(false);
        return;
      }

      router.push(`/guides/${data.post.id}`);
      router.refresh();
    } catch {
      setError("가이드 등록 중 오류가 발생했습니다.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/guides"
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
          <h1 className="text-xl font-bold text-white sm:text-2xl">지식 가이드 작성</h1>
          <p className="mt-1 text-xs text-zinc-400">
            HTML 태그는 사용할 수 없으며, 순수 텍스트와 줄바꿈만 작성 가능합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-xs">
          <span className="text-zinc-400">작성자:</span>
          <span className="font-semibold text-white">{user.nickname}</span>
          <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
            Lv.{user.level}
          </span>
          <span className="text-zinc-400">{user.titleName}</span>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">제목 *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
            placeholder="가이드 제목을 입력해주세요 (최대 120자)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-300">내용 *</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            maxLength={10000}
            required
            placeholder="유익한 성인 지식과 가이드를 작성해주세요. (HTML 태그 불가, 줄바꿈 가능)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm leading-relaxed text-white outline-none focus:border-rose-500"
          />
          <div className="mt-1 text-right text-[11px] text-zinc-500">{content.length} / 10000</div>
        </div>

        {user.role === "ADMIN" && (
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
            href="/guides"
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
