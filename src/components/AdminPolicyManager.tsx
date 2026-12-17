"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Eye, EyeOff, Send, Trash2, Edit3, X } from "lucide-react";

export interface AdminPolicyItem {
  id: string;
  type: "TERMS" | "PRIVACY";
  version: string;
  title: string;
  content: string;
  status: "DRAFT" | "PUBLISHED" | "HIDDEN";
  publishedAt: string | null;
  createdAt: string;
}

const STATUS_BADGE: Record<AdminPolicyItem["status"], { label: string; cls: string }> = {
  DRAFT: { label: "초안 (미배포)", cls: "bg-zinc-700/40 text-zinc-300 border-zinc-600" },
  PUBLISHED: { label: "배포됨 (공개)", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" },
  HIDDEN: { label: "비공개", cls: "bg-amber-500/15 text-amber-300 border-amber-500/40" },
};

export function AdminPolicyManager({ initialPolicies }: { initialPolicies: AdminPolicyItem[] }) {
  const router = useRouter();
  const [policies, setPolicies] = useState<AdminPolicyItem[]>(initialPolicies);
  const [activeTab, setActiveTab] = useState<"TERMS" | "PRIVACY">("TERMS");
  const [version, setVersion] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<AdminPolicyItem | null>(null);

  const filtered = policies.filter((p) => p.type === activeTab);

  async function reloadPolicies() {
    const res = await fetch("/api/admin/policies");
    if (res.ok) {
      const data = await res.json();
      setPolicies(data.policies);
      router.refresh();
    }
  }

  async function handleCreate(publishNow: boolean) {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab,
          version,
          title,
          content,
          publishNow,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "등록에 실패했습니다.");
        return;
      }
      setVersion("");
      setTitle("");
      setContent("");
      await reloadPolicies();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, status: "PUBLISHED" | "HIDDEN") {
    await fetch(`/api/admin/policies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await reloadPolicies();
  }

  async function handleSaveEdit() {
    if (!editing) return;
    await fetch(`/api/admin/policies/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        version: editing.version,
        title: editing.title,
        content: editing.content,
      }),
    });
    setEditing(null);
    await reloadPolicies();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 약관 버전을 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/policies/${id}`, { method: "DELETE" });
    await reloadPolicies();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">약관 및 개인정보처리방침 버전 관리</h1>
          <p className="mt-1 text-sm text-zinc-400">
            새 버전을 등록·배포하고, 기존 배포된 버전을 공개 또는 비공개로 전환할 수 있습니다.
          </p>
        </div>

        <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("TERMS")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === "TERMS" ? "bg-rose-600 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            이용약관
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("PRIVACY")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === "PRIVACY" ? "bg-rose-600 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            개인정보처리방침
          </button>
        </div>
      </div>

      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
          <Plus className="h-4 w-4 text-rose-400" />
          새 {activeTab === "TERMS" ? "이용약관" : "개인정보처리방침"} 버전 등록
        </h2>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">버전 (예: 1.2)</label>
            <input
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1.2"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs text-zinc-400">제목 (변경 요약 포함)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 밤의 백과 서비스 이용약관 (제8조 신설)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs text-zinc-400">약관 본문</label>
          <textarea
            rows={7}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="약관 전체 내용을 입력하세요..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
          />
        </div>

        {error && <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleCreate(false)}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
          >
            초안으로 등록
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            등록 후 즉시 배포
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">
          등록된 버전 목록 ({filtered.length})
        </h2>

        <div className="space-y-3">
          {filtered.map((item) => {
            const badge = STATUS_BADGE[item.status];
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">v{item.version}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                      {badge.label}
                    </span>
                    <span className="text-xs text-zinc-500">
                      {item.publishedAt ? `배포일: ${item.publishedAt.slice(0, 10)}` : `작성일: ${item.createdAt.slice(0, 10)}`}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-300">{item.title}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.status === "DRAFT" && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(item.id, "PUBLISHED")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Send className="h-3.5 w-3.5" />
                        배포
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        수정
                      </button>
                    </>
                  )}
                  {item.status === "PUBLISHED" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "HIDDEN")}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      비공개 전환
                    </button>
                  )}
                  {item.status === "HIDDEN" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "PUBLISHED")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      공개 전환
                    </button>
                  )}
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
            );
          })}
        </div>
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">초안 수정 (v{editing.version})</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <textarea
                rows={10}
                value={editing.content}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-zinc-800 px-4 py-2 text-xs text-zinc-400"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
