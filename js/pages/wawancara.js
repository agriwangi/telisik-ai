/* Interview Kandidat v2.1 — Interview Offline (tatap muka): jawaban kandidat per butir, saran skor AI (ditinjau pewawancara), rekap otomatis, nilai akhir akumulatif 2 tahap.
   Angka di layar hanya pratinjau; skor resmi dihitung server dengan aturan yang sama. */
(function () {
  const { E, btn, badge, badgeRek, card, field, select, input, area, alert, pct, icon, CARD, SURF, LOW, LINE, MUTED, HEAD, OK, WARN, NETRAL } = U;
  const r4 = x => Math.round(x * 10000) / 10000;
  const warnaStatus = s => s === 'Selesai' ? OK : s === 'Proses' ? WARN : NETRAL;
  /* status per tahap (Belum Dinilai / Proses / Selesai) dan status kelengkapan 2 tahap */
  const badgeTahap = (label, s) => badge(label + ': ' + s, warnaStatus(s), s === 'Selesai' ? 'check_circle' : s === 'Proses' ? 'pending' : 'radio_button_unchecked');
  const TAHAP = { 'Lengkap 2 Tahap': [OK, 'check_circle'], 'Online Saja': [WARN, 'pending'], 'Offline Saja': [WARN, 'pending'], 'Belum Dinilai': [NETRAL, 'radio_button_unchecked'] };
  /* v2.1: label 3 komponen ("Lengkap 3 Tahap", "Belum Lengkap (1/3)") memakai gaya yang sama */
  const gayaTahap = label => TAHAP[label] || (/^Lengkap/.test(label || '') ? TAHAP['Lengkap 2 Tahap'] : /^Belum Lengkap/.test(label || '') ? TAHAP['Online Saja'] : TAHAP['Belum Dinilai']);
  const badgeKelengkapan = (label, ket) => { const t = gayaTahap(label); return '<span title="' + E(ket || label) + '">' + badge(label || 'Belum Dinilai', t[0], t[1]) + '</span>'; };
  const kodeTahap = (on, off) => on && off ? 'Lengkap' : on ? 'Online' : off ? 'Offline' : 'Belum';
  const LABEL_TAHAP = { Lengkap: 'Lengkap 2 Tahap', Online: 'Online Saja', Offline: 'Offline Saja', Belum: 'Belum Dinilai' };
  const KET_TAHAP = { Lengkap: 'Lengkap — Online & Offline', Online: 'Belum Lengkap — Menunggu Interview Offline', Offline: 'Belum Lengkap — Menunggu Interview Online', Belum: 'Belum Dinilai — Menunggu Interview Online & Offline' };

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
  /* salinan aturan server (nilaiAkumulatif_ + hitungAkhir_): Nilai Akhir = Online x bobot + Offline x bobot.
     Tahap yang belum selesai bernilai 0, tidak dinormalisasi menjadi 100%. Dihitung dalam satuan 1/10000 lalu dibulatkan sekali. */
  /* v2.1: komponen ketiga "Wawancara Tertulis (Massal)" ikut dihitung hanya bila bobotnya > 0 (bawaan 0 = persis v2.0) */
  function nilaiAkumulatif(onTotal, offTotal, gab, tulTotal) {
    const bt = Number(gab.tertulis) || 0;
    if (!(bt > 0) || tulTotal === undefined) tulTotal = null;
    if (onTotal === null && offTotal === null && tulTotal === null) return null;
    const on = Math.round((onTotal || 0) * 10000), off = Math.round((offTotal || 0) * 10000), tul = Math.round((tulTotal || 0) * 10000);
    return Math.round((Number(gab.online) * on + Number(gab.offline) * off + bt * tul) / 100) / 10000;
  }
  const NAMA_TAHAP = { online: 'Interview Online', tertulis: 'Wawancara Tertulis', offline: 'Interview Offline' };
  function statusTahap(onS, offS, tulS, gab) {
    if (!(Number(gab.tertulis) > 0)) { const kode = kodeTahap(onS, offS); return { kode, label: LABEL_TAHAP[kode], ket: KET_TAHAP[kode] }; }
    const sel = { online: onS, tertulis: tulS, offline: offS }, wajib = ['online', 'tertulis', 'offline'].filter(x => Number(gab[x]) > 0);
    const sudah = wajib.filter(x => sel[x]), kurang = wajib.filter(x => !sel[x]), nama = a => a.map(x => NAMA_TAHAP[x]).join(' & ');
    if (!kurang.length) return { kode: 'Lengkap', label: 'Lengkap ' + wajib.length + ' Tahap', ket: 'Lengkap — ' + nama(wajib) };
    if (!onS && !offS && !tulS) return { kode: 'Belum', label: 'Belum Dinilai', ket: 'Belum Dinilai — Menunggu ' + nama(kurang) };
    return { kode: 'Sebagian', label: 'Belum Lengkap (' + sudah.length + '/' + wajib.length + ')', ket: 'Belum Lengkap — Menunggu ' + nama(kurang) };
  }
  function hitungAkhir(on, off, gab, set, tul) {
    tul = tul || { total: null, gugur: false };
    const ikutT = Number(gab.tertulis) > 0, tahap = statusTahap(on.total !== null, off.total !== null, tul.total !== null, gab);
    const gugur = !!(on.gugur || off.gugur || (ikutT && tul.gugur)), nilai = nilaiAkumulatif(on.total, off.total, gab, tul.total);
    return { nilai, gugur, lengkap: tahap.kode === 'Lengkap', tahap, rekomendasi: gugur ? 'Belum Lolos K3' : nilai === null ? 'Belum Lengkap' : labelRek(nilai, set) };
  }
  /* rincian rumus untuk layar & cetak: "(Online 80,00% × 50%) + (Offline 0,00% × 50%) = 40,00%" */
  const persen = x => (x === null || x === undefined ? 0 : x * 100).toFixed(2).replace('.', ',') + '%';
  const rumus = (on, off, gab, nilai, tul) => '(Online ' + persen(on) + ' × ' + gab.online + '%) + ' + (Number(gab.tertulis) > 0 ? '(Tertulis ' + persen(tul) + ' × ' + gab.tertulis + '%) + ' : '') + '(Offline ' + persen(off) + ' × ' + gab.offline + '%) = ' + (nilai === null ? '–' : persen(nilai));
  window.PratinjauWawancara = { hitungW, hitungAkhir, nilaiAkumulatif, rumus, statusTahap, labelRek };
  window.TahapInterview = { badgeTahap, badgeKelengkapan, LABEL_TAHAP, KET_TAHAP };

  const pemilih = (daftar, no) => '<div class="' + CARD + ' p-4">' + field('Kandidat', select('no', [['', 'Pilih kandidat']].concat(daftar.map(p => [p.noKandidat, p.noKandidat + ' · ' + p.nama + ' · ' + Aplikasi.pendek(p.idBidang) + ' · ' + (p.statusTahap || 'Belum Dinilai') + ' · Offline: ' + p.statusOffline])), no, 'id="pilihW"')) + '</div>';

  Halaman.wawancara = async (k, no) => {
    const daftar = (await api('kandidat.daftar')).filter(p => p.idBidang);
    if (!k.hidup()) return;
    k.kepala('Interview Offline (Tatap Muka)', 'Pewawancara mengisi skor per butir berdasarkan kunci jawaban/indikator. Nilai dihitung otomatis.');
    const pasang = () => { const s = document.getElementById('pilihW'); if (s) s.addEventListener('change', () => { location.hash = '#/wawancara' + (s.value ? '/' + s.value : ''); }); };
    if (!no) {
      const menunggu = daftar.filter(p => p.statusOffline !== 'Selesai');
      k.tampil(pemilih(menunggu.concat(daftar.filter(p => p.statusOffline === 'Selesai')), '') + U.keadaan('Pilih kandidat', 'record_voice_over', 'Setiap kandidat menempuh 2 tahap: Interview Online lalu Interview Offline sebagai penyempurna nilai. ' + menunggu.length + ' kandidat belum selesai interview offline.', '', true));
      return pasang();
    }
    let d = await api('wawancara.ambil', { noKandidat: no });
    if (!k.hidup()) return;
    const ubah = Aplikasi.bisa('nilai.offline'), set = Aplikasi.awal.set;
    let nilai, catatanButir, kesimpulan, jawaban, sorot = false;
    /* v2.0: jawaban yang sudah diketik tidak pernah dibuang — saat AI sibuk/gagal, teks tetap di layar dan sudah tersimpan di server */
    const mulai = () => { nilai = Object.assign({}, d.nilai); catatanButir = Object.assign({}, d.catatanButir); kesimpulan = d.kesimpulan || ''; jawaban = Object.assign({}, d.jawabanButir || {}, jawaban || {}); };
    mulai();
    const bobotTotal = () => d.soal.reduce((a, s) => a + s.bobot, 0);

    function panelSkor() {
      const h = hitungW(d.soal, nilai, set), on = d.akhir.online, tl = d.akhir.tertulis || { total: null, gugur: false, status: 'Belum Dinilai' };
      const off = { total: h.total, gugur: h.gugur };
      const a = hitungAkhir({ total: on.total, gugur: on.gugur }, off, d.gabungan, set, { total: tl.total, gugur: tl.gugur });
      const warna = x => x.gugur ? 'bg-knockout-red text-on-knockout-red' : x.total === null && x.nilai === undefined ? NETRAL : (x.nilai !== undefined ? x.nilai : x.total) === null ? NETRAL : (x.nilai !== undefined ? x.nilai : x.total) >= .7 ? OK : WARN;
      const bobot = d.gabungan;
      document.getElementById('progres').textContent = h.terisi + ' dari ' + h.jumlah + ' butir dinilai' + (h.wajibKosong.length ? ' · wajib belum dinilai: no. ' + h.wajibKosong.join(', ') : ' · semua butir wajib terisi');
      document.getElementById('skorW').innerHTML = '<div class="flex flex-col gap-2">' + h.kompetensi.map(x => '<div class="flex items-center justify-between gap-2 p-3 rounded ' + LOW + '"><span class="font-label text-label-md min-w-0">' + E(x.nama) + ' <span class="' + MUTED + '">(' + String(Math.round(x.bobot / bobotTotal() * 10000) / 100).replace('.', ',') + '%)</span></span><span class="font-mono text-mono-md tabular-nums shrink-0">' + pct(x.skor, 2) + '</span></div>').join('') + '</div>' +
        '<div class="p-4 rounded-md flex flex-col gap-1 ' + warna(off) + '" aria-live="polite"><span class="font-label text-label-md">Total Interview Offline</span><span id="totalW" class="font-headline text-headline-lg tabular-nums">' + pct(h.total, 2) + '</span><span class="font-label text-label-lg">' + h.rekomendasi + '</span>' + (h.gugur ? '<span class="font-body text-body-md">' + E(h.alasan) + '</span>' : '') + '</div>' +
        '<div class="p-4 rounded-md border ' + LINE + ' flex flex-col gap-2"><span class="font-label text-label-md">Nilai Akhir Akumulatif ' + (Number(bobot.tertulis) > 0 ? '3' : '2') + ' Tahap</span>' +
        '<div class="flex justify-between gap-2 font-body text-body-md"><span>Interview Online (' + bobot.online + '%)</span><span class="font-mono tabular-nums">' + (on.total === null ? '0,00% · belum' : pct(on.total, 2)) + (on.gugur ? ' · gugur' : '') + '</span></div>' +
        (Number(bobot.tertulis) > 0 ? '<div class="flex justify-between gap-2 font-body text-body-md"><span>Wawancara Tertulis (' + bobot.tertulis + '%)</span><span class="font-mono tabular-nums">' + (tl.total === null ? '0,00% · ' + E(tl.status === 'Belum Dinilai' ? 'belum' : tl.status) : pct(tl.total, 2)) + (tl.gugur ? ' · gugur' : '') + '</span></div>' : '') +
        '<div class="flex justify-between gap-2 font-body text-body-md"><span>Interview Offline (' + bobot.offline + '%)</span><span class="font-mono tabular-nums">' + (h.total === null ? '0,00% · belum' : pct(h.total, 2)) + '</span></div>' +
        '<p id="rumusW" class="font-mono text-mono-sm ' + MUTED + ' break-words">' + rumus(on.total, h.total, bobot, a.nilai, tl.total) + '</p>' +
        '<div class="p-3 rounded ' + warna({ gugur: a.gugur, nilai: a.nilai }) + ' flex flex-col"><span id="akhirW" class="font-headline text-title-lg tabular-nums">' + pct(a.nilai, 2) + '</span><span class="font-label text-label-md">' + a.rekomendasi + '</span><span id="tahapW" class="font-body text-body-md">' + E(a.tahap.ket) + '</span></div>' +
        (d.akhir.beku ? alert('Kandidat sudah diputuskan. Nilai akhir resmi dibekukan saat keputusan; mengubah nilai mengembalikan status ke Pending.', NETRAL, 'lock') : '') + '</div>';
    }
    /* saran AI per butir: skor + alasan singkat; tanda bila pewawancara menyesuaikan */
    function infoAi(s) {
      const a = (d.aiButir || {})[s.idSoal], v = nilai[s.idSoal];
      const tombol = ubah ? btn('Nilai Otomatis dengan AI', { ic: 'auto_awesome', act: 'aiSatu', arg: s.idSoal, mati: !d.aiAktif, label: d.aiAktif ? 'Nilai otomatis butir ini dengan AI' : 'Kunci AI belum diisi di Script Properties' }) : '';
      if (!a) return tombol ? '<div class="flex flex-wrap items-center gap-2">' + tombol + '<span class="font-body text-body-md ' + MUTED + '">' + (d.aiAktif ? 'AI memberi saran skor 1–' + s.skalaMaks + ' + alasan; Anda yang memutuskan.' : 'AI nonaktif: nilai manual.') + '</span></div>' : '';
      const sesuai = v !== undefined && v !== null && Number(v) !== Number(a.skor);
      return '<div data-ai="' + E(s.idSoal) + '" class="p-3 rounded ' + LOW + ' border ' + LINE + ' flex flex-col gap-2 min-w-0"><div class="flex flex-wrap items-center gap-1.5">' + badge('Saran AI: ' + a.skor + '/' + s.skalaMaks, NETRAL, 'auto_awesome') +
        (sesuai ? badge('Disesuaikan pewawancara: AI ' + a.skor + ' → ' + v, WARN, 'edit') : v !== undefined && v !== null ? badge('Sesuai saran AI', OK, 'check') : '') + '</div><p class="font-body text-body-md break-words">' + E(a.alasan || '-') + '</p>' + (tombol ? '<div>' + tombol.replace('Nilai Otomatis dengan AI', 'Nilai Ulang dengan AI') + '</div>' : '') + '</div>';
    }
    function soalHtml(s, i) {
      const n = i + 1, v = nilai[s.idSoal], kosong = sorot && s.wajib && (v === undefined || v === null);
      const skala = Array.from({ length: s.skalaMaks }, (_, j) => j + 1);
      const tombol = skala.map(x => '<label class="cursor-pointer"><input type="radio" name="w_' + E(s.idSoal) + '" value="' + x + '"' + (v === x ? ' checked' : '') + (ubah ? '' : ' disabled') + ' class="sr-only peer"><span class="w-11 h-11 rounded border ' + LINE + ' ' + (s.kritis && x * 5 <= set.batas.q1 * s.skalaMaks ? 'peer-checked:bg-knockout-red peer-checked:text-on-knockout-red' : 'peer-checked:bg-forest-green peer-checked:text-light-on-primary') + ' peer-focus-visible:ring-4 peer-focus-visible:ring-tangerine-accent flex items-center justify-center font-mono text-mono-md">' + x + '</span></label>').join('');
      return '<article id="butir' + n + '" class="' + SURF + ' ' + (kosong ? 'border-2 border-tangerine-accent' : s.kritis ? 'border-2 border-warning-amber' : 'border ' + LINE) + ' rounded-md p-4 flex flex-col gap-3 min-w-0">' +
        (s.kritis ? alert('Soal kritis K3: skor ' + Math.floor(set.batas.q1 * s.skalaMaks / 5) + ' ke bawah menggugurkan kandidat.') : '') +
        '<div class="flex flex-wrap items-start justify-between gap-2"><h2 class="font-headline text-title-md flex-1 min-w-[200px]">' + n + '. ' + E(s.pertanyaan) + '</h2><div class="flex flex-wrap gap-1.5">' + badge(s.kompetensi, NETRAL) + badge('Bobot ' + String(Math.round(s.bobot / bobotTotal() * 10000) / 100).replace('.', ',') + '%', NETRAL) + (s.wajib ? '' : badge('Opsional', NETRAL)) + '</div></div>' +
        (s.indikator ? '<div class="p-3 rounded bg-light-primary-container/40 dark:bg-dark-primary-container/30 min-w-0"><p class="font-label text-label-md text-forest-green dark:text-dark-primary mb-1">Kunci jawaban / indikator penilaian</p><p class="font-body text-body-md whitespace-pre-wrap">' + E(s.indikator) + '</p></div>' : '') +
        field('Jawaban kandidat', area('j_' + s.idSoal, jawaban[s.idSoal] || '', 3, 'data-jawab="' + E(s.idSoal) + '" maxlength="2000"' + (ubah ? ' placeholder="Tulis inti jawaban kandidat (tanpa nama/HP/email) untuk dinilai AI"' : ' readonly'))) +
        infoAi(s) +
        field('Catatan observasi', area('c_' + s.idSoal, catatanButir[s.idSoal] || '', 2, 'data-catatan="' + E(s.idSoal) + '" maxlength="500"' + (ubah ? ' placeholder="Opsional: hal yang disampaikan kandidat"' : ' readonly'))) +
        '<div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t ' + LINE + '"><span data-ket class="font-body text-body-md ' + (kosong ? 'text-on-warning-container font-label' : MUTED) + '">' + (kosong ? 'Belum dinilai (wajib)' : 'Skor 1–' + s.skalaMaks) + '</span><div class="flex gap-1.5 flex-wrap" role="radiogroup" aria-label="Skor soal ' + n + '">' + tombol + '</div></div></article>';
    }
    function gambar() {
      const p = d.peserta;
      const kepala = '<div class="' + CARD + ' p-4 flex flex-col gap-3"><div class="flex flex-wrap items-center justify-between gap-3"><div class="flex flex-wrap items-center gap-2"><span class="font-mono text-mono-md px-2.5 py-1 rounded ' + LOW + '">' + E(p.noKandidat) + '</span><span class="font-label text-label-lg">' + E(p.nama) + '</span>' + badge(Aplikasi.pendek(p.idBidang), NETRAL) +
        badgeTahap('Online', d.akhir.online.status) + badgeTahap('Offline', d.status) + badgeKelengkapan(d.akhir.tahap.label, d.akhir.tahap.ket) + badge(p.statusKeputusan, NETRAL) + '</div><div class="flex flex-wrap gap-2">' +
        btn('Penilaian Online', { ic: 'fact_check', href: '#/penilaian/' + p.noKandidat }) + btn('Laporan Final', { ic: 'description', href: '#/dokumen/final:' + p.noKandidat }) + (ubah ? btn('Cetak Lembar Offline', { ic: 'print', href: '#/dokumen/lembarW:' + p.idBidang }) : '') + '</div></div></div>';
      if (!d.soal.length) {
        k.tampil(pemilih(daftar, no) + kepala + U.keadaan('Belum ada soal interview offline', 'quiz', 'Tambahkan soal di Bank Soal & Rubrik, tab Soal Interview Offline.', btn('Buka Bank Soal', { href: '#/bank' }), true));
        return pasang();
      }
      const identitas = '<div id="fIdentitas" class="' + CARD + ' p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Pewawancara', input('pewawancara', d.pewawancara || '', 'text', 'list="daftarHrd" maxlength="100"' + (ubah ? '' : ' readonly'))) + '<datalist id="daftarHrd">' + Aplikasi.awal.hrd.map(h => '<option value="' + E(h) + '">').join('') + '</datalist>' +
        field('Tanggal interview', input('tanggal', U.keTanggalInput(d.tanggal || new Date().toISOString()), 'datetime-local', ubah ? '' : 'readonly')) + '</div>';
      const panel = '<aside class="xl:col-span-4 ' + CARD + ' p-4 sm:p-5 flex flex-col gap-4 xl:sticky xl:top-4 min-w-0"><h2 class="font-headline text-title-lg ' + HEAD + '">Rekap Otomatis</h2><p id="progres" class="font-body text-body-md ' + MUTED + '" aria-live="polite"></p><div id="skorW" class="flex flex-col gap-4"></div>' +
        field('Kesimpulan pewawancara', area('kesimpulan', kesimpulan, 5, 'id="kesimpulan" maxlength="1500"' + (ubah ? ' placeholder="Kosongkan untuk kesimpulan otomatis"' : ' readonly'))) +
        (ubah ? btn('Nilai Semua dengan AI', { jenis: 'accent', ic: 'auto_awesome', act: 'aiSemua', penuh: true, mati: !d.aiAktif, label: d.aiAktif ? 'Nilai semua butir yang sudah berisi jawaban dengan AI' : 'Kunci AI belum diisi' }) +
          '<p class="font-body text-body-md ' + MUTED + '">AI hanya memberi saran skor dari jawaban yang Anda tulis (tanpa identitas kandidat). Tinjau tiap skor, ubah bila perlu, lalu simpan. Penyesuaian dari saran AI dicatat di riwayat.</p>' +
          btn('Simpan Draf', { ic: 'save', act: 'draf', penuh: true }) + btn('Selesai &amp; Simpan Penilaian', { jenis: 'primary', ic: 'task_alt', act: 'selesai', penuh: true }) : '') +
        '<p class="font-body text-body-md ' + MUTED + '">' + (d.beku ? 'Soal kandidat ini dibekukan sejak simpan pertama; perubahan bank soal tidak mengubah hasilnya.' : 'Soal dibekukan saat pertama kali disimpan.') + (d.disimpanPada ? ' Terakhir disimpan ' + U.tgl(d.disimpanPada) + ' oleh ' + E(d.disimpanOleh) + '.' : '') + ' Angka di layar adalah pratinjau; nilai resmi dihitung server.</p></aside>';
      k.tampil(pemilih(daftar, no) + kepala + identitas + '<div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start"><div id="daftarButir" class="xl:col-span-8 flex flex-col gap-4 min-w-0">' + d.soal.map(soalHtml).join('') + '</div>' + panel + '</div>');
      pasang();
      pasangButir(k.isi);
      const ks = document.getElementById('kesimpulan'); if (ks) ks.addEventListener('input', e => { kesimpulan = e.target.value; });
      panelSkor();
    }
    function pasangButir(akarB) {
      akarB.querySelectorAll('input[type=radio][name^="w_"]').forEach(r => r.addEventListener('change', () => {
        nilai[r.name.slice(2)] = Number(r.value); panelSkor();
        const art = r.closest('article'), ket = art && art.querySelector('[data-ket]');
        if (art && art.classList.contains('border-tangerine-accent')) { art.classList.remove('border-2', 'border-tangerine-accent'); art.classList.add('border', ...LINE.split(' ')); }
        if (ket) { ket.textContent = 'Skor 1–' + r.closest('[role=radiogroup]').querySelectorAll('input').length; ket.className = 'font-body text-body-md ' + MUTED; }
        const s = d.soal.find(x => x.idSoal === r.name.slice(2)), info = art && art.querySelector('[data-ai]');
        if (s && info) info.outerHTML = infoAi(s);
      }));
      akarB.querySelectorAll('[data-catatan]').forEach(t => t.addEventListener('input', () => { catatanButir[t.dataset.catatan] = t.value; }));
      akarB.querySelectorAll('[data-jawab]').forEach(t => t.addEventListener('input', () => { jawaban[t.dataset.jawab] = t.value; }));
    }
    /* gambar ulang satu butir saja (posisi gulir & isian lain tetap) */
    function gantiButir(idSoal) {
      const i = d.soal.findIndex(x => x.idSoal === idSoal), el = document.getElementById('butir' + (i + 1));
      if (i < 0 || !el) return;
      const t = document.createElement('div'); t.innerHTML = soalHtml(d.soal[i], i);
      const baru = t.firstElementChild; el.replaceWith(baru); pasangButir(baru);
    }
    async function nilaiAi(tombol, ids) {
      const target = ids.filter(id => (jawaban[id] || '').trim());
      if (!target.length) { U.toast(ids.length > 1 ? 'Tulis jawaban kandidat pada minimal satu butir terlebih dahulu.' : 'Tulis jawaban kandidat pada butir ini terlebih dahulu.', true); return; }
      await U.jalan(tombol, async () => {
        const kirimJ = {};
        d.soal.forEach(s => { if (jawaban[s.idSoal] !== undefined) kirimJ[s.idSoal] = jawaban[s.idSoal]; });
        const r = await api('wawancara.aiNilai', { noKandidat: no, versi: d.versi, jawaban: kirimJ, idSoal: target });
        d.versi = r.versi; d.jawabanButir = r.jawabanButir;
        if (r.gagal) { U.toast(r.gagal, true); return; }
        d.aiButir = Object.assign({}, d.aiButir || {}, r.ai);
        Object.keys(r.ai).forEach(id => { nilai[id] = r.ai[id].skor; gantiButir(id); });
        panelSkor();
        U.toast('AI memberi saran untuk ' + Object.keys(r.ai).length + ' butir. Skor sudah diisikan — tinjau, ubah bila perlu, lalu Simpan.');
      });
    }
    const kirim = async selesai => {
      const f = U.form(document.getElementById('fIdentitas'));
      const lamaReset = d.peserta.statusKeputusan !== 'Pending';
      d = await api('wawancara.simpan', { noKandidat: no, nilai, catatanButir, jawabanButir: jawaban, kesimpulan, pewawancara: f.pewawancara, tanggal: U.dariTanggalInput(f.tanggal), versi: d.versi, selesai });
      jawaban = null; mulai(); sorot = false; gambar();
      U.toast((selesai ? 'Penilaian offline selesai: ' + d.skor.rekomendasi : 'Draf tersimpan') + '.' + (d.reset || (lamaReset && d.peserta.statusKeputusan === 'Pending') ? ' Keputusan kembali Pending.' : ''));
    };
    Object.assign(k.aksi, {
      draf: t => U.jalan(t, () => kirim(false)),
      aiSatu: (t, id) => nilaiAi(t, [id]),
      aiSemua: t => nilaiAi(t, d.soal.map(s => s.idSoal)),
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
      }
    });
    gambar();
  };
})();
