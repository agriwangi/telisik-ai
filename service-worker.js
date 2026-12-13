/* Interview Kandidat v2.2 — service worker: jaringan lebih dulu, cadangan dari cache saat sinyal putus.
   Naikkan VERSI setiap kali berkas frontend berubah. Panggilan API (Apps Script) tidak pernah disimpan. */
const VERSI = 'interview-kandidat-v2.2';
const ASET = ['/', '/app', '/css/app.css', '/css/cetak.css', '/js/tema.js', '/js/config.js', '/js/api.js', '/js/ui.js', '/js/pwa.js', '/js/xlsx.js', '/js/antrean.js', '/js/proctor.js',
  '/js/pages/beranda.js', '/js/pages/karir.js', '/js/pages/lamar.js', '/js/pages/jadwal.js', '/js/pages/lowongan.js', '/js/pages/app.js', '/js/pages/dashboard.js', '/js/pages/kandidat.js', '/js/pages/pindai.js', '/js/pages/nilai.js', '/js/pages/dokumen.js', '/js/pages/lain.js', '/js/pages/wawancara.js', '/js/pages/tertulis.js', '/js/pindaiLembar.js', '/js/perekamLisan.js', '/vendor/qrcode.js', '/vendor/jsQR.js', '/js/pages/tes.js',
  '/assets/logo.png', '/assets/logo.webp', '/assets/icon-192.png', '/manifest.json'];

/* Cloudflare mengalihkan /app.html -> /app; respons hasil pengalihan dibungkus ulang agar boleh dipakai navigasi */
const bersih = async res => res.redirected ? new Response(await res.blob(), { status: res.status, headers: res.headers }) : res;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => Promise.all(ASET.map(u => fetch(u, { cache: 'reload' }).then(async r => { if (r.ok) await c.put(u, await bersih(r)); }).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;      // API & Google Sign-In: langsung ke jaringan
  e.respondWith((async () => {
    const c = await caches.open(VERSI);
    try {
      const res = await fetch(r);
      /* alamat berparameter (mis. tautan kandidat ?t=...) tidak pernah disimpan */
      if (res.ok && !url.search) c.put(r, (await bersih(res.clone())));
      return res;
    } catch (err) {
      const ada = await c.match(r, { ignoreSearch: true });
      if (ada) return ada;
      if (r.mode === 'navigate') {
        const nama = url.pathname.replace(/\.html$/, '');
        return (await c.match(nama === '/index' ? '/' : nama)) || (await c.match('/')) || Response.error();
      }
      return Response.error();
    }
  })());
});
