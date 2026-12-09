/* Interview Kandidat v1.3 — kerangka aplikasi staf: login Google, menu per peran, router hash */
(function () {
  const { E, icon, btn, CARD, SURF, LOW, LINE, MUTED, HEAD } = U;
  const akar = document.getElementById('akar');
  const MENU = [
    ['dashboard', 'dashboard', 'Dashboard & Peringkat', 'AHM'], ['kandidat', 'groups', 'Kandidat & Undangan', 'AHM'], ['bank', 'quiz', 'Bank Soal & Rubrik', 'AH'],
    ['pindai', 'document_scanner', 'Pindai Lembar (OCR)', 'AH'], ['penilaian', 'fact_check', 'Penilaian & Rubrik AI', 'AHM'], ['wawancara', 'record_voice_over', 'Interview Offline', 'AHM'], ['integritas', 'shield_person', 'Log Integritas', 'AHM'],
    ['keputusan', 'gavel', 'Keputusan Manajemen', 'M'], ['dokumen', 'print', 'Dokumen Cetak A4', 'AHM'], ['arsip', 'history', 'Arsip & Riwayat', 'AHM'], ['pengaturan', 'settings', 'Pengaturan', 'A']
  ];
  const Halaman = {};
  const Aplikasi = { awal: null, urutan: 0, bersih: [] };
  window.Halaman = Halaman; window.Aplikasi = Aplikasi;

  const kodePeran = () => Aplikasi.awal.user.role[0];
  Aplikasi.bisaUbah = () => ['A', 'H'].includes(kodePeran());
  Aplikasi.namaBidang = id => (Aplikasi.awal.bidang.find(b => b.id === id) || {}).nama || 'Belum dipilih';
  Aplikasi.pendek = id => (Aplikasi.awal.bidang.find(b => b.id === id) || {}).pendek || '–';
  Aplikasi.segarkanAwal = async () => { Aplikasi.awal = await api('app.awal'); };

  /* ---------- Login ---------- */
  function masuk(pesan) {
    Aplikasi.awal = null;
    akar.innerHTML = '<div class="min-h-screen flex flex-col items-center justify-center gap-5 p-4"><div class="w-full max-w-md ' + CARD + ' rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">' +
      '<div class="flex items-center justify-between gap-3">' + U.logo('h-12') + U.temaBtn() + '</div><div><h1 class="font-headline text-headline-md ' + HEAD + '">Masuk Staf</h1><p class="font-body text-body-md ' + MUTED + '">Gunakan akun Google yang sudah didaftarkan Admin. Kandidat tidak perlu masuk di sini.</p></div>' +
      '<div id="tombolGoogle" class="flex justify-center min-h-[44px]"></div><div id="pesanMasuk">' + (pesan ? U.alert(E(pesan), U.WARN, 'block') : '') + '</div>' +
      U.alert('Email tidak terdaftar akan ditolak dan dicatat. Sesi berakhir otomatis setelah 8 jam.', U.NETRAL, 'info') +
      '<a href="index.html" class="min-h-[44px] flex items-center justify-center font-label text-label-lg underline">Kembali ke beranda</a>' +
      '<div data-pasang-wadah>' + btn('Pasang Aplikasi (1 Ketuk)', { ic: 'download', id: 'pasang', penuh: true }) + '</div></div>' + U.hakCipta() + '</div>';
    if (window.Pasang) Pasang.segarkan();
    if (/GANTI/.test(KONFIG.GOOGLE_CLIENT_ID + KONFIG.API_URL)) { document.getElementById('pesanMasuk').innerHTML = U.alert('Aplikasi belum dikonfigurasi: isi <code>js/config.js</code>.'); return; }
    pasangGoogle(0);
  }
  function pasangGoogle(coba) {
    const el = document.getElementById('tombolGoogle');
    if (!el) return;
    if (!window.google || !google.accounts) {
      if (coba > 40) { document.getElementById('pesanMasuk').innerHTML = U.alert('Tombol Google gagal dimuat. Periksa sambungan, matikan pemblokir iklan, lalu muat ulang.'); return; }
      return void setTimeout(() => pasangGoogle(coba + 1), 250);
    }
    google.accounts.id.initialize({ client_id: KONFIG.GOOGLE_CLIENT_ID, callback: async r => {
      const p = document.getElementById('pesanMasuk');
      p.innerHTML = U.memuat('Memeriksa akun…');
      try {
        const d = await api('auth.masuk', { idToken: r.credential });
        Sesi.simpan({ token: d.token, user: d.user, berakhir: d.berakhir });
        p.innerHTML = '';
        location.hash = '#/dashboard';
      } catch (e) { p.innerHTML = U.alert(E(e.message), U.WARN, 'block'); }
    } });
    google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'id', width: 280 });
  }
  async function keluar() {
    try { await api('auth.keluar'); } catch (e) {}
    Sesi.hapus(); Aplikasi.awal = null; location.hash = '#/masuk';
  }

  /* ---------- Kerangka ---------- */
  function kerangka(aktif) {
    const u = Aplikasi.awal.user, ini = u.role === 'Admin' ? 'AD' : u.role === 'HRD' ? 'HR' : 'MJ';
    const nav = MENU.filter(m => m[3].includes(kodePeran())).map(m => '<a href="#/' + m[0] + '"' + (m[0] === aktif ? ' aria-current="page"' : '') + ' class="min-h-[44px] px-3 py-2.5 rounded ' + (m[0] === aktif ? 'bg-forest-green text-light-on-primary' : MUTED + ' hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high') + ' flex items-center gap-2.5 font-label text-label-lg">' + icon(m[1], 'text-title-md') + '<span>' + E(m[2]) + '</span></a>').join('');
    akar.innerHTML = '<div class="min-h-screen flex flex-col lg:flex-row"><aside class="no-print w-full lg:w-64 lg:min-h-screen shrink-0 ' + SURF + ' border-b lg:border-b-0 lg:border-r ' + LINE + ' flex flex-col lg:justify-between sticky top-0 lg:static z-40">' +
      '<div class="p-3 lg:p-4 flex flex-col gap-3 lg:gap-6"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2.5 min-w-0">' + U.logo('h-6') + '<div class="min-w-0"><p class="whitespace-nowrap lg:whitespace-normal font-headline text-title-md ' + HEAD + ' leading-tight">Interview Kandidat</p><p class="font-label text-label-md ' + MUTED + '">' + E(u.role) + '</p></div></div>' +
      '<div class="flex items-center gap-2">' + U.temaBtn() + '<button type="button" data-menu aria-label="Buka menu" aria-expanded="false" class="lg:hidden w-[44px] h-[44px] rounded ' + LOW + ' border ' + LINE + ' flex items-center justify-center">' + icon('menu', 'text-title-md') + '</button></div></div>' +
      '<nav id="menuStaf" aria-label="Menu Staf" class="hidden lg:flex flex-col gap-1.5 max-h-[70vh] lg:max-h-none overflow-y-auto">' + nav + '</nav></div>' +
      '<div id="menuUser" class="hidden lg:block"><div class="p-4 border-t ' + LINE + ' flex items-center gap-3"><div class="w-9 h-9 shrink-0 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md flex items-center justify-center">' + ini + '</div><div class="flex flex-col flex-1 min-w-0"><span class="font-label text-label-md truncate">' + E(u.nama) + '</span><span class="font-body text-body-md ' + MUTED + '">' + E(u.role) + '</span></div><button type="button" data-keluar aria-label="Keluar" class="w-[44px] h-[44px] flex items-center justify-center rounded border ' + LINE + '">' + icon('logout', 'text-title-md') + '</button></div></div></aside>' +
      '<main class="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col gap-6"><header class="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div class="min-w-0"><h1 id="judul" class="font-headline text-headline-md ' + HEAD + '"></h1><p id="sub" class="font-body text-body-md ' + MUTED + '"></p></div><div id="samping" class="flex flex-wrap items-center gap-2"></div></header>' +
      '<div id="isi" class="flex flex-col gap-6 min-w-0"></div><p class="no-print font-mono text-mono-sm ' + MUTED + '">Interview Kandidat v1.3 · PT. Agri Wangi Sentosa</p>' + U.hakCipta() + '</main></div>';
    akar.querySelector('[data-keluar]').addEventListener('click', keluar);
    const m = akar.querySelector('[data-menu]'), n = document.getElementById('menuStaf'), mu = document.getElementById('menuUser');
    const atur = buka => { n.classList.toggle('hidden', !buka); n.classList.toggle('flex', buka); mu.classList.toggle('hidden', !buka); m.setAttribute('aria-expanded', buka); };
    m.addEventListener('click', () => atur(n.classList.contains('hidden')));
    n.addEventListener('click', e => { if (e.target.closest('a') && window.innerWidth < 1024) atur(false); });
  }

  /* konteks untuk tiap halaman */
  function konteks(urutan) {
    const isi = document.getElementById('isi');
    const aksi = {};
    const pasang = el => el.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (t && aksi[t.dataset.act]) aksi[t.dataset.act](t, t.dataset.arg); });
    pasang(isi); pasang(document.getElementById('samping'));
    return {
      isi, aksi,
      hidup: () => urutan === Aplikasi.urutan,
      kepala(judul, sub, samping) {
        if (urutan !== Aplikasi.urutan) return;
        document.getElementById('judul').textContent = judul;
        document.getElementById('sub').textContent = sub || '';
        document.getElementById('samping').innerHTML = samping || '';
        document.title = 'Interview Kandidat — ' + judul;
      },
      tampil(html) { if (urutan === Aplikasi.urutan) isi.innerHTML = html; }
    };
  }
  async function arahkan() {
    const urutan = ++Aplikasi.urutan;
    Aplikasi.bersih.splice(0).forEach(f => f());
    document.querySelectorAll('dialog').forEach(d => d.remove());
    const [, nama, arg] = (location.hash || '#/dashboard').split('/');
    if (!Sesi.baca()) { if (nama !== 'masuk') history.replaceState(null, '', '#/masuk'); return masuk(); }
    if (nama === 'masuk') return void (location.hash = '#/dashboard');
    if (!Aplikasi.awal) {
      akar.innerHTML = '<div class="p-6">' + U.memuat('Membuka aplikasi…') + '</div>';
      try { await Aplikasi.segarkanAwal(); }
      catch (e) {
        if (e.code === 'MASUK_DULU') return masuk(e.message);
        akar.innerHTML = '<div class="p-6">' + U.keadaan('Data gagal dimuat', 'error', E(e.message), btn('Coba Lagi', { jenis: 'accent', ic: 'refresh', id: 'cobaLagi' })) + '</div>';
        document.getElementById('cobaLagi').addEventListener('click', arahkan);
        return;
      }
    }
    if (urutan !== Aplikasi.urutan) return;
    const m = MENU.find(x => x[0] === nama);
    if (!m || !Halaman[nama]) return void (location.hash = '#/dashboard');
    kerangka(nama);
    const k = konteks(urutan);
    k.kepala(m[2], '');
    if (!m[3].includes(kodePeran())) return k.tampil(U.keadaan('Anda tidak punya akses', 'block', 'Halaman ini hanya untuk peran tertentu.', btn('Ke Dashboard', { href: '#/dashboard' })));
    k.tampil(U.memuat());
    k.aksi.cobaLagi = arahkan;
    try { await Halaman[nama](k, arg ? decodeURIComponent(arg) : ''); }
    catch (e) {
      console.error(e);
      k.tampil(U.keadaan('Data gagal dimuat', 'error', E(e.message) + ' Data Anda tidak berubah.', btn('Coba Lagi', { jenis: 'accent', ic: 'refresh', act: 'cobaLagi' })));
    }
  }
  Aplikasi.muatUlang = arahkan;
  window.addEventListener('hashchange', arahkan);
  document.addEventListener('DOMContentLoaded', arahkan);
})();
