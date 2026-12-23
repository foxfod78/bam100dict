"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  BookOpen,
  CheckSquare,
  MessageSquare,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  Menu,
  X,
  Megaphone,
  HelpCircle,
  Mail,
  MessageCircle,
  BookOpenCheck,
  Bell,
  Bot,
  BarChart3,
  ShoppingBag,
} from "lucide-react";

export function AdminSidebar({
  pendingApprovals,
  pendingInquiries,
}: {
  pendingApprovals: number;
  pendingInquiries: number;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="space-y-6">
      <div className="flex items-center gap-2 px-3 pt-1">
        <ShieldCheck className="h-5 w-5 text-amber-400" />
        <span className="text-sm font-bold text-white">관리자 센터</span>
      </div>

      <nav className="space-y-5 text-xs">
        <div>
          <Link
            href="/admin/users"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/users")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <Users className="h-4 w-4" />
            회원관리
          </Link>
        </div>

        <div className="space-y-1">
          <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            사전관리
          </div>
          <Link
            href="/admin/terms"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/terms")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            단어 관리 · CSV 등록
          </Link>
          <Link
            href="/admin/approvals"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/approvals")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <CheckSquare className="h-4 w-4" />
              승인 관리
            </span>
            {pendingApprovals > 0 && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                {pendingApprovals}
              </span>
            )}
          </Link>
        </div>

        <div className="space-y-1">
          <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            고객센터 관리
          </div>
          <Link
            href="/admin/notices"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/notices")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <Megaphone className="h-4 w-4" />
            공지사항 관리
          </Link>
          <Link
            href="/admin/faqs"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/faqs")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            FAQ 관리
          </Link>
          <Link
            href="/admin/inquiries"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/inquiries")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Mail className="h-4 w-4" />
              문의 관리
            </span>
            {pendingInquiries > 0 && (
              <span className="rounded-full bg-rose-500/25 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                {pendingInquiries}
              </span>
            )}
          </Link>
        </div>

        <div className="space-y-1">
          <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            커뮤니티 · 운영
          </div>
          <Link
            href="/admin/stories"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/stories")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            밤의 이야기 관리
          </Link>
          <Link
            href="/admin/guides"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/guides")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <BookOpenCheck className="h-4 w-4" />
            밤의 칼럼 관리
          </Link>
          <Link
            href="/admin/consult"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/consult")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            밤의 상담소 관리
          </Link>
          <Link
            href="/admin/comments"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/comments")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            댓글관리
          </Link>
          <div className="ml-6 space-y-0.5 border-l border-zinc-800 pl-3">
            <Link
              href="/admin/comments?tab=terms"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
            >
              용어 사전 댓글
            </Link>
            <Link
              href="/admin/comments?tab=stories"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
            >
              밤의 이야기 댓글
            </Link>
            <Link
              href="/admin/comments?tab=guides"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
            >
              밤의 칼럼 댓글
            </Link>
          </div>
          <Link
            href="/admin/policies"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/policies")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <FileText className="h-4 w-4" />
            약관관리
          </Link>
          <Link
            href="/admin/banners"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/banners")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            배너관리
          </Link>
          <Link
            href="/admin/push"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/push")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <Bell className="h-4 w-4" />
            푸시 알림 발송
          </Link>
          <Link
            href="/admin/bots"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/bots")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <Bot className="h-4 w-4" />
            자동 활동 봇
          </Link>
          <Link
            href="/admin/shopping"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/shopping")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            밤의 쇼핑 관리
          </Link>
          <Link
            href="/admin/reports"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
              pathname.startsWith("/admin/reports")
                ? "bg-rose-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            일일 리포트
          </Link>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldCheck className="h-4 w-4 text-amber-400" />
          관리자 메뉴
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

      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-24 rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-4">
          {navContent}
        </div>
      </aside>
    </>
  );
}
