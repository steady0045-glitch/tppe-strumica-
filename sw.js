importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

const APP_URL = "https://steady0045-glitch.github.io/tppe-strumica-/";
const APP_ORIGIN = "https://steady0045-glitch.github.io";
const APP_PATH = "/tppe-strumica-/";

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

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const notification = payload.notification || {};

  const title = notification.title || data.title || "ТППЕ Струмица";

  return self.registration.showNotification(title, {
    body: notification.body || data.body || "Имате ново известување.",
    icon: APP_URL + "icons/icon-192.png",
    badge: APP_URL + "icons/icon-192.png",
    data: {
      url: APP_URL
    },
    tag: data.tag || "tppe-notification"
  });
});

// Отворање на апликацијата при клик на известување
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.stopImmediatePropagation();

  const requestedUrl = event.notification.data?.url || APP_URL;
  let targetUrl;

  try {
    targetUrl = new URL(requestedUrl, APP_URL);

    if (
      targetUrl.origin !== APP_ORIGIN ||
      !targetUrl.pathname.startsWith(APP_PATH)
    ) {
      targetUrl = new URL(APP_URL);
    }
  } catch {
    targetUrl = new URL(APP_URL);
  }

  event.waitUntil((async () => {
    const windowClients = await clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const client of windowClients) {
      if (client.url.startsWith(APP_URL)) {
        try {
          await client.navigate(targetUrl.href);
          return await client.focus();
        } catch {
          break;
        }
      }
    }

    return clients.openWindow(targetUrl.href);
  })());
});

// Кеширање
const CACHE_NAME = "tppe-strumica-v90";

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./sw.js",
  "./splash/splash-art.png",
  "./splash/splash-emblem.png",
  "./splash/building-real.webp",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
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
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME && key !== "tppe-fonts")
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Мрежни барања
self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);

  if (
    requestUrl.hostname === "fonts.googleapis.com" ||
    requestUrl.hostname === "fonts.gstatic.com"
  ) {
    event.respondWith(
      caches.open("tppe-fonts").then(cache =>
        cache.match(event.request).then(cached => {
          const network = fetch(event.request)
            .then(response => {
              if (response && (response.ok || response.type === "opaque")) {
                cache.put(event.request, response.clone());
              }
              return response;
            })
            .catch(() => cached);

          return cached || network;
        })
      )
    );
    return;
  }

  if (requestUrl.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache =>
              cache.put("./index.html", copy)
            );
          }
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then(cached => cached || fetch(event.request))
  );
});
