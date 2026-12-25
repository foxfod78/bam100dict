import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { getCurrentUser, isAdultGatePassed } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { AdultGateModal } from "@/components/AdultGateModal";
import { PwaRegister } from "@/components/PwaRegister";
import { MobilePwaBanner } from "@/components/MobilePwaBanner";
import { PushPromptModal } from "@/components/PushPromptModal";
import { VisitTracker } from "@/components/VisitTracker";
import {
  ExoclickPopunderScript,
  ExoclickVisibilityProvider,
  MagsrvAdSlot,
} from "@/components/HomeMagsrvAd";
import { getExoclickConfig, isExoclickActiveNow } from "@/lib/exoclick";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://bam100.xyz";

export const viewport: Viewport = {
  themeColor: "#0b0c10",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "밤의 백과 - 성인 용어 · 지식 오픈 사전",
    template: "%s | 밤의 백과",
  },
  description:
    "궁금하지만 물어보기 어려웠던 성인 용어, 성인용품, 성인 문화 지식을 쉽고 친근하게 찾아보고 함께 나누는 19+ 오픈 백과입니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "밤의 백과",
    title: "밤의 백과 - 쉽게 찾고 편하게 묻는 19+ 성인 오픈 지식사전",
    description:
      "궁금했지만 물어보기 어려웠던 성인 용어, 성인용품, 성인 문화 지식을 쉽고 친근하게 찾아보고 함께 나누는 오픈 백과입니다.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "밤의 백과 - 쉽게 찾고 편하게 묻는 성인 오픈 지식사전",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "밤의 백과 - 쉽게 찾고 편하게 묻는 19+ 성인 오픈 지식사전",
    description:
      "궁금했지만 물어보기 어려웠던 성인 용어, 성인용품, 성인 문화 지식을 쉽고 친근하게 찾아보고 함께 나누는 오픈 백과입니다.",
    images: ["/twitter-card.png"],
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "밤의 백과",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, gatePassed, exoclickConfig] = await Promise.all([
    getCurrentUser(),
    isAdultGatePassed(),
    getExoclickConfig(),
  ]);
  const exoclickActive = isExoclickActiveNow(exoclickConfig);

  return (
    <html lang="ko">
      <head>
        <meta
          httpEquiv="Delegate-CH"
          content="Sec-CH-UA https://s.magsrv.com; Sec-CH-UA-Mobile https://s.magsrv.com; Sec-CH-UA-Arch https://s.magsrv.com; Sec-CH-UA-Model https://s.magsrv.com; Sec-CH-UA-Platform https://s.magsrv.com; Sec-CH-UA-Platform-Version https://s.magsrv.com; Sec-CH-UA-Bitness https://s.magsrv.com; Sec-CH-UA-Full-Version-List https://s.magsrv.com; Sec-CH-UA-Full-Version https://s.magsrv.com;"
        />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5527663674205175"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-[#0b0c10] text-zinc-100 antialiased">
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-55HDJN6P"
          strategy="afterInteractive"
        />
        <Script id="ga4-gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <AdultGateModal initiallyVerified={gatePassed} />
        <PwaRegister />
        <PushPromptModal />
        <VisitTracker />
        <MobilePwaBanner initiallyVerified={gatePassed} />
        <Navbar user={user} />
        <ExoclickVisibilityProvider active={exoclickActive}>
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <MagsrvAdSlot insClass="eas6a97888e2" zoneId="6141932" className="mt-8" />
          </div>
          <MagsrvAdSlot insClass="eas6a97888e31" zoneId="6150634" bare />
          <ExoclickPopunderScript />
        </ExoclickVisibilityProvider>
        <footer className="mt-8 border-t border-zinc-900 py-8 text-center text-xs text-zinc-500">
          <div className="mb-2 flex items-center justify-center gap-4 text-zinc-400">
            <a href="/policies/terms" className="hover:text-rose-300">
              이용약관
            </a>
            <span>·</span>
            <a href="/policies/privacy" className="hover:text-rose-300">
              개인정보처리방침
            </a>
            <span>·</span>
            <a href="/support" className="hover:text-rose-300">
              고객센터
            </a>
          </div>
          <p>밤의 백과 · 만 19세 이상 이용 가능 · 본 서비스의 정보는 참고용이며 의학적·법률적 조언을 대신하지 않습니다.</p>
        </footer>
      </body>
    </html>
  );
}
