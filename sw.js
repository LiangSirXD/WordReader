/* 单词朗读工具 Service Worker
   策略：网络优先 + 离线兜底
   - 在线时永远拿最新版本，改代码后手机不会卡在旧缓存
   - 断网时用上一次缓存的页面，主屏幕点开照样能用（只是同步不了）
*/
const CACHE = "word-reader-v43";
const FILES = [
  "./index.html",
  "./help.html",
  "./manifest.json",
  "./phonics.json",
  "./means.json",
  "./syllables.json",
  "./align.json",
  "./phon-ipa.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;

  e.respondWith(
    fetch(e.request)
      .then(res => {
        // 成功响应顺手更新缓存，保证离线时拿到的是较新版本
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request).then(hit => {
          if (hit) return hit;
          // 导航请求（点开主屏图标）离线时回退到 index.html
          if (e.request.mode === "navigate") return caches.match("./index.html");
          return new Response("offline", { status: 503, statusText: "offline" });
        })
      )
  );
});






