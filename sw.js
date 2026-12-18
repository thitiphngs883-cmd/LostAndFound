const CACHE_NAME = 'lost-found-v1';

// รายการไฟล์หลักที่ต้องการเก็บไว้ในแคช
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon.png'
];

// ขั้นตอนติดตั้ง Service Worker และเก็บไฟล์ลงแคช
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // ใช้ Promise.allSettled เพื่อให้ติดตั้งสำเร็จแม้ยังไม่ได้อัปโหลด icon.png
      return Promise.allSettled(
        ASSETS_TO_CACHE.map((url) => cache.add(url))
      );
    })
  );
  self.skipWaiting();
});

// ขั้นตอนเปิดใช้งาน และลบแคชเวอร์ชันเก่าทิ้ง
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// ขั้นตอนดึงข้อมูล: ลองโหลดจากอินเทอร์เน็ตก่อน (Network First)
// ถ้าไม่มีเน็ตค่อยดึงจากแคชที่บันทึกไว้
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // บันทึกสำเนาใหม่ลงแคชเฉพาะไฟล์ในโดเมนเดียวกันที่โหลดสำเร็จ
        if (response && response.status === 200 && response.type === 'basic') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // กรณีออฟไลน์ ให้ดึงจากแคชแทน
        return caches.match(event.request).then((cachedResponse) => {
          return cachedResponse || caches.match('./index.html');
        });
      })
  );
});
