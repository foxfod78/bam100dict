import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { getCurrentUser, isAdultGatePassed } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { AdultGateModal } from "@/components/AdultGateModal";

export const metadata: Metadata = {
  title: "밤의 백과 - 성인 용어 · 지식 오픈 사전",
  description: "궁금하지만 물어보기 어려웠던 성인 용어와 지식을 쉽고 친근하게 찾아보는 참여형 오픈 지식사전",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, gatePassed] = await Promise.all([getCurrentUser(), isAdultGatePassed()]);

  return (
    <html lang="ko">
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
        <Navbar user={user} />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
        <footer className="mt-16 border-t border-zinc-900 py-8 text-center text-xs text-zinc-500">
          <div className="mb-2 flex items-center justify-center gap-4 text-zinc-400">
            <a href="/policies/terms" className="hover:text-rose-300">
              이용약관
            </a>
            <span>·</span>
            <a href="/policies/privacy" className="hover:text-rose-300">
              개인정보처리방침
            </a>
          </div>
          <p>밤의 백과 · 만 19세 이상 이용 가능 · 본 서비스의 정보는 참고용이며 의학적·법률적 조언을 대신하지 않습니다.</p>
        </footer>
      </body>
    </html>
  );
}
