import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Eye, Heart } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "내가 등록한 용어 | 계정 관리",
};

function StatusBadge({ status }: { status: "PENDING" | "APPROVED" | "REJECTED" }) {
  if (status === "APPROVED") {
    return (
      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
        승인됨
      </span>
    );
  }
  if (status === "REJECTED") {
    return (
      <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-300">
        반려됨
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
      검토 대기
    </span>
  );
}

export default async function AccountTermsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const terms = await prisma.term.findMany({
    where: { authorId: user.id },
    orderBy: { createdAt: "desc" },
    include: { category: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">내가 등록한 용어</h1>
          <p className="mt-1 text-sm text-zinc-400">
            총 {terms.length.toLocaleString()}개의 용어를 등록했습니다.
          </p>
        </div>
        <Link
          href="/terms/new"
          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
        >
          새 용어 등록
        </Link>
      </div>

      {terms.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
          아직 등록한 용어가 없습니다.
        </div>
      ) : (
        <div className="space-y-3">
          {terms.map((t) => (
            <div
              key={t.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <StatusBadge status={t.status} />
                  <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                    {t.category.name}
                  </span>
                  <span className="text-zinc-500">
                    {t.createdAt.toISOString().slice(0, 10)}
                  </span>
                </div>
                {t.status === "APPROVED" ? (
                  <Link
                    href={`/terms/${t.id}`}
                    className="block text-base font-bold text-white hover:text-rose-400"
                  >
                    {t.word}
                  </Link>
                ) : (
                  <div className="text-base font-bold text-zinc-200">{t.word}</div>
                )}
                <p className="line-clamp-1 text-xs text-zinc-400">{t.summary}</p>
                {t.status === "REJECTED" && t.rejectReason && (
                  <p className="text-xs text-rose-400">반려 사유: {t.rejectReason}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 text-rose-400" />
                  {t.likeCount}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {t.viewCount}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
