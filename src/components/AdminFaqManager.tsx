"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Eye, EyeOff, Edit3, Trash2, X } from "lucide-react";

export interface AdminFaqItem {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isVisible: boolean;
}

export function AdminFaqManager({ initialFaqs }: { initialFaqs: AdminFaqItem[] }) {
  const router = useRouter();
  const [faqs, setFaqs] = useState<AdminFaqItem[]>(initialFaqs);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sortOrder, setSortOrder] = useState(1);
  const [isVisible, setIsVisible] = useState(true);
  const [saving, setSaving] = useState(false);

  async function reloadFaqs() {
    const res = await fetch("/api/admin/faqs");
    if (res.ok) {
      const data = await res.json();
      setFaqs(data.faqs);
      router.refresh();
    }
  }

  function openCreate() {
    setEditingId(null);
    setQuestion("");
    setAnswer("");
    setSortOrder(faqs.length + 1);
    setIsVisible(true);
    setShowModal(true);
  }

  function openEdit(item: AdminFaqItem) {
    setEditingId(item.id);
    setQuestion(item.question);
    setAnswer(item.answer);
    setSortOrder(item.sortOrder);
    setIsVisible(item.isVisible);
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await fetch(`/api/admin/faqs/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, answer, sortOrder, isVisible }),
        });
      } else {
        await fetch("/api/admin/faqs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, answer, sortOrder, isVisible }),
        });
      }
      setShowModal(false);
      await reloadFaqs();
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisible(item: AdminFaqItem) {
    await fetch(`/api/admin/faqs/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !item.isVisible }),
    });
    await reloadFaqs();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 FAQ를 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
    await reloadFaqs();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">자주묻는 질문 (FAQ) 관리</h1>
          <p className="mt-1 text-sm text-zinc-400">고객센터 FAQ 항목을 등록·수정·정렬·노출 관리합니다.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
        >
          <Plus className="h-4 w-4" />
          FAQ 등록
        </button>
      </div>

      <div className="space-y-3">
        {faqs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
            등록된 FAQ가 없습니다.
          </div>
        ) : (
          faqs.map((f) => (
            <div
              key={f.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300">
                    순서 {f.sortOrder}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      f.isVisible ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-700/50 text-zinc-400"
                    }`}
                  >
                    {f.isVisible ? "노출" : "비노출"}
                  </span>
                  <h3 className="text-sm font-bold text-white">Q. {f.question}</h3>
                </div>
                <p className="line-clamp-2 text-xs text-zinc-400">{f.answer}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleVisible(f)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  {f.isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {f.isVisible ? "비노출" : "노출"}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(f)}
                  className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:bg-zinc-800"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(f.id)}
                  className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{editingId ? "FAQ 수정" : "FAQ 등록"}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">순서</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs text-zinc-400">질문 *</label>
                <input
                  type="text"
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">답변 *</label>
              <textarea
                rows={5}
                required
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={isVisible}
                onChange={(e) => setIsVisible(e.target.checked)}
                className="h-4 w-4 accent-rose-600"
              />
              고객센터 FAQ에 노출
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="rounded-xl border border-zinc-800 px-4 py-2 text-xs text-zinc-400">
                취소
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
                {saving ? "저장 중..." : "저장"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
