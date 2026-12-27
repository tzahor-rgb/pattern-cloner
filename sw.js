// Template: vite.config.ts fills in VERSION and FILES at build time.
const CACHE = 'pattern-cloner-1.0.1-a31792e';
const FILES = ["./","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./help.html","./rescue.html","./licenses.txt","./kits/707/clap.wav","./kits/707/closedHat.wav","./kits/707/cowbell.wav","./kits/707/crash.wav","./kits/707/highTom.wav","./kits/707/kick.wav","./kits/707/lowTom.wav","./kits/707/midTom.wav","./kits/707/openHat.wav","./kits/707/ride.wav","./kits/707/rim.wav","./kits/707/snare.wav","./kits/707/tambourine.wav","./kits/808/clap.wav","./kits/808/claves.wav","./kits/808/closedHat.wav","./kits/808/cowbell.wav","./kits/808/crash.wav","./kits/808/highConga.wav","./kits/808/highTom.wav","./kits/808/kick.wav","./kits/808/lowConga.wav","./kits/808/lowTom.wav","./kits/808/maracas.wav","./kits/808/midTom.wav","./kits/808/openHat.wav","./kits/808/rim.wav","./kits/808/snare.wav","./assets/index-C3jtc7rC.js","./assets/index-rPXfxS_K.css","./assets/mp3.worker-BYfG2zjR.js"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('pattern-cloner-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // Newest version when online, cached version when offline or slow. The help and rescue pages are pages of their own.
    e.respondWith((async () => {
      const own = await caches.open(CACHE), cached = await own.match(e.request, { ignoreSearch: true }) ?? await own.match('./');
      const net = fetch(e.request).then(r => (r.ok ? r : cached ?? r));
      if (!cached) return net;
      return Promise.race([net.catch(() => cached), new Promise(r => setTimeout(() => r(cached), 3000))]);
    })());
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit ?? fetch(e.request)));
});
