// Shows a reminder that the server sent, and opens Hibi when it is tapped. It keeps nothing: every page still comes from the server.
self.addEventListener("install", () => self.skipWaiting());
// So that an open tab can be sent to another page.
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  const { title = "Hibi", text = "", url = "/" } = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(title, { body: text, icon: "/icons/icon-192.png", tag: title, data: { url } }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.location.origin).href;
  e.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true }), tab = tabs.find((x) => x.url === url) ?? tabs[0];
    if (!tab) return self.clients.openWindow(url);
    await tab.focus();
    // A tab from before the reminders were turned on can't be sent anywhere from here.
    if (tab.url !== url) await tab.navigate(url).catch(() => self.clients.openWindow(url));
  })());
});
