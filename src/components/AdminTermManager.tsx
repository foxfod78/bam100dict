"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Download, Plus, Search, Edit3, Trash2, X, CheckCircle2 } from "lucide-react";

export interface AdminTermItem {
  id: string;
  word: string;
  categoryId: string;
  summary: string;
  description: string;
  example: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  likeCount: number;
  viewCount: number;
  category: { id: string; name: string };
  author: { nickname: string };
}

interface CategoryItem {
  id: string;
  name: string;
}

const STATUS_BADGE: Record<AdminTermItem["status"], { label: string; cls: string }> = {
  APPROVED: { label: "승인됨", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  PENDING: { label: "대기", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  REJECTED: { label: "반려", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
};

export function AdminTermManager({
  initialTerms,
  categories,
}: {
  initialTerms: AdminTermItem[];
  categories: CategoryItem[];
}) {
  const router = useRouter();
  const [terms, setTerms] = useState<AdminTermItem[]>(initialTerms);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    totalRows: number;
    inserted: number;
    skipped: number;
    totalApproved: number;
  } | null>(null);
  const [importError, setImportError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formWord, setFormWord] = useState("");
  const [formCategoryId, setFormCategoryId] = useState(categories[0]?.id ?? "");
  const [formSummary, setFormSummary] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formExample, setFormExample] = useState("");
  const [formStatus, setFormStatus] = useState<AdminTermItem["status"]>("APPROVED");
  const [saving, setSaving] = useState(false);

  const filtered = terms.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (categoryFilter && t.categoryId !== categoryFilter) return false;
    if (q.trim()) {
      const kw = q.trim().toLowerCase();
      if (!t.word.toLowerCase().includes(kw) && !t.summary.toLowerCase().includes(kw)) {
        return false;
      }
    }
    return true;
  });

  async function reloadTerms() {
    const res = await fetch("/api/admin/terms");
    if (res.ok) {
      const data = await res.json();
      setTerms(data.terms);
      router.refresh();
    }
  }

  function handleDownloadSample() {
    const sample =
      "\uFEFF단어,카테고리,한줄요약,상세설명,사용예시,상태\n" +
      '예시용어,성인용품,한 줄 요약 설명,"상세 설명은 따옴표로 감싸 쉼표를 포함할 수 있습니다.",사용 예시 문장,승인\n';
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bam100_terms_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    if (!csvFile) return;
    setImporting(true);
    setImportError("");
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append("file", csvFile);
      const res = await fetch("/api/admin/terms/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error ?? "CSV 등록에 실패했습니다.");
        return;
      }
      setImportResult(data);
      setCsvFile(null);
      await reloadTerms();
    } finally {
      setImporting(false);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setFormWord("");
    setFormCategoryId(categories[0]?.id ?? "");
    setFormSummary("");
    setFormDescription("");
    setFormExample("");
    setFormStatus("APPROVED");
    setShowModal(true);
  }

  function openEditModal(item: AdminTermItem) {
    setEditingId(item.id);
    setFormWord(item.word);
    setFormCategoryId(item.categoryId);
    setFormSummary(item.summary);
    setFormDescription(item.description);
    setFormExample(item.example ?? "");
    setFormStatus(item.status);
    setShowModal(true);
  }

  async function handleSaveTerm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await fetch(`/api/admin/terms/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            word: formWord,
            categoryId: formCategoryId,
            summary: formSummary,
            description: formDescription,
            example: formExample,
            status: formStatus,
          }),
        });
      } else {
        await fetch("/api/admin/terms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            word: formWord,
            categoryId: formCategoryId,
            summary: formSummary,
            description: formDescription,
            example: formExample,
          }),
        });
      }
      setShowModal(false);
      await reloadTerms();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("이 단어를 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/terms/${id}`, { method: "DELETE" });
    await reloadTerms();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">단어 관리 · CSV 등록</h1>
          <p className="mt-1 text-sm text-zinc-400">
            사전 단어를 직접 등록·수정·삭제하거나 CSV 파일로 중복 없이 일괄 등록할 수 있습니다.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
        >
          <Plus className="h-4 w-4" />
          단어 직접 등록
        </button>
      </div>

      {/* CSV 일괄 등록 */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Upload className="h-4 w-4 text-rose-400" />
              CSV 일괄 등록 (중복 자동 제외)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              컬럼 순서: <code className="text-zinc-300">단어,카테고리,한줄요약,상세설명,사용예시,상태</code> (기존 단어와 중복 시 자동 제외)
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            샘플 CSV 다운로드
          </button>
        </div>

        <form onSubmit={handleCsvImport} className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
            className="text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-zinc-700"
          />
          <button
            type="submit"
            disabled={!csvFile || importing}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {importing ? "등록 중..." : "중복 제외하고 일괄 등록"}
          </button>
        </form>

        {importError && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{importError}</p>}
        {importResult && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              총 {importResult.totalRows}행 중 <strong>{importResult.inserted}개 신규 등록</strong>,{" "}
              {importResult.skipped}개 중복 제외 완료 (현재 전체 승인 단어: {importResult.totalApproved}개)
            </span>
          </div>
        )}
      </section>

      {/* 검색 및 필터 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="단어명 또는 요약 검색..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="">전체 카테고리</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="">전체 상태</option>
            <option value="APPROVED">승인됨</option>
            <option value="PENDING">대기</option>
            <option value="REJECTED">반려</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950/60 text-zinc-400">
              <tr>
                <th className="px-4 py-3">단어</th>
                <th className="px-4 py-3">카테고리</th>
                <th className="px-4 py-3">작성자</th>
                <th className="px-4 py-3">상태</th>
                <th className="px-4 py-3">조회/좋아요</th>
                <th className="px-4 py-3 text-right">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtered.map((item) => {
                const badge = STATUS_BADGE[item.status];
                return (
                  <tr key={item.id} className="hover:bg-zinc-900/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{item.word}</div>
                      <div className="line-clamp-1 max-w-xs text-[11px] text-zinc-400">{item.summary}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{item.category.name}</td>
                    <td className="px-4 py-3 text-zinc-400">{item.author.nickname}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {item.viewCount} / {item.likeCount}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:bg-zinc-800"
                          title="수정"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                          title="삭제"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-8 text-center text-xs text-zinc-500">조건에 맞는 단어가 없습니다.</div>
          )}
        </div>
      </section>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveTerm}
            className="w-full max-w-xl space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingId ? "단어 수정" : "단어 직접 등록"}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">단어명 *</label>
                <input
                  type="text"
                  required
                  value={formWord}
                  onChange={(e) => setFormWord(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">카테고리 *</label>
                <select
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">한 줄 요약 *</label>
              <input
                type="text"
                required
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">상세 설명 *</label>
              <textarea
                rows={4}
                required
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">사용 예시</label>
                <input
                  type="text"
                  value={formExample}
                  onChange={(e) => setFormExample(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
              {editingId && (
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">상태</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as AdminTermItem["status"])}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                  >
                    <option value="APPROVED">승인됨</option>
                    <option value="PENDING">대기</option>
                    <option value="REJECTED">반려</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-zinc-800 px-4 py-2 text-xs text-zinc-400"
              >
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
