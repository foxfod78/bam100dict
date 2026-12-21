"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  Heart,
  Menu,
  MessageSquare,
  User as UserIcon,
  X,
} from "lucide-react";

const MENU_ITEMS = [
  { href: "/account", label: "내 정보 관리", icon: UserIcon, exact: true },
  { href: "/account/terms", label: "내가 등록한 용어", icon: BookOpen, exact: false },
  { href: "/account/posts", label: "내가 등록한 게시글 / 댓글", icon: MessageSquare, exact: false },
  { href: "/account/likes", label: "좋아요", icon: Heart, exact: false },
  { href: "/account/quizzes", label: "퀴즈 성적표", icon: Award, exact: false },
];

export function AccountSidebar({
  nickname,
  level,
  titleName,
  avatarUrl,
}: {
  nickname: string;
  level: number;
  titleName: string;
  avatarUrl: string | null;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="space-y-5">
      <div className="flex items-center gap-3 border-b border-zinc-800/80 px-2 pb-4">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={nickname}
            className="h-11 w-11 rounded-full border border-zinc-700 object-cover"
          />
        ) : (
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <UserIcon className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-white">{nickname}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
            <span className="rounded bg-purple-500/15 px-1.5 py-0.5 font-semibold text-purple-300">
              Lv.{level}
            </span>
            <span className="truncate text-zinc-400">{titleName}</span>
          </div>
        </div>
      </div>

      <nav className="space-y-1 text-xs">
        {MENU_ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
                active
                  ? "bg-rose-600 text-white"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <UserIcon className="h-4 w-4 text-rose-400" />
          계정 관리 메뉴
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:bg-zinc-800"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 lg:hidden">
          {navContent}
        </div>
      )}

      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-24 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-4">
          {navContent}
        </div>
      </aside>
    </>
  );
}
