"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ANONYMOUS_NICKNAME } from "@/lib/story";

export interface AdminStoryItem {
  id: string;
  seqNo: number;
  title: string;
  content: string;
  imageUrl: string | null;
  isPinned: boolean;
  isVisible: boolean;
  likeCount: number;
  viewCount: number;
  commentCount: number;
  createdAt: string;
  author: {
    id: string;
    nickname: string;
    level: number;
    titleName: string;
  } | null;
}

export function AdminStoryManager({ initialStories }: { initialStories: AdminStoryItem[] }) {
  const router = useRouter();
  const [stories, setStories] = useState<AdminStoryItem[]>(initialStories);
  const [q, setQ] = useState("");
  const [visFilter, setVisFilter] = useState<"ALL" | "VISIBLE" | "HIDDEN">("ALL");

  // Modal / Form state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const filtered = stories.filter((s) => {
    if (visFilter === "VISIBLE" && !s.isVisible) return false;
    if (visFilter === "HIDDEN" && s.isVisible) return false;
    if (q.trim()) {
      const kw = q.trim().toLowerCase();
      const authorName = s.author?.nickname || ANONYMOUS_NICKNAME;
      if (
        !s.title.toLowerCase().includes(kw) &&
        !s.content.toLowerCase().includes(kw) &&
        !authorName.toLowerCase().includes(kw)
      ) {
        return false;
      }
    }
    return true;
  });

  async function reloadStories() {
    const res = await fetch("/api/admin/stories");
    if (res.ok) {
      const data = await res.json();
      setStories(data.stories);
      router.refresh();
    }
  }

  function openCreate() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setImageUrl("");
    setIsPinned(false);
    setIsVisible(true);
    setError("");
    setEditorOpen(true);
  }

  function openEdit(item: AdminStoryItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setImageUrl(item.imageUrl || "");
    setIsPinned(item.isPinned);
    setIsVisible(item.isVisible);
    setError("");
    setEditorOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "stories");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setImageUrl(data.url);
      } else {
        setError(data.error || "이미지 업로드 실패");
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/stories/${editingId}` : "/api/admin/stories";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          imageUrl: imageUrl || null,
          isPinned,
          isVisible,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "저장에 실패했습니다.");
        return;
      }
      setEditorOpen(false);
      await reloadStories();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVisible(item: AdminStoryItem) {
    await fetch(`/api/admin/stories/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !item.isVisible }),
    });
    await reloadStories();
  }

  async function handleTogglePinned(item: AdminStoryItem) {
    await fetch(`/api/admin/stories/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !item.isPinned }),
    });
    await reloadStories();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 게시글을 영구 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/stories/${id}`, { method: "DELETE" });
    await reloadStories();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">밤의 이야기 관리</h1>
          <p className="mt-1 text-sm text-zinc-400">
            게시글 노출 여부, 상단 고정, 내용 수정 및 관리자 이미지 등록을 관리합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
        >
          <Plus className="h-4 w-4" />
          관리자 글 등록
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="제목, 내용, 작성자 검색..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-rose-500"
          />
        </div>
        <select
          value={visFilter}
          onChange={(e) => setVisFilter(e.target.value as "ALL" | "VISIBLE" | "HIDDEN")}
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200"
        >
          <option value="ALL">전체 상태</option>
          <option value="VISIBLE">노출 중</option>
          <option value="HIDDEN">비노출(숨김)</option>
        </select>
      </div>

      {editorOpen && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-zinc-700 bg-zinc-900/90 p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">
              {editingId ? "게시글 수정" : "관리자 게시글 등록"}
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="제목"
            required
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            placeholder="내용 (HTML 태그 불가, 줄바꿈 가능)"
            required
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3">
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 text-zinc-200">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                />
                상단 고정
              </label>
              <label className="flex items-center gap-1.5 text-zinc-200">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                />
                노출
              </label>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "업로드 중..." : "이미지 업로드"}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
          {imageUrl && (
            <div className="relative inline-block">
              <img
                src={imageUrl}
                alt="미리보기"
                className="max-h-40 rounded-xl border border-zinc-700 object-contain"
              />
              <button
                type="button"
                onClick={() => setImageUrl("")}
                className="absolute -right-2 -top-2 rounded-full bg-zinc-950 p-1 text-zinc-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-xs text-zinc-300"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
            >
              {saving ? "저장 중..." : "저장"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
            조회된 게시글이 없습니다.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 ${
                item.isVisible
                  ? item.isPinned
                    ? "border-amber-500/40 bg-amber-500/[0.06]"
                    : "border-zinc-800 bg-zinc-900/40"
                  : "border-rose-500/30 bg-rose-950/15 opacity-75"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-zinc-500">No.{item.seqNo}</span>
                    {item.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        <Pin className="h-3 w-3" />
                        고정
                      </span>
                    )}
                    {!item.isVisible && (
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                        비노출
                      </span>
                    )}
                    {item.imageUrl && (
                      <span className="inline-flex items-center gap-1 text-sky-400">
                        <ImageIcon className="h-3 w-3" />
                        이미지
                      </span>
                    )}
                    <span className="text-zinc-300">
                      {item.author
                        ? `${item.author.nickname} (Lv.${item.author.level} ${item.author.titleName})`
                        : ANONYMOUS_NICKNAME}
                    </span>
                    <span className="text-zinc-500">
                      좋아요 {item.likeCount} · 댓글 {item.commentCount} · 조회 {item.viewCount}
                    </span>
                  </div>
                  <Link
                    href={`/stories/${item.id}`}
                    className="block text-sm font-bold text-white hover:text-rose-300"
                  >
                    {item.title}
                  </Link>
                  <p className="line-clamp-2 text-xs text-zinc-400">{item.content}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePinned(item)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                      item.isPinned
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                        : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                    }`}
                  >
                    <Pin className="h-3 w-3" />
                    {item.isPinned ? "고정해제" : "고정"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800"
                  >
                    {item.isVisible ? (
                      <>
                        <EyeOff className="h-3 w-3" />
                        비노출
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" />
                        노출
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    <Edit3 className="h-3 w-3" />
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3 w-3" />
                    삭제
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
