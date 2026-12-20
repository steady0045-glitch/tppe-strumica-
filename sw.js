importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

const firebaseConfig = {
  apiKey: "AIzaSyB6yZwW88e6pNEuoy0M6yAFv_5v_7G8_HM",
  authDomain: "tppestrumica-859e5.firebaseapp.com",
  projectId: "tppestrumica-859e5",
  storageBucket: "tppestrumica-859e5.firebasestorage.app",
  messagingSenderId: "569570752369",
  appId: "1:569570752369:web:eb7d3bf12365296e5928d0",
  measurementId: "G-P8P0ND72H8"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

const APP_URL = "https://steady0045-glitch.github.io/tppe-strumica-/";
const APP_ORIGIN = new URL(APP_URL).origin;

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const notification = payload.notification || {};
  const title = notification.title || data.title || "ТППЕ Струмица";
  const body = notification.body || data.body || "Имате ново известување.";

  const kindRaw = String(data.type || data.kind || data.tag || "");
  const kind = /interven|alarm/i.test(kindRaw) ? "alarm" : "notice";

  // Ако апликацијата е отворена (во позадина), пушти сирена преку страницата.
  // Системскиот звук на известувањето го одредува Android/iOS; веб-апликација не може да постави свој.
  const soundOpenWindows = clients.matchAll({ type: "window", includeUncontrolled: true })
    .then(list => list.forEach(c => c.postMessage({ type: "tppe-sound", kind })))
    .catch(() => {});

  const shown = self.registration.showNotification(title, {
    body,
    icon: APP_URL + "icons/icon-192.png",
    badge: APP_URL + "icons/badge-96.png",
    data: { url: APP_URL },
    tag: data.tag || "tppe-notification",
    renotify: true,
    silent: false,
    requireInteraction: kind === "alarm",
    // Вибрација во ритам на сирена
    vibrate: kind === "alarm"
      ? [600, 200, 600, 200, 600, 200, 900]
      : [400, 150, 400, 150, 600]
  });
  return Promise.all([shown, soundOpenWindows]);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = event.notification.data && event.notification.data.url;
  let target = APP_URL;
  try {
    const candidate = new URL(rawUrl || APP_URL, APP_URL);
    if (candidate.origin === APP_ORIGIN && candidate.pathname.startsWith("/tppe-strumica-/")) {
      target = candidate.href;
    }
  } catch (_) {}

  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === APP_ORIGIN) {
        if ("navigate" in client) await client.navigate(target);
        return client.focus();
      }
    }
    return clients.openWindow(target);
  })());
});

const CACHE_NAME = "tppe-strumica-v102";
const ASSETS = [
  APP_URL,
  APP_URL + "index.html",
  APP_URL + "manifest.json",
  APP_URL + "sw.js",
  APP_URL + "splash/splash-art.png",
  APP_URL + "splash/splash-emblem.png",
  APP_URL + "splash/building-real.webp",
  APP_URL + "icons/icon-192.png",
  APP_URL + "icons/badge-96.png",
  APP_URL + "icons/icon-512.png",
  APP_URL + "icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME && key !== "tppe-fonts")
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open("tppe-fonts").then(cache =>
        cache.match(event.request).then(cached => {
          const network = fetch(event.request).then(response => {
            if (response && (response.ok || response.type === "opaque")) {
              cache.put(event.request, response.clone());
            }
            return response;
          }).catch(() => cached);
          return cached || network;
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(APP_URL + "index.html", copy));
        }
        return response;
      }).catch(() => caches.match(APP_URL + "index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
