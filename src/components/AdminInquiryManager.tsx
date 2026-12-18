"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Trash2 } from "lucide-react";

export interface AdminInquiryItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  content: string;
  status: "PENDING" | "COMPLETED";
  adminNote: string | null;
  emailSent: boolean;
  createdAt: string;
}

export function AdminInquiryManager({ initialInquiries }: { initialInquiries: AdminInquiryItem[] }) {
  const router = useRouter();
  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>(initialInquiries);

  async function reloadInquiries() {
    const res = await fetch("/api/admin/inquiries");
    if (res.ok) {
      const data = await res.json();
      setInquiries(data.inquiries);
      router.refresh();
    }
  }

  async function toggleStatus(item: AdminInquiryItem) {
    const nextStatus = item.status === "PENDING" ? "COMPLETED" : "PENDING";
    await fetch(`/api/admin/inquiries/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await reloadInquiries();
  }

  async function saveNote(item: AdminInquiryItem, adminNote: string) {
    await fetch(`/api/admin/inquiries/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminNote }),
    });
    await reloadInquiries();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 문의를 삭제하시겠습니까?")) return;
    await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
    await reloadInquiries();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">문의 관리</h1>
        <p className="mt-1 text-sm text-zinc-400">
          고객센터를 통해 접수된 문의 내역입니다. 접수 시 biz@bam100.xyz 로도 자동 발송됩니다.
        </p>
      </div>

      {inquiries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
          접수된 문의가 없습니다.
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => (
            <div key={inq.id} className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      inq.status === "COMPLETED"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {inq.status === "COMPLETED" ? "처리완료" : "접수됨"}
                  </span>
                  <h3 className="text-base font-bold text-white">{inq.subject}</h3>
                </div>
                <span className="text-xs text-zinc-400">
                  {inq.name} ({inq.email}) · {inq.createdAt.slice(0, 10)} · 메일발송:{" "}
                  {inq.emailSent ? "성공" : "미발송"}
                </span>
              </div>

              <p className="whitespace-pre-line rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 text-xs leading-6 text-zinc-300">
                {inq.content}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  defaultValue={inq.adminNote ?? ""}
                  placeholder="관리자 메모 입력 후 포커스 이동 시 저장..."
                  onBlur={(e) => {
                    if (e.target.value !== (inq.adminNote ?? "")) {
                      saveNote(inq, e.target.value);
                    }
                  }}
                  className="flex-1 min-w-[220px] rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-rose-500"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleStatus(inq)}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    {inq.status === "COMPLETED" ? "접수로 되돌리기" : "처리완료 표시"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(inq.id)}
                    className="rounded-xl border border-zinc-800 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
