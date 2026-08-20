/* Avis Call — service worker
 * Only job: let notifications carry action buttons (Reply / Mark as read /
 * Accept / Reject / Call Back / Message) and route taps back into the app.
 *
 * Important limitation (by web platform design, not a bug here): a service
 * worker cannot decrypt or send messages, hold the WebRTC connection, or
 * answer a call — those only exist inside the open page. So every action
 * here focuses/opens the app and hands the action off to it. There is no
 * way on the web to type a reply *inside* the notification tray without
 * opening the app (that's the native-only RemoteInput API).
 */

self.addEventListener("install", function(event){
  self.skipWaiting();
});

self.addEventListener("activate", function(event){
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", function(event){
  var action = event.action || "open";
  var data = event.notification.data || {};
  event.notification.close();

  event.waitUntil((async function(){
    var allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    var client = allClients[0];

    if (client) {
      try { await client.focus(); } catch (e) {}
    } else {
      var scope = self.registration.scope;
      client = await self.clients.openWindow(scope);
      // give the page a moment to boot before we message it
      await new Promise(function(r){ setTimeout(r, 1200); });
      var reClients = await self.clients.matchAll({ type: "window" });
      client = reClients[0] || client;
    }

    if (client && client.postMessage) {
      client.postMessage({ source: "avis-sw", action: action, data: data });
    }
  })());
});

self.addEventListener("notificationclose", function(event){
  // No-op: kept as an extension point (e.g. analytics) if ever needed.
});
