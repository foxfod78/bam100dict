"use client";

import { useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    AdProvider?: Array<Record<string, unknown>>;
  }
}

export function HomeMagsrvAd() {
  useEffect(() => {
    window.AdProvider = window.AdProvider || [];
    window.AdProvider.push({ serve: {} });
  }, []);

  return (
    <div className="flex justify-center overflow-hidden">
      <Script
        async
        type="application/javascript"
        src="https://a.magsrv.com/ad-provider.js"
        strategy="afterInteractive"
      />
      <ins className="eas6a97888e20" data-zoneid="6141930" />
    </div>
  );
}
