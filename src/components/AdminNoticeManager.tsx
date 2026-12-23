"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pin, Eye, EyeOff, Edit3, Trash2, X } from "lucide-react";
import { QuillEditor } from "@/components/QuillEditor";

function previewText(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function toEditableHtml(value: string): string {
  if (/<\/?(p|br|h[1-4]|strong|b|em|i|u|s|blockquote|ul|ol|li|a|span|hr)\b[^>]*>/i.test(value)) {
    return value;
  }
  const escaped = value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export interface AdminNoticeItem {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  isVisible: boolean;
  createdAt: string;
  author: { nickname: string };
}

export function AdminNoticeManager({ initialNotices }: { initialNotices: AdminNoticeItem[] }) {
  const router = useRouter();
  const [notices, setNotices] = useState<AdminNoticeItem[]>(initialNotices);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [saving, setSaving] = useState(false);

  async function reloadNotices() {
    const res = await fetch("/api/admin/notices");
    if (res.ok) {
      const data = await res.json();
      setNotices(data.notices);
      router.refresh();
    }
  }

  function openCreate() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setIsPinned(false);
    setIsVisible(true);
    setShowModal(true);
  }

  function openEdit(item: AdminNoticeItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(toEditableHtml(item.content));
    setIsPinned(item.isPinned);
    setIsVisible(item.isVisible);
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await fetch(`/api/admin/notices/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content, isPinned, isVisible }),
        });
      } else {
        await fetch("/api/admin/notices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content, isPinned, isVisible }),
        });
      }
      setShowModal(false);
      await reloadNotices();
    } finally {
      setSaving(false);
    }
  }

  async function togglePin(item: AdminNoticeItem) {
    await fetch(`/api/admin/notices/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !item.isPinned }),
    });
    await reloadNotices();
  }

  async function toggleVisible(item: AdminNoticeItem) {
    await fetch(`/api/admin/notices/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !item.isVisible }),
    });
    await reloadNotices();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 공지사항을 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/notices/${id}`, { method: "DELETE" });
    await reloadNotices();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">공지사항 관리</h1>
          <p className="mt-1 text-sm text-zinc-400">
            공지사항을 등록하고, <strong>홈 Pick</strong>으로 지정하면 홈 화면 상단에 1줄 요약으로 노출됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
        >
          <Plus className="h-4 w-4" />
          공지사항 등록
        </button>
      </div>

      <div className="space-y-3">
        {notices.map((n) => (
          <div
            key={n.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {n.isPinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    <Pin className="h-3 w-3" />
                    홈 Pick
                  </span>
                )}
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    n.isVisible ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-700/50 text-zinc-400"
                  }`}
                >
                  {n.isVisible ? "노출" : "비노출"}
                </span>
                <h3 className="truncate text-sm font-bold text-white">{n.title}</h3>
              </div>
              <p className="line-clamp-1 text-xs text-zinc-400">{previewText(n.content)}</p>
              <div className="text-[11px] text-zinc-500">
                {n.author.nickname} · {n.createdAt.slice(0, 10)}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => togglePin(n)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  n.isPinned
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                }`}
              >
                <Pin className="h-3.5 w-3.5" />
                {n.isPinned ? "Pick 해제" : "홈 Pick"}
              </button>
              <button
                type="button"
                onClick={() => toggleVisible(n)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                {n.isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {n.isVisible ? "비노출" : "노출"}
              </button>
              <button
                type="button"
                onClick={() => openEdit(n)}
                className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:bg-zinc-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(n.id)}
                className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingId ? "공지사항 수정" : "공지사항 등록"}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">제목 *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">내용 *</label>
              <QuillEditor
                value={content}
                onChange={setContent}
                placeholder="공지 내용을 작성해 주세요. (제목, 굵게, 불릿, 링크 지원)"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
                홈 상단 Pick으로 노출
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
                고객센터 공지 리스트에 노출
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="rounded-xl border border-zinc-800 px-4 py-2 text-xs text-zinc-400">
                취소
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {saving ? "저장 중..." : "저장"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
