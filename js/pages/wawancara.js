/* Interview Kandidat v1.3 — Interview Offline (tatap muka): lembar penilaian per butir, rekap otomatis, nilai akhir.
   Angka di layar hanya pratinjau; skor resmi dihitung server dengan aturan yang sama. */
(function () {
  const { E, btn, badge, badgeRek, card, field, select, input, area, alert, pct, icon, CARD, SURF, LOW, LINE, MUTED, HEAD, OK, WARN, NETRAL } = U;
  const r4 = x => Math.round(x * 10000) / 10000;
  const METODE = [['Online', 'Interview Online'], ['Offline', 'Interview Offline (Tatap Muka)'], ['Hybrid', 'Hybrid (Online + Offline)']];
  const namaMetode = m => (METODE.find(x => x[0] === m) || METODE[0])[1];
  const warnaStatus = s => s === 'Selesai' ? OK : s === 'Proses' ? WARN : NETRAL;
  const badgeTahap = (label, s) => badge(label + ': ' + s, warnaStatus(s), s === 'Selesai' ? 'check_circle' : s === 'Proses' ? 'pending' : s === 'Tidak diikuti' ? 'remove' : 'radio_button_unchecked');

  function labelRek(t, set) {
    return t >= r4(set.batas.sangat / 100) ? 'Sangat Direkomendasikan' : t >= r4(set.batas.rekom / 100) ? 'Direkomendasikan' : t >= r4(set.batas.timbang / 100) ? 'Dipertimbangkan' : 'Belum Direkomendasikan';
  }
  /* salinan aturan server (hitungWawancara_) untuk pratinjau */
  function hitungW(soal, nilai, set) {
    const komp = {}, urut = [], kosong = []; let sNB = 0, sB = 0, terisi = 0;
    soal.forEach((s, i) => {
      if (!komp[s.kompetensi]) { komp[s.kompetensi] = { nb: 0, b: 0, bobot: 0, kurang: false }; urut.push(s.kompetensi); }
      const k = komp[s.kompetensi], v = nilai[s.idSoal];
      k.bobot += s.bobot;
      if (v === undefined || v === null || v === '') { if (s.wajib) { kosong.push(i + 1); k.kurang = true; } return; }
      terisi++; k.nb += s.bobot * v / s.skalaMaks; k.b += s.bobot; sNB += s.bobot * v / s.skalaMaks; sB += s.bobot;
    });
    const lengkap = soal.length > 0 && !kosong.length && sB > 0;
    const kompetensi = urut.map(n => { const k = komp[n]; return { nama: n, bobot: r4(k.bobot), skor: k.kurang || !k.b ? null : r4(k.nb / k.b) }; });
    const total = lengkap ? r4(sNB / sB) : null;
    let alasan = '';
    soal.some((s, i) => { const v = nilai[s.idSoal]; if (s.kritis && v !== undefined && v !== null && v * 5 <= set.batas.q1 * s.skalaMaks) { alasan = 'Soal kritis K3 no. ' + (i + 1) + ' bernilai ' + v + '/' + s.skalaMaks + '.'; return true; } return false; });
    if (!alasan && lengkap) kompetensi.forEach(k => { if (!alasan && /^K3/i.test(k.nama) && k.skor !== null && k.skor < r4(set.batas.k3 / 100)) alasan = 'Kompetensi K3 di bawah ' + set.batas.k3 + '%.'; });
    const gugur = !!alasan;
    return { kompetensi, total, lengkap, terisi, jumlah: soal.length, wajibKosong: kosong, gugur, alasan, rekomendasi: gugur ? 'Belum Lolos K3' : !lengkap ? 'Belum Lengkap' : labelRek(total, set) };
  }
  /* salinan aturan server (hitungAkhir_) — tahap offline dianggap selesai bila butir wajib lengkap */
  function hitungAkhir(metode, on, off, gab, set) {
    const ikutOn = metode !== 'Offline', ikutOff = metode !== 'Online';
    const tahap = [ikutOn && on, ikutOff && off].filter(Boolean);
    const gugur = tahap.some(t => t.gugur), lengkap = tahap.every(t => t.total !== null);
    const nilai = !lengkap ? null : metode === 'Hybrid' ? r4((gab.online * on.total + gab.offline * off.total) / 100) : metode === 'Online' ? on.total : off.total;
    return { nilai, gugur, lengkap, rekomendasi: gugur ? 'Belum Lolos K3' : !lengkap ? 'Belum Lengkap' : labelRek(nilai, set) };
  }
  window.PratinjauWawancara = { hitungW, hitungAkhir };
  window.MetodeInterview = { METODE, namaMetode, badgeTahap };

  const pemilih = (daftar, no) => '<div class="' + CARD + ' p-4">' + field('Kandidat', select('no', [['', 'Pilih kandidat']].concat(daftar.map(p => [p.noKandidat, p.noKandidat + ' · ' + p.nama + ' · ' + Aplikasi.pendek(p.idBidang) + ' · ' + p.metodeInterview + ' · Offline: ' + p.statusOffline])), no, 'id="pilihW"')) + '</div>';

  Halaman.wawancara = async (k, no) => {
    const daftar = (await api('kandidat.daftar')).filter(p => p.idBidang);
    if (!k.hidup()) return;
    k.kepala('Interview Offline (Tatap Muka)', 'Pewawancara mengisi skor per butir berdasarkan kunci jawaban/indikator. Nilai dihitung otomatis.');
    const pasang = () => { const s = document.getElementById('pilihW'); if (s) s.addEventListener('change', () => { location.hash = '#/wawancara' + (s.value ? '/' + s.value : ''); }); };
    const offline = daftar.filter(p => p.metodeInterview !== 'Online');
    if (!no) {
      k.tampil(pemilih(offline.concat(daftar.filter(p => p.metodeInterview === 'Online')), '') + U.keadaan('Pilih kandidat', 'record_voice_over', offline.length ? offline.length + ' kandidat memakai metode Offline atau Hybrid.' : 'Belum ada kandidat Offline/Hybrid. Atur metode di menu Kandidat & Undangan atau pilih kandidat lalu ubah metodenya.', '', true));
      return pasang();
    }
    let d = await api('wawancara.ambil', { noKandidat: no });
    if (!k.hidup()) return;
    const ubah = Aplikasi.bisaUbah(), set = Aplikasi.awal.set;
    let nilai, catatanButir, kesimpulan, sorot = false;
    const mulai = () => { nilai = Object.assign({}, d.nilai); catatanButir = Object.assign({}, d.catatanButir); kesimpulan = d.kesimpulan || ''; };
    mulai();
    const bobotTotal = () => d.soal.reduce((a, s) => a + s.bobot, 0);

    function panelSkor() {
      const h = hitungW(d.soal, nilai, set), on = d.akhir.online;
      const off = { total: h.total, gugur: h.gugur };
      const a = hitungAkhir(d.metodeInterview, { total: on.total, gugur: on.gugur }, off, d.gabungan, set);
      const warna = x => x.gugur ? 'bg-knockout-red text-on-knockout-red' : x.total === null && x.nilai === undefined ? NETRAL : (x.nilai !== undefined ? x.nilai : x.total) === null ? NETRAL : (x.nilai !== undefined ? x.nilai : x.total) >= .7 ? OK : WARN;
      const bobot = d.metodeInterview === 'Hybrid' ? d.gabungan : d.metodeInterview === 'Online' ? { online: 100, offline: 0 } : { online: 0, offline: 100 };
      document.getElementById('progres').textContent = h.terisi + ' dari ' + h.jumlah + ' butir dinilai' + (h.wajibKosong.length ? ' · wajib belum dinilai: no. ' + h.wajibKosong.join(', ') : ' · semua butir wajib terisi');
      document.getElementById('skorW').innerHTML = '<div class="flex flex-col gap-2">' + h.kompetensi.map(x => '<div class="flex items-center justify-between gap-2 p-3 rounded ' + LOW + '"><span class="font-label text-label-md min-w-0">' + E(x.nama) + ' <span class="' + MUTED + '">(' + String(Math.round(x.bobot / bobotTotal() * 10000) / 100).replace('.', ',') + '%)</span></span><span class="font-mono text-mono-md tabular-nums shrink-0">' + pct(x.skor, 2) + '</span></div>').join('') + '</div>' +
        '<div class="p-4 rounded-md flex flex-col gap-1 ' + warna(off) + '" aria-live="polite"><span class="font-label text-label-md">Total Interview Offline</span><span id="totalW" class="font-headline text-headline-lg tabular-nums">' + pct(h.total, 2) + '</span><span class="font-label text-label-lg">' + h.rekomendasi + '</span>' + (h.gugur ? '<span class="font-body text-body-md">' + E(h.alasan) + '</span>' : '') + '</div>' +
        '<div class="p-4 rounded-md border ' + LINE + ' flex flex-col gap-2"><span class="font-label text-label-md">Nilai Akhir · ' + E(namaMetode(d.metodeInterview)) + '</span>' +
        (d.metodeInterview !== 'Offline' ? '<div class="flex justify-between gap-2 font-body text-body-md"><span>Interview Online (' + bobot.online + '%)</span><span class="font-mono tabular-nums">' + pct(on.total, 2) + (on.gugur ? ' · gugur' : '') + '</span></div>' : '') +
        '<div class="flex justify-between gap-2 font-body text-body-md"><span>Interview Offline (' + bobot.offline + '%)</span><span class="font-mono tabular-nums">' + pct(h.total, 2) + '</span></div>' +
        '<div class="p-3 rounded ' + warna({ gugur: a.gugur, nilai: a.nilai }) + ' flex flex-col"><span id="akhirW" class="font-headline text-title-lg tabular-nums">' + pct(a.nilai, 2) + '</span><span class="font-label text-label-md">' + a.rekomendasi + '</span></div>' +
        (d.akhir.beku ? alert('Kandidat sudah diputuskan. Nilai akhir resmi dibekukan saat keputusan; mengubah nilai mengembalikan status ke Pending.', NETRAL, 'lock') : '') + '</div>';
    }
    function soalHtml(s, i) {
      const n = i + 1, v = nilai[s.idSoal], kosong = sorot && s.wajib && (v === undefined || v === null);
      const skala = Array.from({ length: s.skalaMaks }, (_, j) => j + 1);
      const tombol = skala.map(x => '<label class="cursor-pointer"><input type="radio" name="w_' + E(s.idSoal) + '" value="' + x + '"' + (v === x ? ' checked' : '') + (ubah ? '' : ' disabled') + ' class="sr-only peer"><span class="w-11 h-11 rounded border ' + LINE + ' ' + (s.kritis && x * 5 <= set.batas.q1 * s.skalaMaks ? 'peer-checked:bg-knockout-red peer-checked:text-on-knockout-red' : 'peer-checked:bg-forest-green peer-checked:text-light-on-primary') + ' peer-focus-visible:ring-4 peer-focus-visible:ring-tangerine-accent flex items-center justify-center font-mono text-mono-md">' + x + '</span></label>').join('');
      return '<article id="butir' + n + '" class="' + SURF + ' ' + (kosong ? 'border-2 border-tangerine-accent' : s.kritis ? 'border-2 border-warning-amber' : 'border ' + LINE) + ' rounded-md p-4 flex flex-col gap-3 min-w-0">' +
        (s.kritis ? alert('Soal kritis K3: skor ' + Math.floor(set.batas.q1 * s.skalaMaks / 5) + ' ke bawah menggugurkan kandidat.') : '') +
        '<div class="flex flex-wrap items-start justify-between gap-2"><h2 class="font-headline text-title-md flex-1 min-w-[200px]">' + n + '. ' + E(s.pertanyaan) + '</h2><div class="flex flex-wrap gap-1.5">' + badge(s.kompetensi, NETRAL) + badge('Bobot ' + String(Math.round(s.bobot / bobotTotal() * 10000) / 100).replace('.', ',') + '%', NETRAL) + (s.wajib ? '' : badge('Opsional', NETRAL)) + '</div></div>' +
        (s.indikator ? '<div class="p-3 rounded bg-light-primary-container/40 dark:bg-dark-primary-container/30 min-w-0"><p class="font-label text-label-md text-forest-green dark:text-dark-primary mb-1">Kunci jawaban / indikator penilaian</p><p class="font-body text-body-md whitespace-pre-wrap">' + E(s.indikator) + '</p></div>' : '') +
        field('Catatan observasi', area('c_' + s.idSoal, catatanButir[s.idSoal] || '', 2, 'data-catatan="' + E(s.idSoal) + '" maxlength="500"' + (ubah ? ' placeholder="Opsional: hal yang disampaikan kandidat"' : ' readonly'))) +
        '<div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t ' + LINE + '"><span data-ket class="font-body text-body-md ' + (kosong ? 'text-on-warning-container font-label' : MUTED) + '">' + (kosong ? 'Belum dinilai (wajib)' : 'Skor 1–' + s.skalaMaks) + '</span><div class="flex gap-1.5 flex-wrap" role="radiogroup" aria-label="Skor soal ' + n + '">' + tombol + '</div></div></article>';
    }
    function gambar() {
      const p = d.peserta, m = d.metodeInterview;
      const kepala = '<div class="' + CARD + ' p-4 flex flex-col gap-3"><div class="flex flex-wrap items-center justify-between gap-3"><div class="flex flex-wrap items-center gap-2"><span class="font-mono text-mono-md px-2.5 py-1 rounded ' + LOW + '">' + E(p.noKandidat) + '</span><span class="font-label text-label-lg">' + E(p.nama) + '</span>' + badge(Aplikasi.pendek(p.idBidang), NETRAL) + badge(namaMetode(m), NETRAL, 'swap_horiz') +
        (m !== 'Offline' ? badgeTahap('Online', d.akhir.online.status) : '') + (m !== 'Online' ? badgeTahap('Offline', d.status) : '') + badge(p.statusKeputusan, NETRAL) + '</div><div class="flex flex-wrap gap-2">' +
        (m !== 'Offline' ? btn('Penilaian Online', { ic: 'fact_check', href: '#/penilaian/' + p.noKandidat }) : '') + btn('Laporan Final', { ic: 'description', href: '#/dokumen/final:' + p.noKandidat }) + (ubah ? btn('Cetak Lembar Offline', { ic: 'print', href: '#/dokumen/lembarW:' + p.idBidang }) : '') + '</div></div>' +
        (ubah ? '<div id="fMetode" class="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">' + field('Metode interview kandidat', select('metode', METODE, m)) + btn('Ubah Metode', { ic: 'swap_horiz', act: 'metode' }) + '</div>' : '') + '</div>';
      if (m === 'Online') {
        k.tampil(pemilih(daftar, no) + kepala + U.keadaan('Kandidat ini Interview Online', 'info', 'Ubah metode ke Offline atau Hybrid untuk mengisi lembar interview tatap muka. Data tahap online tidak hilang.', '', true));
        return pasang();
      }
      if (!d.soal.length) {
        k.tampil(pemilih(daftar, no) + kepala + U.keadaan('Belum ada soal interview offline', 'quiz', 'Tambahkan soal di Bank Soal & Rubrik, tab Soal Interview Offline.', btn('Buka Bank Soal', { href: '#/bank' }), true));
        return pasang();
      }
      const identitas = '<div id="fIdentitas" class="' + CARD + ' p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Pewawancara', input('pewawancara', d.pewawancara || '', 'text', 'list="daftarHrd" maxlength="100"' + (ubah ? '' : ' readonly'))) + '<datalist id="daftarHrd">' + Aplikasi.awal.hrd.map(h => '<option value="' + E(h) + '">').join('') + '</datalist>' +
        field('Tanggal interview', input('tanggal', U.keTanggalInput(d.tanggal || new Date().toISOString()), 'datetime-local', ubah ? '' : 'readonly')) + '</div>';
      const panel = '<aside class="xl:col-span-4 ' + CARD + ' p-4 sm:p-5 flex flex-col gap-4 xl:sticky xl:top-4 min-w-0"><h2 class="font-headline text-title-lg ' + HEAD + '">Rekap Otomatis</h2><p id="progres" class="font-body text-body-md ' + MUTED + '" aria-live="polite"></p><div id="skorW" class="flex flex-col gap-4"></div>' +
        field('Kesimpulan pewawancara', area('kesimpulan', kesimpulan, 5, 'id="kesimpulan" maxlength="1500"' + (ubah ? ' placeholder="Kosongkan untuk kesimpulan otomatis"' : ' readonly'))) +
        (ubah ? btn('Simpan Draf', { ic: 'save', act: 'draf', penuh: true }) + btn('Selesai &amp; Simpan Penilaian', { jenis: 'primary', ic: 'task_alt', act: 'selesai', penuh: true }) : '') +
        '<p class="font-body text-body-md ' + MUTED + '">' + (d.beku ? 'Soal kandidat ini dibekukan sejak simpan pertama; perubahan bank soal tidak mengubah hasilnya.' : 'Soal dibekukan saat pertama kali disimpan.') + (d.disimpanPada ? ' Terakhir disimpan ' + U.tgl(d.disimpanPada) + ' oleh ' + E(d.disimpanOleh) + '.' : '') + ' Angka di layar adalah pratinjau; nilai resmi dihitung server.</p></aside>';
      k.tampil(pemilih(daftar, no) + kepala + identitas + '<div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start"><div id="daftarButir" class="xl:col-span-8 flex flex-col gap-4 min-w-0">' + d.soal.map(soalHtml).join('') + '</div>' + panel + '</div>');
      pasang();
      k.isi.querySelectorAll('input[type=radio][name^="w_"]').forEach(r => r.addEventListener('change', () => {
        nilai[r.name.slice(2)] = Number(r.value); panelSkor();
        const art = r.closest('article'), ket = art && art.querySelector('[data-ket]');
        if (art && art.classList.contains('border-tangerine-accent')) { art.classList.remove('border-2', 'border-tangerine-accent'); art.classList.add('border', ...LINE.split(' ')); }
        if (ket) { ket.textContent = 'Skor 1–' + r.closest('[role=radiogroup]').querySelectorAll('input').length; ket.className = 'font-body text-body-md ' + MUTED; }
      }));
      k.isi.querySelectorAll('[data-catatan]').forEach(t => t.addEventListener('input', () => { catatanButir[t.dataset.catatan] = t.value; }));
      const ks = document.getElementById('kesimpulan'); if (ks) ks.addEventListener('input', e => { kesimpulan = e.target.value; });
      panelSkor();
    }
    const kirim = async selesai => {
      const f = U.form(document.getElementById('fIdentitas'));
      const lamaReset = d.peserta.statusKeputusan !== 'Pending';
      d = await api('wawancara.simpan', { noKandidat: no, nilai, catatanButir, kesimpulan, pewawancara: f.pewawancara, tanggal: U.dariTanggalInput(f.tanggal), versi: d.versi, selesai });
      mulai(); sorot = false; gambar();
      U.toast((selesai ? 'Penilaian offline selesai: ' + d.skor.rekomendasi : 'Draf tersimpan') + '.' + (d.reset || (lamaReset && d.peserta.statusKeputusan === 'Pending') ? ' Keputusan kembali Pending.' : ''));
    };
    Object.assign(k.aksi, {
      draf: t => U.jalan(t, () => kirim(false)),
      selesai: async t => {
        const h = hitungW(d.soal, nilai, set);
        if (!h.lengkap) {
          sorot = true; gambar();
          U.toast('Butir wajib belum dinilai: no. ' + h.wajibKosong.join(', ') + '.', true);
          const el = document.getElementById('butir' + h.wajibKosong[0]); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if (!await U.dialog('Selesaikan penilaian offline?', '<p class="font-body text-body-md">Total interview offline <strong>' + pct(h.total, 2) + '</strong> · ' + E(h.rekomendasi) + '.</p><p class="font-body text-body-md">Hasil langsung masuk rekap dan nilai akhir. Masih bisa diubah sebelum keputusan; perubahan setelah keputusan mengembalikan status ke Pending.</p>', 'Selesai &amp; Simpan')) return;
        await U.jalan(t, () => kirim(true));
      },
      metode: async t => {
        const m = U.form(document.getElementById('fMetode')).metode;
        if (m === d.metodeInterview) return U.toast('Metode tidak berubah.');
        const pesan = '<p class="font-body text-body-md">Ubah metode ' + E(no) + ' dari <strong>' + E(namaMetode(d.metodeInterview)) + '</strong> menjadi <strong>' + E(namaMetode(m)) + '</strong>?</p><p class="font-body text-body-md">Data tahap lain tidak dihapus; hanya tidak dihitung dalam nilai akhir.' + (d.peserta.statusKeputusan !== 'Pending' ? ' Keputusan ' + E(d.peserta.statusKeputusan) + ' akan kembali Pending.' : '') + '</p>';
        if (!await U.dialog('Ubah metode interview?', pesan, 'Ubah Metode')) return;
        await U.jalan(t, async () => { await api('kandidat.metode', { noKandidat: no, metodeInterview: m }); d = await api('wawancara.ambil', { noKandidat: no }); mulai(); gambar(); }, 'Metode diubah.');
      }
    });
    gambar();
  };
})();
