/**
 * Web Push on this device: Canvas's push worker (public/canvas-sw.js, at the base path)
 * subscribes with the orchestrator's VAPID key; notifications then arrive with Canvas
 * closed. On iPhone/iPad, only once Canvas is added to the home screen.
 */
import { getAgentCanvasBasePath } from "#/utils/base-path";
import {
  deletePushSubscription,
  savePushSubscription,
  testPush,
  type PushKeys,
} from "./api/push";

export function webPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/** iOS outside the home-screen app: push exists only once installed. */
export function needsInstallForPush(): boolean {
  if (typeof window === "undefined") return false;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
  return ios && !standalone && !("PushManager" in window);
}

function scope(): string {
  return `${getAgentCanvasBasePath()}/`;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const s = scope();
  const existing = await navigator.serviceWorker.getRegistration(s);
  if (existing?.scope.endsWith(s)) return existing;
  await navigator.serviceWorker.register(`${s}canvas-sw.js`, { scope: s });
  // `ready` waits for the worker of this page's scope: Canvas's own.
  return navigator.serviceWorker.ready;
}

/** VAPID public key (base64url) as the bytes PushManager wants. */
export function keyBytes(base64url: string): Uint8Array {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function keysOf(sub: PushSubscription): PushKeys {
  const j = sub.toJSON() as {
    endpoint: string;
    keys?: { p256dh?: string; auth?: string };
  };
  return {
    endpoint: j.endpoint,
    keys: { p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" },
  };
}

/** This device's subscription, if any. */
export async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!webPushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration(scope());
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Asks the permission (needs a click), subscribes and records it; false: refused. */
export async function enableWebPush(publicKey: string): Promise<boolean> {
  if (!webPushSupported()) return false;
  const perm =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  if (perm !== "granted") return false;
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub)
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey) as BufferSource,
    });
  await savePushSubscription(keysOf(sub));
  return true;
}

export async function disableWebPush(): Promise<void> {
  const sub = await currentPushSubscription();
  if (!sub) return;
  await deletePushSubscription(sub.endpoint).catch(() => undefined);
  await sub.unsubscribe().catch(() => false);
}

export async function testWebPush(): Promise<boolean> {
  const sub = await currentPushSubscription();
  if (!sub) return false;
  return (await testPush(sub.endpoint)).sent > 0;
}
