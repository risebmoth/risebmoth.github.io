/* 구종등급 계산기 — 오프라인 담당
   index.html 을 갈아끼울 때마다 아래 v1 을 v2, v3 … 로 올려주세요. */
const V = "v2";
const SHELL = "shell-" + V;
const FILES = ["./", "./index.html", "./manifest.json",
               "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES))
    .then(() => self.skipWaiting()).catch(() => {}));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.map(k => k.startsWith(SHELL) ? null : caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // 구글 폰트 — 캐시 먼저, 뒤에서 조용히 갱신
  if (url.hostname.endsWith("gstatic.com") || url.hostname.endsWith("googleapis.com")) {
    e.respondWith(caches.open("fonts-" + V).then(c =>
      c.match(req).then(hit => {
        const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; })
                              .catch(() => hit);
        return hit || net;
      })));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // 페이지 진입 — 최신을 먼저 시도하고, 연결이 없으면 저장해둔 화면
  if (req.mode === "navigate") {
    e.respondWith(fetch(req)
      .then(r => { const c = r.clone(); caches.open(SHELL).then(x => x.put("./index.html", c)); return r; })
      .catch(() => caches.match("./index.html").then(h => h || caches.match("./"))));
    return;
  }

  // 아이콘 등 — 저장해둔 것 먼저
  e.respondWith(caches.match(req).then(h => h || fetch(req).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(SHELL).then(x => x.put(req, c)); }
    return r;
  })));
});
