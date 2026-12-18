"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    fetch("/api/visits", { method: "POST" }).catch(() => {
      // Ignore transient network errors
    });
  }, [pathname]);

  return null;
}
