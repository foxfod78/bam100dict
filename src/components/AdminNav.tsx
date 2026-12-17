"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Image as ImageIcon, FileText } from "lucide-react";

export function AdminNav() {
  const pathname = usePathname();

  const items = [
    { href: "/admin/banners", label: "배너 · 광고 관리", icon: ImageIcon },
    { href: "/admin/policies", label: "약관 버전 관리", icon: FileText },
  ];

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-4">
      {items.map((item) => {
        const active = pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? "bg-rose-600 text-white"
                : "border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
