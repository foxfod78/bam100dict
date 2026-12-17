import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { NewTermForm } from "@/components/NewTermForm";
import { Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewTermPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-rose-400" />
        <h1 className="mt-3 text-xl font-bold text-white">로그인이 필요합니다</h1>
        <p className="mt-2 text-sm text-zinc-400">
          용어 등록 신청은 회원가입 및 로그인 후 이용하실 수 있습니다.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
          >
            로그인하기
          </Link>
          <Link
            href="/register"
            className="rounded-xl border border-zinc-700 px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            회원가입
          </Link>
        </div>
      </div>
    );
  }

  const categories = await prisma.category.findMany({
    where: { targetType: "TERM", isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <NewTermForm categories={categories} />
    </div>
  );
}
