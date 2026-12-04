/* Interview Kandidat v1.2 — pemasangan aplikasi (PWA): service worker, tombol pasang, panduan iOS & peramban dalam aplikasi */
(function () {
  let tawaran = null;
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const dalamAplikasi = /FBAN|FBAV|Instagram|Line\/|WhatsApp|; wv\)/i.test(ua);
  const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const p = t => '<p class="font-body text-body-md">' + t + '</p>';

  function panduan() {
    if (dalamAplikasi) return U.dialog('Buka di Chrome atau Safari', p('Anda membuka halaman dari dalam aplikasi pesan atau media sosial. Ketuk menu (titik tiga atau ikon bagikan), pilih <strong>Buka di Chrome</strong> atau <strong>Buka di Safari</strong>, lalu pasang dari sana.'), 'Mengerti', true);
    if (ios) return U.dialog('Pasang di iPhone atau iPad', p('1. Buka halaman ini di <strong>Safari</strong>.') + p('2. Ketuk tombol <strong>Bagikan</strong> (kotak dengan panah ke atas).') + p('3. Pilih <strong>Tambah ke Layar Utama</strong>, lalu ketuk <strong>Tambah</strong>.'), 'Mengerti', true);
    return U.dialog('Pasang lewat menu peramban', p('Buka menu peramban (titik tiga di Chrome atau Edge), lalu pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>. Bila pilihan itu tidak ada, aplikasi mungkin sudah terpasang.'), 'Mengerti', true);
  }
  async function pasang() {
    if (!tawaran) return panduan();
    const t = tawaran; tawaran = null;
    t.prompt();
    await t.userChoice.catch(() => {});
  }
  /* tombol disembunyikan bila aplikasi sudah dibuka sebagai aplikasi terpasang */
  const segarkan = () => { if (terpasang()) document.querySelectorAll('[data-pasang-wadah]').forEach(x => x.classList.add('hidden')); };

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); tawaran = e; });
  window.addEventListener('appinstalled', () => { tawaran = null; U.toast('Aplikasi terpasang.'); });
  document.addEventListener('click', e => { if (e.target.closest('#pasang')) pasang(); });
  document.addEventListener('DOMContentLoaded', segarkan);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js').catch(() => {}));
  window.Pasang = { segarkan };
})();
