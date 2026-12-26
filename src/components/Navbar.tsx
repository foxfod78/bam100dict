"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Sparkles, ShoppingBag, LogOut, ShieldCheck, User as UserIcon, Menu, X } from "lucide-react";

interface NavbarUser {
  id: string;
  nickname: string;
  avatarUrl?: string | null;
  role: "USER" | "ADMIN";
  level: number;
  titleName: string;
}

export function Navbar({ user }: { user: NavbarUser | null }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-purple-600 text-white shadow-sm">
              <BookOpen className="h-4 w-4" />
            </span>
            <span>밤의 백과</span>
            <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300">
              19+
            </span>
          </Link>

          <nav className="hidden items-center gap-5 text-sm font-medium text-zinc-400 md:flex">
            <Link href="/dictionary" className="text-zinc-100 transition hover:text-rose-400">
              용어 사전
            </Link>
            <Link href="/stories" className="text-zinc-200 transition hover:text-rose-400">
              밤의 이야기
            </Link>
            <Link href="/guides" className="text-zinc-200 transition hover:text-rose-400">
              밤의 칼럼
            </Link>
            <Link href="/consult" className="text-zinc-200 transition hover:text-rose-400">
              밤의 상담소
            </Link>
            <Link href="/quiz" className="flex items-center gap-1 text-zinc-200 transition hover:text-rose-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              밤의 퀴즈
            </Link>
            <Link
              href="/shopping"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm shadow-rose-900/40 transition hover:brightness-110 active:scale-95"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              밤의 쇼핑
            </Link>
            <a
              href="https://meetle.today"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap text-sky-300 transition hover:text-sky-200"
            >
              Meetle (랜덤쪽지)
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/account"
                className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-sm transition hover:border-rose-500/50"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.nickname}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-rose-400" />
                )}
                <span className="font-medium text-zinc-100">{user.nickname}</span>
                <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-purple-300">
                  Lv.{user.level}
                </span>
                <span className="hidden text-xs text-zinc-400 sm:inline">{user.titleName}</span>
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="hidden items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 sm:inline-flex"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  관리자
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">로그아웃</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-white"
              >
                로그인
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-rose-500"
              >
                회원가입
              </Link>
            </div>
          )}
          <button
            type="button"
            aria-label="메뉴 열기"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-zinc-800 p-2 text-zinc-300 hover:bg-zinc-900 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-zinc-800/80 bg-zinc-950 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1 text-sm">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-zinc-200 hover:bg-zinc-900"
            >
              홈
            </Link>
            <Link
              href="/dictionary"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-zinc-200 hover:bg-zinc-900"
            >
              용어 사전
            </Link>
            <Link
              href="/stories"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-rose-300 hover:bg-zinc-900"
            >
              밤의 이야기
            </Link>
            <Link
              href="/guides"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-zinc-200 hover:bg-zinc-900"
            >
              밤의 칼럼
            </Link>
            <Link
              href="/consult"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-purple-300 hover:bg-zinc-900"
            >
              밤의 상담소
            </Link>
            <Link
              href="/quiz"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-amber-300 hover:bg-zinc-900"
            >
              밤의 퀴즈
            </Link>
            <Link
              href="/shopping"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 px-3 py-2.5 text-xs font-bold text-white"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              밤의 쇼핑
            </Link>
            <a
              href="https://meetle.today"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sky-300 hover:bg-zinc-900"
            >
              Meetle (랜덤쪽지)
            </a>
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-amber-300 hover:bg-zinc-900"
              >
                관리자 페이지
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
