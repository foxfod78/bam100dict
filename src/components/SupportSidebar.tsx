"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Megaphone, HelpCircle, Mail, Headphones } from "lucide-react";

export function SupportSidebar() {
  const pathname = usePathname();

  const items = [
    { href: "/support/notices", label: "공지사항", icon: Megaphone },
    { href: "/support/faq", label: "자주묻는 질문", icon: HelpCircle },
    { href: "/support/contact", label: "문의하기", icon: Mail },
  ];

  return (
    <aside className="w-full shrink-0 lg:w-60">
      <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-4">
        <div className="mb-4 flex items-center gap-2 px-3 pt-1">
          <Headphones className="h-5 w-5 text-rose-400" />
          <span className="text-sm font-bold text-white">고객센터</span>
        </div>

        <nav className="flex flex-row gap-1.5 overflow-x-auto text-xs lg:flex-col">
          {items.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 font-semibold transition ${
                  active
                    ? "bg-rose-600 text-white"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
