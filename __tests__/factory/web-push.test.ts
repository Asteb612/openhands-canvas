import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  disableWebPush,
  enableWebPush,
  keyBytes,
  webPushSupported,
} from "#/factory/web-push";

const sub = {
  endpoint: "https://push.example/abc",
  toJSON: () => ({
    endpoint: "https://push.example/abc",
    keys: { p256dh: "P".repeat(20), auth: "A".repeat(10) },
  }),
  unsubscribe: vi.fn(async () => true),
};

let current: typeof sub | null;
let calls: { url: string; method: string; body: unknown }[];
const subscribe = vi.fn(async () => {
  current = sub;
  return sub;
});
const register = vi.fn(async () => undefined);

beforeEach(() => {
  current = null;
  calls = [];
  const reg = {
    scope: "http://localhost:3000/",
    pushManager: { getSubscription: async () => current, subscribe },
  };
  vi.stubGlobal("navigator", {
    ...navigator,
    serviceWorker: {
      register,
      getRegistration: async () => (current ? reg : undefined),
      ready: Promise.resolve(reg),
    },
  });
  vi.stubGlobal("PushManager", function PushManager() {});
  vi.stubGlobal(
    "Notification",
    Object.assign(function Notification() {}, {
      permission: "default",
      requestPermission: vi.fn(async () => "granted"),
    }),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push({
        url,
        method: init.method ?? "GET",
        body: init.body ? JSON.parse(String(init.body)) : null,
      });
      return new Response(JSON.stringify({ ok: true, id: 1 }), {
        status: 200,
      });
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("web push on this device", () => {
  it("decodes the VAPID key (base64url, no padding)", () => {
    expect([...keyBytes("AQID_-8")]).toEqual([1, 2, 3, 255, 239]);
  });

  it("asks, registers Canvas's worker, subscribes with the key and records it", async () => {
    expect(webPushSupported()).toBe(true);
    expect(await enableWebPush("AQID")).toBe(true);
    expect(register).toHaveBeenCalledWith("/canvas-sw.js", { scope: "/" });
    expect(subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: new Uint8Array([1, 2, 3]),
    });
    expect(calls).toEqual([
      {
        url: expect.stringMatching(/\/push\/subscriptions$/),
        method: "POST",
        body: {
          endpoint: "https://push.example/abc",
          keys: { p256dh: "P".repeat(20), auth: "A".repeat(10) },
        },
      },
    ]);
  });

  it("a refused permission subscribes nothing; turning off forgets the device", async () => {
    vi.mocked(Notification.requestPermission).mockResolvedValueOnce("denied");
    expect(await enableWebPush("AQID")).toBe(false);
    expect(subscribe).not.toHaveBeenCalled();
    current = sub;
    await disableWebPush();
    expect(calls.at(-1)).toMatchObject({
      method: "DELETE",
      body: { endpoint: "https://push.example/abc" },
    });
    expect(sub.unsubscribe).toHaveBeenCalled();
  });
});
