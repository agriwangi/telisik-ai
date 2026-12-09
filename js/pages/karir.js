/* Interview Kandidat v2.0 — halaman Karir di beranda: daftar lowongan aktif (judul, divisi, lokasi, ringkasan, batas akhir) + tombol Lamar */
(function () {
  const wadah = document.getElementById('daftarKarir'), cari = document.getElementById('cariKarir');
  if (!wadah) return;
  const { E, icon, MUTED, LOW, LINE, HEAD, NETRAL } = U;
  let data = [];
  const tglID = s => s ? new Date(s + 'T00:00:00+07:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '–';
  const sisaHari = s => Math.round((new Date(s + 'T23:59:59+07:00') - Date.now()) / 86400000);
  const kosong = (judul, pesan, ic) => '<div class="md:col-span-2 xl:col-span-3 p-6 rounded-md ' + LOW + ' border ' + LINE + ' flex flex-col items-center text-center gap-2">' + icon(ic || 'work_off', 'text-headline-lg') + '<p class="font-headline text-title-md">' + judul + '</p><p class="font-body text-body-md ' + MUTED + '">' + pesan + '</p></div>';
  function kartu(l) {
    const sisa = sisaHari(l.batasAkhir);
    return '<article class="rounded-md border ' + LINE + ' bg-light-surface-container-lowest dark:bg-dark-surface-container-high p-5 flex flex-col gap-3 min-w-0">' +
      '<div class="flex flex-wrap items-center gap-1.5"><span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ' + NETRAL + ' font-label text-label-md">' + E(l.level) + '</span>' + (sisa <= 3 ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">' + icon('schedule', 'text-label-md') + (sisa <= 0 ? 'Hari terakhir' : sisa + ' hari lagi') + '</span>' : '') + '</div>' +
      '<h3 class="font-headline text-title-lg ' + HEAD + '">' + E(l.judul) + '</h3>' +
      '<ul class="flex flex-col gap-1 font-body text-body-md">' +
      '<li class="flex items-start gap-2">' + icon('apartment', 'text-title-md shrink-0') + '<span>' + E(l.divisi) + ' · ' + E(l.posisi) + '</span></li>' +
      '<li class="flex items-start gap-2">' + icon('pin_drop', 'text-title-md shrink-0') + '<span>' + E(l.lokasi) + '</span></li>' +
      '<li class="flex items-start gap-2">' + icon('groups', 'text-title-md shrink-0') + '<span>Dibutuhkan ' + E(l.kebutuhan) + ' orang</span></li>' +
      '<li class="flex items-start gap-2">' + icon('event', 'text-title-md shrink-0') + '<span>Batas akhir ' + tglID(l.batasAkhir) + '</span></li></ul>' +
      '<p class="font-body text-body-md ' + MUTED + ' line-clamp-3">' + E(l.ringkasan) + '</p>' +
      '<a href="lamar.html?id=' + encodeURIComponent(l.id) + '" class="mt-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-lg ' + U.BTN.accent + '"><span>Lihat Detail &amp; Lamar</span>' + icon('arrow_forward', 'text-title-md') + '</a></article>';
  }
  function gambar() {
    const q = (cari.value || '').toLowerCase().trim();
    const cocok = data.filter(l => !q || [l.judul, l.posisi, l.divisi, l.lokasi, l.level].join(' ').toLowerCase().includes(q));
    wadah.innerHTML = !data.length ? kosong('Belum ada lowongan dibuka', 'Pantau halaman ini secara berkala. Lowongan resmi hanya diumumkan di sini dan tidak dipungut biaya.')
      : cocok.length ? cocok.map(kartu).join('') : kosong('Tidak ada yang cocok', 'Coba kata kunci lain.', 'search_off');
  }
  async function muat() {
    try {
      data = (await api('karir.daftar', {}, { ulang: 2 })).lowongan || [];
      gambar();
    } catch (e) {
      wadah.innerHTML = kosong('Daftar lowongan belum bisa dimuat', E(e.message) + ' <button type="button" id="ulangKarir" class="underline font-label">Coba lagi</button>', 'cloud_off');
      const b = document.getElementById('ulangKarir'); if (b) b.addEventListener('click', muat);
    }
  }
  cari.addEventListener('input', gambar);
  muat();
})();
