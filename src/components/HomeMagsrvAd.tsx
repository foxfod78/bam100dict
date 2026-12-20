"use client";

import { useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    AdProvider?: Array<Record<string, unknown>>;
  }
}

export function MagsrvAdSlot({
  insClass,
  zoneId,
  className = "",
}: {
  insClass: string;
  zoneId: string;
  className?: string;
}) {
  useEffect(() => {
    window.AdProvider = window.AdProvider || [];
    window.AdProvider.push({ serve: {} });
  }, []);

  return (
    <div className={`flex w-full justify-center overflow-hidden ${className}`}>
      <Script
        async
        type="application/javascript"
        src="https://a.magsrv.com/ad-provider.js"
        strategy="afterInteractive"
      />
      <ins className={insClass} data-zoneid={zoneId} />
    </div>
  );
}

export function HomeMagsrvAd() {
  return <MagsrvAdSlot insClass="eas6a97888e20" zoneId="6142686" />;
}
