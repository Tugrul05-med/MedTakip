const CACHE_NAME = 'medtakip-v7'; // Sürümü v7 yaptık

const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/manifest.json',
    '/logo.png'
];

self.addEventListener('install', (event) => {
    self.skipWaiting(); // Beklemeyi reddet, yeni sürümü anında kur
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName); // Eski sürümleri acımadan yok et
                    }
                })
            );
        })
    );
    self.clients.claim(); // Tarayıcı kontrolünü anında ele geçir
});

self.addEventListener('fetch', (event) => {
    // Sayfa yenilendiğinde veya açıldığında sunucu önbelleğini YASAKLA
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request, { cache: 'no-store' }) // <-- Kilit Nokta: Tarayıcıyı günceli indirmeye zorlar
                .then((response) => {
                    return caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, response.clone());
                        return response;
                    });
                })
                .catch(() => {
                    // İnternet tamamen kesikse mecburen eski çevrimdışı sürümü aç
                    return caches.match(event.request);
                })
        );
    } else {
        // Diğer dosyalar (ikon vb.) için normal döngü
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                    return response;
                })
                .catch(() => {
                    return caches.match(event.request);
                })
        );
    }
});
