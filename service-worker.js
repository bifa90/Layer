/* ============================================================
   Service Worker - جزيرة المغامرة
   يخزن جميع ملفات اللعبة محلياً للعمل دون اتصال
   ============================================================ */

const CACHE_NAME = 'adventure-isle-v21';
// قائمة الملفات الأساسية للتخزين المسبق
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/three.module.min.js',
  './js/main.js',
  './js/systems/world.js',
  './js/systems/player.js',
  './js/systems/camera.js',
  './js/systems/controls.js',
  './js/systems/vehicles.js',
  './js/systems/animals.js',
  './js/systems/hunting.js',
  './js/systems/audio.js',
  './js/systems/particles.js',
  './js/systems/save.js',
  './js/ui/hud.js',
  './assets/textures/icon-192.png',
  './assets/textures/icon-512.png'
];

// التثبيت: تخزين الملفات الأساسية
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // نستخدم addAll مع تجاهل الفشل الفردي لتفادي تعطل التثبيت
      return Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch((err) => console.warn('فشل تخزين:', url, err))
        )
      );
    }).then(() => self.skipWaiting())
  );
});

// التفعيل: حذف الكاش القديم
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// الجلب: استراتيجية Cache-First مع تحديث في الخلفية
self.addEventListener('fetch', (event) => {
  const req = event.request;
  // تجاهل الطلبات غير GET
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) {
        // أعد التحديث في الخلفية
        fetch(req).then((res) => {
          if (res && res.status === 200) {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
          }
        }).catch(() => {});
        return cached;
      }
      // غير موجود في الكاش: جلب من الشبكة ثم تخزين
      return fetch(req).then((res) => {
        if (!res || res.status !== 200 || res.type === 'opaque') return res;
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        return res;
      }).catch(() => {
        // صفحة احتياطية بسيطة عند انقطاع الشبكة
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
