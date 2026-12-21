"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function MobilePwaBanner({ initiallyVerified }: { initiallyVerified: boolean }) {
  const [gateVerified, setGateVerified] = useState(initiallyVerified);
  const [dismissed, setDismissed] = useState(true);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isInApp, setIsInApp] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    setGateVerified(initiallyVerified);
  }, [initiallyVerified]);

  useEffect(() => {
    const onGateVerified = () => setGateVerified(true);
    window.addEventListener("adult-gate-verified", onGateVerified);
    return () => window.removeEventListener("adult-gate-verified", onGateVerified);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const ios = /iPhone|iPad|iPod/i.test(ua);
    const inApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(ua);
    setIsIos(ios);
    setIsInApp(inApp);

    const wasDismissed = localStorage.getItem("pwa_banner_dismissed") === "1";
    setDismissed(wasDismissed);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    // Check Web Push support & existing subscription
    if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) {
      setPushSupported(true);
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => {
          if (sub) setPushSubscribed(true);
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === "accepted") {
        setDismissed(true);
        localStorage.setItem("pwa_banner_dismissed", "1");
      }
      return;
    }

    if (isIos) {
      setIosGuideOpen(true);
      return;
    }

    setIosGuideOpen(true);
  }

  async function handlePushToggle() {
    if (!pushSupported || pushLoading) return;
    setPushLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();

      if (existing) {
        await existing.unsubscribe();
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        setPushSubscribed(false);
        showToast("푸시 알림이 해제되었습니다.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        showToast("브라우저 알림 권한이 차단되어 있습니다.");
        return;
      }

      const vapidRes = await fetch("/api/push/vapid");
      const vapidData = await vapidRes.json();
      if (!vapidRes.ok || !vapidData.publicKey) {
        showToast("알림 설정을 불러오지 못했습니다.");
        return;
      }

      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidData.publicKey),
      });

      const subRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription }),
      });

      if (subRes.ok) {
        setPushSubscribed(true);
        showToast("알림 설정 완료! 새 소식을 푸시로 받아보실 수 있어요.");
      } else {
        showToast("알림 등록 중 오류가 발생했습니다.");
      }
    } catch {
      showToast("이 기기/브라우저에서는 푸시 알림을 사용할 수 없습니다.");
    } finally {
      setPushLoading(false);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    localStorage.setItem("pwa_banner_dismissed", "1");
  }

  if (!gateVerified || dismissed || isStandalone) {
    return null;
  }

  return (
    <>
      {/* Mobile-only top PWA install & push banner */}
      <div className="border-b border-rose-500/30 bg-gradient-to-r from-rose-950/90 via-zinc-950 to-purple-950/90 px-3 py-2.5 md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-purple-600 text-white shadow-sm">
              <Smartphone className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-white">
                밤의 백과 앱으로 더 빠르고 은밀하게
              </div>
              <div className="truncate text-[11px] text-rose-200/80">
                홈 화면에 추가하면 1초 만에 바로 열 수 있어요
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {pushSupported && (
              <button
                type="button"
                onClick={handlePushToggle}
                disabled={pushLoading}
                aria-label="푸시 알림 설정"
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                  pushSubscribed
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-700 bg-zinc-900 text-zinc-200"
                }`}
              >
                {pushSubscribed ? (
                  <>
                    <BellRing className="h-3 w-3" />
                    ON
                  </>
                ) : (
                  <>
                    <Bell className="h-3 w-3 text-amber-300" />
                    알림
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-95"
            >
              <Download className="h-3 w-3" />
              앱 설치
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="배너 닫기"
              className="rounded-lg p-1 text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {toastMsg && (
          <div className="mt-2 rounded-lg bg-zinc-900/90 px-3 py-1.5 text-center text-[11px] text-emerald-300">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Fallback / iOS Safari Install Guide Modal */}
      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 md:hidden"
          onClick={() => setIosGuideOpen(false)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-base font-bold text-white">밤의 백과 앱 설치 안내</div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isInApp ? (
              <p className="text-xs leading-relaxed text-zinc-300">
                현재 <strong className="text-rose-300">인앱 브라우저(카카오톡·네이버 등)</strong>에서는
                앱 바로 설치가 제한됩니다.
                <br />
                <br />
                화면 메뉴에서 <strong className="text-white">‘다른 브라우저로 열기(Chrome 또는 Safari)’</strong>로
                열어주시면 바로 앱으로 설치하실 수 있습니다!
              </p>
            ) : isIos ? (
              <ol className="space-y-2.5 text-xs leading-relaxed text-zinc-300">
                <li className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
                    1
                  </span>
                  <span>
                    Safari 하단 메뉴의{" "}
                    <strong className="inline-flex items-center gap-0.5 text-white">
                      공유 버튼 <Share className="inline h-3.5 w-3.5 text-sky-400" />
                    </strong>
                    을 눌러주세요.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
                    2
                  </span>
                  <span>
                    메뉴에서 <strong className="text-white">‘홈 화면에 추가’</strong>를 선택하면 앱처럼 설치됩니다!
                  </span>
                </li>
              </ol>
            ) : (
              <p className="text-xs leading-relaxed text-zinc-300">
                브라우저 우측 상단 메뉴(⋮)를 누른 뒤{" "}
                <strong className="text-white">‘홈 화면에 추가’</strong> 또는{" "}
                <strong className="text-white">‘앱 설치’</strong>를 선택해 주세요.
              </p>
            )}

            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
}
