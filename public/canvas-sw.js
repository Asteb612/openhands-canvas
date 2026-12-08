/*
 * Canvas push worker (factory): shows the orchestrator's Web Push notifications, even
 * with Canvas closed, and opens the linked page on click. Registered at Canvas's base
 * path (scope /canvas/): no fetch handler, it never intercepts requests (the preview
 * worker, scope /, keeps serving /preview/ frames).
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** A path the orchestrator sent ("/factory/inbox") resolved under Canvas's base path. */
function target(url) {
  const scope = new URL(self.registration.scope);
  if (!url) return scope.href;
  if (/^https?:\/\//.test(url)) return url;
  const base = scope.pathname.replace(/\/$/, "");
  return new URL(url.startsWith(base + "/") ? url : base + url, scope.origin).href;
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const scope = self.registration.scope;
  event.waitUntil(
    self.registration.showNotification(data.title || "Software factory", {
      body: data.body || "",
      tag: data.tag || undefined,
      renotify: !!data.tag,
      icon: scope + "android-chrome-192x192.png",
      badge: scope + "favicon-32x32.png",
      data: { url: target(data.url) },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      const scope = self.registration.scope;
      const win = wins.find((w) => w.url.startsWith(scope));
      if (win) return win.focus().then((w) => (w || win).navigate(url));
      return self.clients.openWindow(url);
    }),
  );
});
