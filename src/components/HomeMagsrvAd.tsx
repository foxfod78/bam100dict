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
  dataSub,
  dataExAv,
  className = "",
}: {
  insClass: string;
  zoneId: string;
  dataSub?: string;
  dataExAv?: string;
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
      <ins
        className={insClass}
        data-zoneid={zoneId}
        {...(dataSub ? { "data-sub": dataSub } : {})}
        {...(dataExAv ? { "data-ex-av": dataExAv } : {})}
      />
    </div>
  );
}

export function HomeMagsrvAd() {
  return (
    <MagsrvAdSlot
      insClass="eas6a97888e2"
      zoneId="6142702"
      dataSub="123450000"
      dataExAv="name"
    />
  );
}
