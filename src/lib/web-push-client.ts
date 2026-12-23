export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function isIosSafariWithoutStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((window.navigator as { standalone?: boolean }).standalone);
  return isIos && !isStandalone;
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  await navigator.serviceWorker.register("/sw.js").catch(() => {});
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function syncPushSubscriptionToServer(
  subscription: PushSubscription
): Promise<boolean> {
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subscription }),
  });
  return res.ok;
}

export type PushSubscribeResult =
  | { ok: true; subscription: PushSubscription }
  | { ok: false; reason: "unsupported" | "denied" | "vapid_error" | "server_error" | "unknown" };

export async function subscribeWebPush(): Promise<PushSubscribeResult> {
  if (!isWebPushSupported()) {
    return { ok: false, reason: "unsupported" };
  }

  try {
    await navigator.serviceWorker.register("/sw.js").catch(() => {});
    const reg = await navigator.serviceWorker.ready;

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { ok: false, reason: "denied" };
    }

    const existing = await reg.pushManager.getSubscription();
    if (existing) {
      const synced = await syncPushSubscriptionToServer(existing);
      if (!synced) return { ok: false, reason: "server_error" };
      window.dispatchEvent(new CustomEvent("push-subscription-changed", { detail: { subscribed: true } }));
      return { ok: true, subscription: existing };
    }

    const vapidRes = await fetch("/api/push/vapid");
    const vapidData = await vapidRes.json();
    if (!vapidRes.ok || !vapidData.publicKey) {
      return { ok: false, reason: "vapid_error" };
    }

    const subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidData.publicKey),
    });

    const synced = await syncPushSubscriptionToServer(subscription);
    if (!synced) {
      return { ok: false, reason: "server_error" };
    }

    window.dispatchEvent(new CustomEvent("push-subscription-changed", { detail: { subscribed: true } }));
    return { ok: true, subscription };
  } catch {
    return { ok: false, reason: "unknown" };
  }
}

export async function unsubscribeWebPush(): Promise<boolean> {
  if (!isWebPushSupported()) return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    const existing = await reg.pushManager.getSubscription();
    if (existing) {
      const endpoint = existing.endpoint;
      await existing.unsubscribe();
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
    }
    window.dispatchEvent(new CustomEvent("push-subscription-changed", { detail: { subscribed: false } }));
    return true;
  } catch {
    return false;
  }
}

export type PushPromptContext = "post" | "comment" | "answer";

export function requestPushPrompt(context: PushPromptContext = "comment"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("open-push-prompt", { detail: { context } })
  );
}

