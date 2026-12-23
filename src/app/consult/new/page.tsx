import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { ConsultForm } from "@/components/ConsultForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 상담소 질문 작성",
  description: "로그인 회원을 위한 밤의 상담소 고민 질문 작성 페이지",
};

export default async function NewConsultPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-8">
          <Lock className="mx-auto h-8 w-8 text-amber-400" />
          <h1 className="text-xl font-bold text-white">로그인이 필요합니다</h1>
          <p className="text-sm text-zinc-400">
            밤의 상담소 질문은 로그인 후 작성할 수 있으며,
            <br />
            질문할 때마다 원하는 별칭(닉네임)으로 자유롭게 바꿔 올릴 수 있습니다.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/consult"
              className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-300"
            >
              목록으로
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-500"
            >
              로그인하기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <ConsultForm defaultNickname={user.nickname} />
    </div>
  );
}
