"use client";

import { createContext, useContext, useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    AdProvider?: Array<Record<string, unknown>>;
  }
}

const ExoclickVisibilityContext = createContext<boolean>(true);

export function ExoclickVisibilityProvider({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <ExoclickVisibilityContext.Provider value={active}>
      {children}
    </ExoclickVisibilityContext.Provider>
  );
}

export function MagsrvAdSlot({
  insClass,
  zoneId,
  dataSub,
  dataExAv,
  className = "",
  bare = false,
}: {
  insClass: string;
  zoneId: string;
  dataSub?: string;
  dataExAv?: string;
  className?: string;
  bare?: boolean;
}) {
  const active = useContext(ExoclickVisibilityContext);

  useEffect(() => {
    if (!active) return;
    window.AdProvider = window.AdProvider || [];
    window.AdProvider.push({ serve: {} });
  }, [active]);

  if (!active) {
    return null;
  }

  const content = (
    <>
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
    </>
  );

  if (bare) {
    return content;
  }

  return (
    <div className={`flex w-full justify-center overflow-hidden ${className}`}>
      {content}
    </div>
  );
}

export function ExoclickPopunderScript() {
  const active = useContext(ExoclickVisibilityContext);
  if (!active) {
    return null;
  }
  return (
    <Script
      id="exoclick-popunder-6148052"
      src="/scripts/exoclick-popunder-6148052.js"
      strategy="afterInteractive"
    />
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
