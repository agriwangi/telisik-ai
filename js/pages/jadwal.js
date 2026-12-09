/* Interview Kandidat v2.0 — halaman kandidat memilih jadwal Interview Offline (tautan pribadi ?t=..., berlaku 7 hari).
   Slot yang tampil: aktif, kuota tersisa, mulai > 2 jam lagi. Jadwal boleh diganti sampai 24 jam sebelum interview. */
(function () {
  const { E, icon, btn, alert, SURF, LOW, LINE, MUTED, HEAD, OK, NETRAL } = U;
  const akar = document.getElementById('akar');
  const token = new URLSearchParams(location.search).get('t') || '';
  let J = null, pilih = '', ganti = false;
  const kepala = () => '<header class="sticky top-0 z-30 ' + SURF + ' border-b ' + LINE + ' px-4 py-3 flex items-center justify-between gap-3"><div class="flex items-center gap-2.5 min-w-0">' + U.logo('h-8') + '<div class="min-w-0"><p class="font-headline text-title-md ' + HEAD + ' leading-tight">Jadwal Interview Offline</p><p class="font-mono text-mono-sm ' + MUTED + '">' + E(J ? 'No. ' + J.noKandidat : '') + '</p></div></div>' + U.temaBtn() + '</header>';
  const bingkai = isi => { akar.innerHTML = '<div class="min-h-screen flex flex-col max-w-2xl mx-auto">' + kepala() + '<main class="flex-1 p-4 flex flex-col gap-4">' + isi + '</main>' + U.hakCipta('px-4 py-3') + '</div>'; };
  const tglID = s => new Date(s + 'T00:00:00+07:00').toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  const GALAT = { TAUTAN_TIDAK_VALID: ['Tautan tidak dikenal', 'link_off'], TAUTAN_KEDALUWARSA: ['Tautan sudah kedaluwarsa', 'link_off'], JARINGAN: ['Menunggu sinyal', 'wifi_off'], SIBUK: ['Server sedang ramai', 'cloud_upload'] };
  const galat = e => { const g = GALAT[e.code] || ['Terjadi kendala', 'error']; bingkai(U.keadaan(g[0], g[1], E(e.message), btn('Coba Lagi', { jenis: 'accent', ic: 'refresh', id: 'ulang' }))); document.getElementById('ulang').addEventListener('click', muat); };

  async function muat() {
    if (!token) return bingkai(U.keadaan('Tautan tidak lengkap', 'link_off', 'Buka tautan pilih jadwal dari HRD atau dari layar terima kasih Interview Online.', btn('Ke Beranda', { href: 'index.html' })));
    bingkai(U.memuat('Mengambil jadwal…'));
    try { J = await api('jadwal.buka', {}, { token, ulang: 3 }); } catch (e) { return galat(e); }
    gambar();
  }
  const kartuTerpilih = s => '<div class="p-4 rounded-md border-2 border-forest-green flex flex-col gap-2"><p class="font-label text-label-md ' + MUTED + '">Jadwal Anda</p><p class="font-headline text-title-lg">' + E(tglID(s.tanggal)) + '</p>' +
    '<p class="flex items-center gap-2 font-body text-body-lg">' + icon('schedule') + E(s.jamMulai + '–' + s.jamSelesai) + ' WIB</p><p class="flex items-start gap-2 font-body text-body-lg">' + icon('pin_drop', 'shrink-0') + E(s.lokasi) + '</p></div>';
  function gambar() {
    const sapa = '<section class="' + SURF + ' border ' + LINE + ' rounded-lg p-5 flex flex-col gap-2"><h1 class="font-headline text-headline-sm ' + HEAD + '">Halo, ' + E(J.sapaan) + '</h1><p class="font-body text-body-md">Posisi: <strong>' + E(J.posisi || '-') + '</strong> · ' + E(J.perusahaan) + '</p></section>';
    if (J.terpilih && !ganti) {
      return bingkai(sapa + '<section class="' + SURF + ' border ' + LINE + ' rounded-lg p-5 flex flex-col gap-4"><div class="flex items-center gap-2 ' + OK + ' p-3 rounded">' + icon('event_available', 'text-title-md') + '<span class="font-label text-label-lg">Jadwal terkonfirmasi</span></div>' + kartuTerpilih(J.terpilih) +
        alert('Datang 15 menit lebih awal, bawa KTP asli, berpakaian rapi, dan gunakan sepatu tertutup. Tunjukkan nomor ' + E(J.noKandidat) + ' kepada petugas.', NETRAL, 'info') +
        (J.bolehGanti ? btn('Ganti Jadwal', { ic: 'edit_calendar', id: 'ganti' }) : '<p class="font-body text-body-md ' + MUTED + '">Perubahan jadwal kurang dari 24 jam sebelum interview hanya melalui HRD.</p>') + '</section>'), pasang();
    }
    if (J.statusAlur !== 'Menunggu Pilih Jadwal Offline' && !ganti) return bingkai(sapa + U.keadaan('Tidak ada jadwal untuk dipilih', 'event_busy', 'Status Anda: ' + E(J.statusAlur) + '. Bila ada pertanyaan, hubungi HRD.', '', true));
    const daftar = J.slot.length ? '<fieldset class="flex flex-col gap-2"><legend class="font-label text-label-lg mb-2">Pilih satu jadwal yang tersedia</legend>' + J.slot.map(s => '<label class="cursor-pointer"><input type="radio" name="slot" value="' + E(s.idSlot) + '"' + (pilih === s.idSlot ? ' checked' : '') + ' class="sr-only peer"><span class="block p-4 rounded-md border ' + LINE + ' peer-checked:border-2 peer-checked:border-forest-green peer-checked:bg-light-primary-container/40 dark:peer-checked:bg-dark-primary-container/30 peer-focus-visible:ring-4 peer-focus-visible:ring-tangerine-accent">' +
      '<span class="flex flex-wrap items-center justify-between gap-2"><span class="font-headline text-title-md">' + E(tglID(s.tanggal)) + '</span><span class="inline-flex px-2.5 py-1 rounded-full ' + (s.sisa <= 2 ? 'bg-warning-container text-on-warning-container' : NETRAL) + ' font-label text-label-md">Sisa ' + s.sisa + ' kursi</span></span>' +
      '<span class="flex items-center gap-2 font-body text-body-md mt-1">' + icon('schedule', 'text-title-md') + E(s.jamMulai + '–' + s.jamSelesai) + ' WIB</span><span class="flex items-start gap-2 font-body text-body-md">' + icon('pin_drop', 'text-title-md shrink-0') + E(s.lokasi) + '</span>' + (s.catatan ? '<span class="block font-body text-body-md ' + MUTED + ' mt-1">' + E(s.catatan) + '</span>' : '') + '</span></label>').join('') + '</fieldset>'
      : U.keadaan('Belum ada slot tersedia', 'event_busy', 'Semua slot sedang penuh atau belum dibuka. Buka lagi tautan ini nanti, atau tunggu HRD menghubungi Anda.', btn('Muat Ulang', { ic: 'refresh', id: 'ulang' }), true);
    bingkai(sapa + '<section class="' + SURF + ' border ' + LINE + ' rounded-lg p-5 flex flex-col gap-4">' + (ganti && J.terpilih ? alert('Jadwal saat ini: ' + E(tglID(J.terpilih.tanggal) + ' ' + J.terpilih.jamMulai) + ' WIB. Pilih jadwal pengganti.', NETRAL, 'info') : '') + daftar +
      (J.slot.length ? '<div class="flex flex-wrap gap-2 justify-end">' + (ganti ? btn('Batal', { id: 'batalGanti' }) : '') + btn('Konfirmasi Jadwal', { jenis: 'accent', ic: 'event_available', id: 'konfirmasi', mati: !pilih }) + '</div>' : '') + '</section>');
    pasang();
  }
  function pasang() {
    akar.querySelectorAll('input[name=slot]').forEach(r => r.addEventListener('change', () => { pilih = r.value; const k = document.getElementById('konfirmasi'); if (k) { k.outerHTML = btn('Konfirmasi Jadwal', { jenis: 'accent', ic: 'event_available', id: 'konfirmasi' }); document.getElementById('konfirmasi').addEventListener('click', e => konfirmasi(e.currentTarget)); } }));
    const k = document.getElementById('konfirmasi'); if (k) k.addEventListener('click', e => konfirmasi(e.currentTarget));
    const g = document.getElementById('ganti'); if (g) g.addEventListener('click', () => { ganti = true; pilih = ''; gambar(); });
    const b = document.getElementById('batalGanti'); if (b) b.addEventListener('click', () => { ganti = false; gambar(); });
    const u = document.getElementById('ulang'); if (u) u.addEventListener('click', muat);
  }
  async function konfirmasi(tombol) {
    if (!pilih) return U.toast('Pilih satu jadwal terlebih dahulu.', true);
    const s = J.slot.find(x => x.idSlot === pilih);
    if (!await U.dialog('Konfirmasi jadwal?', '<p class="font-body text-body-md">' + E(tglID(s.tanggal)) + ', ' + E(s.jamMulai + '–' + s.jamSelesai) + ' WIB<br>' + E(s.lokasi) + '</p>', 'Ya, Konfirmasi')) return;
    const r = await U.jalan(tombol, () => api('jadwal.pilih', { idSlot: pilih }, { token, ulang: 2 }));
    if (r) { J = r; ganti = false; pilih = ''; gambar(); U.toast('Jadwal terkonfirmasi.'); }
    else { try { J = await api('jadwal.buka', {}, { token }); gambar(); } catch (e) {} }
  }
  muat();
})();
