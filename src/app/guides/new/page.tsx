import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { GuideForm } from "@/components/GuideForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "지식 가이드 작성",
  description: "레벨 10 이상 회원을 위한 지식 가이드 작성 페이지",
};

export default async function NewGuidePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-8">
          <Lock className="mx-auto h-8 w-8 text-amber-400" />
          <h1 className="text-xl font-bold text-white">로그인이 필요합니다</h1>
          <p className="text-sm text-zinc-400">
            지식 가이드는 로그인한 레벨 10 이상 회원만 작성할 수 있습니다.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/guides"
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

  if (user.level < 10 && user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-8">
          <Lock className="mx-auto h-8 w-8 text-amber-400" />
          <h1 className="text-xl font-bold text-white">레벨 10 이상부터 작성 가능합니다</h1>
          <p className="text-sm text-zinc-400">
            현재 {user.nickname}님의 레벨은 <strong className="text-purple-300">Lv.{user.level}</strong>입니다.
            용어 등록, 댓글, 좋아요 활동으로 레벨 10을 달성해 보세요!
          </p>
          <div className="pt-2">
            <Link
              href="/guides"
              className="inline-block rounded-xl border border-zinc-700 px-5 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
            >
              지식 가이드 목록으로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <GuideForm
        user={{
          id: user.id,
          nickname: user.nickname,
          role: user.role,
          level: user.level,
          titleName: user.titleName,
        }}
      />
    </div>
  );
}
