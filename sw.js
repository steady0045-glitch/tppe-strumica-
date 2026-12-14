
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

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const notification = payload.notification || {};

  const title = notification.title || data.title || "ТППЕ Струмица";
  const options = {
    body: notification.body || data.body || "Имате ново известување.",
    icon: "./icons/icon-192.png",
    badge: "./icons/icon-192.png",
    data: {
      url: data.url || "./"
    },
    tag: data.tag || "tppe-notification"
  };

  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const target = new URL(
    event.notification.data?.url || "./",
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          return client.navigate(target).then(() => client.focus());
        }
      }
      return clients.openWindow(target);
    })
  );
});

const CACHE_NAME = "tppe-strumica-v89";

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

self.addEventListener("install", e =>
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  )
);

self.addEventListener("activate", e =>
  e.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys.filter(k => k !== CACHE_NAME && k !== "tppe-fonts")
            .map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
);

self.addEventListener("fetch", e => {
  const fu = new URL(e.request.url);

  if (
    fu.hostname === "fonts.googleapis.com" ||
    fu.hostname === "fonts.gstatic.com"
  ) {
    e.respondWith(
      caches.open("tppe-fonts").then(c =>
        c.match(e.request).then(hit => {
          const net = fetch(e.request)
            .then(r => {
              if (r && (r.ok || r.type === "opaque")) {
                c.put(e.request, r.clone());
              }
              return r;
            })
            .catch(() => hit);

          return hit || net;
        })
      )
    );
    return;
  }

  if (fu.origin !== self.location.origin) return;

  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache =>
            cache.put("./index.html", copy)
          );
        }
        return response;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});
