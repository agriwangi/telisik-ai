/* Interview Kandidat v2.3 — dokumen A4 (garis tanda tangan dihilangkan, ruangnya tetap; nama pejabat dari Pengaturan) (cetak / simpan sebagai PDF lewat dialog cetak peramban) */
(function () {
  const { E, btn, field, select, alert, pct, CARD, NETRAL } = U;
  const ket = v => v === null ? '–' : v >= .8 ? 'Kuat' : v >= .6 ? 'Cukup' : 'Perlu pembinaan';

  const kop = (judul, kode) => { const s = Aplikasi.awal.set.kop; return '<header class="kop kop-simetris border-b-2 border-earth-brown pb-3"><img src="' + E(s.logo || 'assets/logo.png') + '" alt="Logo" class="kop-logo"><div class="kop-teks"><h2 class="font-headline text-title-lg text-earth-brown-deep">' + E((s.nama || '').toUpperCase()) + '</h2><p class="font-body text-body-md text-light-on-surface-variant">' + E([s.alamat, s.telepon].filter(Boolean).join(' · ')) + '</p></div><span class="kop-kode font-mono text-mono-sm text-light-on-surface-variant">' + kode + '</span></header><h3 class="font-headline text-title-lg text-earth-brown text-center">' + judul + '</h3>'; };
  const kertas = (isi, kelas) => '<article class="kertas ' + (kelas || '') + ' max-w-3xl w-full mx-auto bg-white text-light-on-surface border border-light-outline-variant rounded-sm p-4 sm:p-10 shadow-md flex flex-col gap-5 min-w-0">' + isi + '</article>';
  /* kolom tanda tangan: teks label, atau { label, nama }. Nama pejabat terisi -> "( Nama )", kosong -> "(....................)" */
  const ttd = labels => '<div class="hindari-pecah grid gap-4 pt-4 text-center" style="grid-template-columns:repeat(' + labels.length + ',minmax(0,1fr))">' + labels.map(l => { const o = typeof l === 'string' ? { label: l, nama: '' } : l; return '<div class="flex flex-col gap-14 justify-between"><span class="font-label text-label-md">' + o.label + '</span><div class="border-t border-transparent pt-1.5 font-label text-label-md nama-ttd">' + (o.nama ? '( ' + E(o.nama) + ' )' : '(....................)') + '</div></div>'; }).join('') + '</div>';
  /* v1.4: pejabat penanda tangan dari Pengaturan */
  const PEJABAT_BAWAAN = { hrdEstate: { jabatan: 'HRD Estate', nama: '' }, hrdManager: { jabatan: 'HRD Manager', nama: '' }, managerDivisi: [{ id: 'md-umum', divisi: 'Umum', jabatan: 'Manager Divisi', nama: '', bidang: [] }] };
  const pejabat = () => Aplikasi.awal.set.pejabat || PEJABAT_BAWAAN;
  const jabatanKecil = j => '<br><span class="font-body text-body-md">' + E(j) + '</span>';
  const kolomPejabat = (judul, o) => ({ label: (judul ? judul + jabatanKecil(o.jabatan) : E(o.jabatan)), nama: o.nama });
  /* Manager Divisi: pilihan pengguna, atau otomatis sesuai bidang kandidat, atau baris pertama */
  const mdOtomatis = idBidang => { const d = pejabat().managerDivisi; return d.find(m => m.bidang.indexOf(idBidang) >= 0) || d.find(m => !m.bidang.length) || d[0]; };
  /* divisi ditulis di baris kedua hanya bila belum tersebut di jabatan (mis. "Manager Divisi" + "Kebun"); nama selalu sejajar di dasar kolom */
  const mdLabel = m => E(m.jabatan) + (m.divisi && m.divisi.toLowerCase() !== 'umum' && m.jabatan.toLowerCase().indexOf(m.divisi.toLowerCase()) < 0 ? ' — ' + E(m.divisi) : '');
  const tabel = (kolom, baris) => '<table class="cetak w-full border-collapse text-left"><thead class="bg-light-surface-container-low"><tr>' + kolom.map(c => '<th class="p-1.5 border border-light-outline-variant font-label text-label-md">' + c + '</th>').join('') + '</tr></thead><tbody>' + baris.map(r => '<tr>' + r.map(x => '<td class="p-1.5 border border-light-outline-variant font-body text-body-md align-top">' + x + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  const teks = t => '<p class="font-body text-body-md">' + t + '</p>';
  /* Lembar jawaban 1 halaman: identitas (atas) | area pindai | tanda tangan (bawah). Hanya area di antara dua garis potong yang boleh dikirim ke AI. */
  const garisPotong = t => '<div class="garis-potong"><span>✂ ' + t + '</span></div>';
  const lembarJawaban = bidang => kertas(kop('LEMBAR JAWABAN', 'DOK-1B') +
    '<table class="cetak identitas-jawab w-full border-collapse text-left"><tbody>' + ['Nama', 'Posisi dilamar', 'Tanggal tes'].map(x => '<tr><th class="p-1.5 border border-light-outline-variant font-label text-label-md bg-light-surface-container-low">' + x + '</th><td class="p-1.5 border border-light-outline-variant">&nbsp;</td></tr>').join('') + '</tbody></table>' +
    garisPotong('Potong di sini sebelum dipindai: bagian di atas garis berisi identitas') +
    '<div class="area-pindai"><p class="font-body text-body-md">No. Kandidat: ______________ &nbsp; Bidang: ' + bidang + '</p><p class="font-label text-label-md">Di antara dua garis potong, jangan menulis nama, nomor telepon, email, atau tanda tangan.</p>' +
    Array.from({ length: 10 }, (_, i) => '<div class="baris-jawab hindari-pecah"><span class="font-label text-label-md">' + (i + 1) + '.</span><div><i></i><i></i></div></div>').join('') + '</div>' +
    garisPotong('Potong di sini sebelum dipindai: bagian di bawah garis berisi tanda tangan') +
    '<div class="ttd-jawab hindari-pecah"><p class="font-body text-body-md">Saya menyatakan mengerjakan tes ini sendiri dan menyetujui tata tertib.</p><p class="font-label text-label-md">Kandidat</p><div class="ruang-ttd"></div><p class="garis-ttd font-label text-label-md">(....................)</p></div>', 'lembar-jawab');
  const rek = (r, g) => g ? '<strong style="color:#DC2626">⛔ ' + E(r) + '</strong>' : E(r);
  const subjudul = t => '<h4 class="font-headline text-title-md text-earth-brown sub-dok">' + t + '</h4>';
  const pct2 = x => pct(x, 2);
  const kotakSkor = '<span class="kotak-skor"></span>';
  /* v2.1: rincian komponen nilai akhir untuk Berita Acara (komponen berbobot 0 tidak ditampilkan) */
  const rincianNilai = a => !a ? [] : [['Interview Online', a.online], ['Wawancara Tertulis (Massal)', a.tertulis], ['Interview Offline (tatap muka)', a.offline]]
    .map((x, i) => [x[0], x[1], [a.bobot.online, a.bobot.tertulis, a.bobot.offline][i]]).filter(x => x[1] && Number(x[2]) > 0)
    .map(x => [x[0] + ' (bobot ' + x[2] + '%)', (x[1].total === null ? '0,00% (belum)' : pct(x[1].total, 2)) + ' · ' + E(x[1].status) + (x[1].gugur ? ' · ' + rek('gugur K3', true) : '')]);
  /* DOK-7: laporan final siap diajukan ke manajemen */
  function laporanFinal(d, md) {
    const p = d.peserta, a = d.akhir, s = d.skor || {}, bobot = Aplikasi.awal.set.bobot, off = d.offline || {}, so = off.skor || { kompetensi: [] };
    const nilaiOn = d.penilaian ? d.penilaian.nilai : [], kp = d.keputusan, pj = pejabat();
    /* v1.4: setiap kandidat menempuh 2 tahap; rincian tampil bila tahap sudah mulai dinilai */
    const ikutOn = a.online.status !== 'Belum Dinilai', ikutOff = a.offline.status !== 'Belum Dinilai';
    /* v2.1: komponen Wawancara Tertulis Massal tampil bila berbobot atau sudah ada lembarnya */
    const tl = a.tertulis || { status: 'Belum Dinilai', total: null, gugur: false }, dt = d.tertulis || null, pakaiT = Number(a.bobot.tertulis) > 0 || !!dt;
    const rumusLive = PratinjauWawancara.nilaiAkumulatif(a.online.total, a.offline.total, a.bobot, tl.total);
    const identitas = '<table class="cetak identitas-final w-full border-collapse text-left"><tbody>' + [
      ['Nama kandidat', E(p.nama)], ['Nomor kandidat', E(p.noKandidat)], ['Posisi dilamar', E(p.posisi || '-')], ['Bidang', E(Aplikasi.namaBidang(p.idBidang))],
      ['Status tahap', '<strong>' + E(a.tahap.label) + '</strong> · ' + E(a.tahap.ket)], ['Tanggal tes online', ikutOn ? U.tglPendek(p.jadwal || p.dibuatPada) : 'Belum diikuti'],
      ['Tanggal interview offline', ikutOff ? (off.tanggal ? U.tglPendek(off.tanggal) : '-') : 'Belum diikuti'], ['Pewawancara', E((ikutOff && off.pewawancara) || p.pewawancara || '-')]
    ].map(r => '<tr><th class="p-1.5 border border-light-outline-variant font-label text-label-md bg-light-surface-container-low">' + r[0] + '</th><td class="p-1.5 border border-light-outline-variant font-body text-body-md">' + r[1] + '</td></tr>').join('') + '</tbody></table>';
    const nilaiTahap = t => t.total === null ? '0,00% (belum)' : pct2(t.total);
    const ringkas = tabel(['Komponen', 'Bobot', 'Nilai', 'Status'], [
      ['Interview Online (tes 10 soal)', a.bobot.online + '%', nilaiTahap(a.online) + (a.online.gugur ? ' · gugur K3' : ''), E(a.online.status)],
    ].concat(pakaiT ? [['Wawancara Tertulis (Massal)', (a.bobot.tertulis || 0) + '%', nilaiTahap(tl) + (tl.gugur ? ' · gugur K3' : ''), E(tl.status)]] : [], [
      ['Interview Offline (tatap muka, penyempurna)', a.bobot.offline + '%', nilaiTahap(a.offline) + (a.offline.gugur ? ' · gugur K3' : ''), E(a.offline.status)],
      ['<strong>Nilai Akhir Akumulatif</strong>', '<strong>100%</strong>', '<strong>' + pct2(a.nilai) + '</strong>', '<strong>' + E(a.tahap.label) + '</strong>']])) +
      (!a.beku || rumusLive === a.nilai ? teks('<strong>Perhitungan:</strong> <span class="rumus-akhir">' + E(PratinjauWawancara.rumus(a.online.total, a.offline.total, a.bobot, a.nilai, tl.total)) + '</span>' + (a.lengkap ? '' : ' — tahap yang belum diikuti dihitung 0, sehingga nilai belum sempurna.')) : '');
    const hasil = '<div class="hasil-akhir hindari-pecah"><div><span class="font-label text-label-md">Nilai Akhir</span><p class="font-headline text-headline-md">' + pct2(a.nilai) + '</p></div><div><span class="font-label text-label-md">Rekomendasi Sistem</span><p class="font-headline text-title-lg">' + rek(a.rekomendasi, a.gugur) + '</p></div><div><span class="font-label text-label-md">Peringkat di bidang</span><p class="font-headline text-title-lg">' + (d.peringkat ? '#' + d.peringkat : '-') + '</p></div></div>' +
      (a.beku ? teks('<em>Nilai akhir dibekukan saat keputusan Manajemen.</em>') : '');
    const rinciOn = !ikutOn ? '' : subjudul('B. Rincian Interview Online') +
      tabel(['Aspek', 'Bobot', 'Skor', 'Keterangan'], [['K3 &amp; Keselamatan', bobot.k3 + '%', pct2(s.k3), ket(s.k3)], ['Teknis Bidang', bobot.teknis + '%', pct2(s.teknis), ket(s.teknis)], ['Sikap &amp; Motivasi', bobot.sikap + '%', pct2(s.sikap), ket(s.sikap)], ['<strong>Total online</strong>', '100%', '<strong>' + pct2(s.total) + '</strong>', E(s.rekomendasi || '-')]]) +
      tabel(['No', 'Aspek', 'Pertanyaan', 'Nilai'], d.soal.map(q => [q.nomor, q.nomor <= 2 ? 'K3' : q.nomor >= 9 ? 'Sikap' : 'Teknis', E(q.pertanyaan), (nilaiOn[q.nomor - 1] || '-') + '/5']));
    const rinciOff = !ikutOff ? '' : subjudul((ikutOn ? 'C' : 'B') + '. Rincian Interview Offline (Tatap Muka)') +
      tabel(['Kompetensi', 'Porsi bobot', 'Skor'], so.kompetensi.map(k => { const tb = so.kompetensi.reduce((x, y) => x + y.bobot, 0); return [E(k.nama), String(Math.round(k.bobot / tb * 10000) / 100).replace('.', ',') + '%', pct2(k.skor)]; }).concat([['<strong>Total offline</strong>', '100%', '<strong>' + pct2(so.total) + '</strong>']])) +
      tabel(['No', 'Kompetensi', 'Pertanyaan', 'Bobot', 'Skor', 'Catatan observasi'], (off.soal || []).map((q, i) => [i + 1, E(q.kompetensi) + (q.kritis ? ' (kritis)' : ''), E(q.pertanyaan), q.bobot, (off.nilai[q.idSoal] || '-') + '/' + q.skalaMaks, E((off.catatanButir || {})[q.idSoal] || '-')]));
    const ikutT = !!(dt && dt.status === 'Selesai');
    const rinciTul = !ikutT ? '' : subjudul(['B', 'C', 'D'][(ikutOn ? 1 : 0) + (ikutOff ? 1 : 0)] + '. Rincian Wawancara Tertulis (Massal)') +
      teks('Tanggal tes ' + U.tglPendek(dt.tanggalTes) + ' · sesi ' + E(dt.idSesi) + ' · dinilai AI lalu diverifikasi ' + E(dt.diverifikasiOleh || '-') + (dt.diverifikasiPada ? ' (' + U.tglPendek(dt.diverifikasiPada) + ')' : '') + '.') +
      tabel(['No', 'Kompetensi', 'Pertanyaan', 'Bobot', 'Skor final', 'Catatan koreksi'], dt.soal.map(q => [q.no, E(q.kompetensi) + (q.kritis ? ' (kritis)' : ''), E(q.pertanyaan), q.bobot, q.skor === null ? '-' : q.skor + '/100', q.koreksi ? E('AI ' + q.skorAi + ' → ' + q.skor + ': ' + q.koreksi) : '-'])
        .concat([['', '<strong>Total tertulis</strong>', '', '', '<strong>' + pct2(dt.total) + '</strong>', dt.gugur ? rek('Belum Lolos K3', true) + ' ' + E(dt.alasan) : '-']])) +
      ((dt.ringkasan.kekuatan || []).length ? teks('<strong>Kekuatan:</strong> ' + dt.ringkasan.kekuatan.map(E).join('; ')) : '') + ((dt.ringkasan.konfirmasi || []).length ? teks('<strong>Perlu dikonfirmasi saat tatap muka:</strong> ' + dt.ringkasan.konfirmasi.map(E).join('; ')) : '');
    const huruf = ['B', 'C', 'D', 'E', 'F'], idx = 1 + (ikutOn ? 1 : 0) + (ikutOff ? 1 : 0) + (ikutT ? 1 : 0);
    const catatan = '<div class="hindari-pecah flex flex-col gap-3">' + subjudul(huruf[idx - 1] + '. Catatan &amp; Kesimpulan Pewawancara') + (ikutOn ? teks('<strong>Interview online:</strong> ' + E((d.penilaian && d.penilaian.catatan) || '-')) : '') + (ikutOff ? teks('<strong>Interview offline:</strong> ' + E(off.kesimpulan || '-')) : '') + '</div>';
    const keputusan = subjudul(huruf[idx] + '. Keputusan Manajemen') + tabel(['Status', 'Tanggal', 'Alasan'], [[E(kp.status), kp.pada ? U.tglPendek(kp.pada) : '-', E(kp.alasan || '-')]]);
    const setuju = [kolomPejabat('Dibuat oleh', pj.hrdEstate), kolomPejabat('Diperiksa oleh', pj.hrdManager), { label: 'Disetujui oleh<br><span class="font-body text-body-md">' + mdLabel(md) + '</span>', nama: md.nama }];
    return kertas(kop('LAPORAN FINAL HASIL SELEKSI KANDIDAT', 'DOK-7') + teks('Diajukan kepada Manajemen pada ' + U.tglPendek(new Date().toISOString()) + '.') + identitas +
      subjudul('A. Ringkasan Nilai &amp; Rekomendasi') + ringkas + hasil + rinciOn + rinciOff + rinciTul + catatan + keputusan +
      '<div class="hindari-pecah blok-setuju">' + subjudul('Persetujuan') + ttd(setuju) + '</div>', 'laporan-final');
  }
  /* DOK-8: lembar interview offline untuk tatap muka (berisi kunci: hanya pewawancara) */
  function lembarWawancara(soal, nama) {
    const tb = soal.reduce((x, y) => x + y.bobot, 0);
    return kertas(kop('LEMBAR INTERVIEW OFFLINE (TATAP MUKA)', 'DOK-8') + '<p class="text-center font-headline text-title-lg border-2 border-earth-brown py-1">RAHASIA — UNTUK PEWAWANCARA</p>' +
      '<table class="cetak identitas-jawab w-full border-collapse text-left"><tbody>' + ['Nama kandidat', 'Nomor kandidat', 'Posisi / bidang', 'Tanggal interview', 'Pewawancara'].map((x, i) => '<tr><th class="p-1.5 border border-light-outline-variant font-label text-label-md bg-light-surface-container-low">' + x + '</th><td class="p-1.5 border border-light-outline-variant">' + (i === 2 ? E(nama) : '&nbsp;') + '</td></tr>').join('') + '</tbody></table>' +
      teks('Lingkari/isi skor tiap butir sesuai kunci jawaban. Skor butir = skor ÷ skala maks; total = rata-rata berbobot. Soal kritis K3 dengan skor rendah menggugurkan kandidat. Masukkan hasil ke aplikasi (menu Interview Offline) agar terekap otomatis.') +
      (soal.length ? tabel(['No', 'Kompetensi · Bobot', 'Pertanyaan &amp; kunci jawaban / indikator', 'Skor', 'Catatan'], soal.map((q, i) => [i + 1, E(q.kompetensi) + (q.kritis ? ' <strong>(KRITIS)</strong>' : '') + '<br>' + String(Math.round(q.bobot / tb * 10000) / 100).replace('.', ',') + '%', '<strong>' + E(q.pertanyaan) + '</strong><br><span class="kunci-lembar">' + E(q.indikator) + '</span>', '1–' + q.skalaMaks + '<br>' + kotakSkor, '<span class="ruang-catatan"></span>'])) : teks('Belum ada soal interview offline untuk bidang ini.')) +
      teks('<strong>Kesimpulan pewawancara:</strong>') + '<div class="ruang-kesimpulan"></div>' + ttd(['Pewawancara']), 'lembar-wawancara');
  }

  Halaman.dokumen = async (k, argAwal) => {
    const kunciBoleh = Aplikasi.bisa(['pengaturan.bankSoal', 'nilai.online']), lembarWBoleh = Aplikasi.bisa(['nilai.offline', 'pengaturan.bankSoal']);
    /* rute: #/dokumen/<no> (laporan individu), #/dokumen/final:<no>, #/dokumen/lembarW:<idBidang> */
    const m = /^(final|lembarW):(.*)$/.exec(argAwal || ''), noAwal = m ? (m[1] === 'final' ? m[2] : '') : argAwal;
    const [kandidat, dash] = [await api('kandidat.daftar'), (await api('dashboard.ringkasan')).baris];
    if (!k.hidup()) return;
    const JENIS = [['soal', '1. Lembar Soal']].concat(kunciBoleh ? [['panduan', '2. Panduan Penilai']] : [], [['individu', '3. Laporan Individu'], ['ringkas', '4. Peringkat per Bidang'], ['rekap', '5. Rekap Lengkap'], ['berita', '6. Berita Acara'], ['final', '7. Laporan Final']], lembarWBoleh ? [['lembarW', '8. Lembar Interview Offline']] : []);
    let mdPilih = '';   /* id Manager Divisi yang dipilih untuk Laporan Final; kosong = otomatis sesuai bidang kandidat */
    let jenis = m ? m[1] : noAwal ? 'individu' : 'soal', idBidang = m && m[1] === 'lembarW' && m[2] ? m[2] : (Aplikasi.awal.bidang[0] || {}).id, no = noAwal || '', pakaiKop = true;
    if (jenis === 'lembarW' && !lembarWBoleh) jenis = 'soal';
    k.kepala('Dokumen Cetak A4', 'Pilih dokumen, lalu cetak atau simpan sebagai PDF.');
    document.getElementById('samping').innerHTML = '<label class="inline-flex items-center gap-2 min-h-[44px] font-label text-label-lg"><input id="pakaiKop" type="checkbox" checked class="w-5 h-5 rounded text-forest-green">Kop surat</label>' + btn('Cetak / Simpan PDF', { jenis: 'accent', ic: 'print', act: 'cetak' }) + btn('Ekspor Excel', { ic: 'download', act: 'excel' });
    k.tampil('<div id="pilihan" class="no-print flex flex-col gap-3"></div><div id="dokumen" class="flex flex-col gap-5 min-w-0"></div>');
    document.getElementById('pakaiKop').addEventListener('change', e => { pakaiKop = e.target.checked; aturKop(); });
    const aturKop = () => document.querySelectorAll('.kop').forEach(x => { x.style.display = pakaiKop ? '' : 'none'; });

    async function gambar() {
      const perKandidat = ['individu', 'rekap', 'berita', 'final'].includes(jenis), perBidang = ['soal', 'panduan', 'lembarW'].includes(jenis);
      document.getElementById('pilihan').innerHTML = '<div class="flex flex-wrap gap-1.5 ' + CARD + ' p-1.5">' + JENIS.map(j => '<button type="button" data-act="jenis" data-arg="' + j[0] + '" class="tabbtn min-h-[44px] px-3 py-2 rounded font-label text-label-md ' + (j[0] === jenis ? 'aktif' : '') + '">' + j[1] + '</button>').join('') + '</div>' +
        (perKandidat ? '<div class="' + CARD + ' p-4 grid grid-cols-1 ' + (jenis === 'final' ? 'sm:grid-cols-2 ' : '') + 'gap-3">' + field('Kandidat', select('no', [['', 'Pilih kandidat']].concat(kandidat.filter(p => p.idBidang).map(p => [p.noKandidat, p.noKandidat + ' · ' + p.nama])), no, 'id="pNo"')) +
          (jenis === 'final' ? field('Disetujui oleh (Manager Divisi)', select('md', [['', 'Otomatis sesuai bidang kandidat' + (no ? ' (' + mdOtomatis((kandidat.find(x => x.noKandidat === no) || {}).idBidang).divisi + ')' : '')]].concat(pejabat().managerDivisi.map(x => [x.id, x.divisi + ' — ' + x.jabatan + (x.nama ? ' · ' + x.nama : '')])), mdPilih, 'id="pMd"'), 'Daftar pejabat diatur Admin di Pengaturan → Penanda Tangan.') : '') + '</div>' : '') +
        (perBidang ? '<div class="' + CARD + ' p-4">' + field('Bidang', select('bidang', Aplikasi.awal.bidang.map(b => [b.id, b.nama]), idBidang, 'id="pBidang"')) + '</div>' : '');
      const pn = document.getElementById('pNo'), pb = document.getElementById('pBidang');
      if (pn) pn.addEventListener('change', () => { no = pn.value; mdPilih = ''; gambar(); });
      const pm = document.getElementById('pMd');
      if (pm) pm.addEventListener('change', () => { mdPilih = pm.value; gambar(); });
      if (pb) pb.addEventListener('change', () => { idBidang = pb.value; gambar(); });
      const el = document.getElementById('dokumen');
      if (perKandidat && !no) { el.innerHTML = alert('Pilih kandidat.', NETRAL, 'info'); return; }
      el.innerHTML = U.memuat('Menyusun dokumen…');
      try { el.innerHTML = await isi(); aturKop(); }
      catch (e) { el.innerHTML = alert(E(e.message)); }
    }
    async function isi() {
      const nama = Aplikasi.namaBidang(idBidang), hariIni = U.tglPendek(new Date().toISOString());
      if (jenis === 'soal') {
        const q = (await api('laporan.lembar', { idBidang })).soal;
        return kertas(kop('LEMBAR SOAL KANDIDAT', 'DOK-1') + teks('No. Kandidat: ______________ &nbsp; Bidang: ' + E(nama)) + '<ol class="list-decimal pl-5 flex flex-col gap-2 font-body text-body-md">' + q.map(s => '<li>' + E(s.pertanyaan) + '</li>').join('') + '</ol>') +
          lembarJawaban(E(nama));
      }
      if (jenis === 'panduan') {
        const q = (await api('laporan.panduanPenilai', { idBidang })).soal;
        return kertas(kop('PANDUAN PENILAI', 'DOK-2') + '<p class="text-center font-headline text-title-lg border-2 border-earth-brown py-1">RAHASIA</p>' + teks('Bidang: ' + E(nama)) + tabel(['No', 'Pertanyaan', 'Kunci ideal', 'Tanda lemah'], q.map(s => [s.nomor, E(s.pertanyaan), E(s.kunci), E(s.lemah)])));
      }
      if (jenis === 'lembarW') return lembarWawancara((await api('laporan.lembarWawancara', { idBidang })).soal, nama);
      if (jenis === 'final') {
        const d = await api('laporan.final', { noKandidat: no });
        return laporanFinal(d, pejabat().managerDivisi.find(x => x.id === mdPilih) || mdOtomatis(d.peserta.idBidang));
      }
      if (jenis === 'ringkas') {
        const urut = [];
        Aplikasi.awal.bidang.forEach(b => dash.filter(r => r.idBidang === b.id && (r.total !== null || r.gugur)).sort((a, c) => (a.peringkat || 1e9) - (c.peringkat || 1e9)).forEach(r => urut.push([E(b.pendek), r.peringkat || '-', E(r.no), pct(r.total, 2), rek(r.rekomendasi, r.gugur), E(r.statusKeputusan)])));
        const sebar = ['Sangat Direkomendasikan', 'Direkomendasikan', 'Dipertimbangkan', 'Belum Direkomendasikan', 'Belum Lolos K3'].map(x => [x, dash.filter(r => r.rekomendasi === x).length]);
        return kertas(kop('RINGKASAN &amp; PERINGKAT PER BIDANG', 'DOK-4') + teks('Per ' + hariIni) + (urut.length ? tabel(['Bidang', 'Peringkat', 'Nomor', 'Nilai Akhir', 'Rekomendasi', 'Keputusan'], urut) : teks('Belum ada kandidat yang dinilai.')) + '<p class="font-label text-label-md">Sebaran rekomendasi</p>' + tabel(['Rekomendasi', 'Jumlah'], sebar));
      }
      const d = await api('laporan.data', { noKandidat: no }), p = d.peserta, s = d.skor || { k3: null, teknis: null, sikap: null, total: null, gugur: false, rekomendasi: 'Belum Lengkap' };
      const bidang = Aplikasi.namaBidang(p.idBidang), nilai = d.penilaian ? d.penilaian.nilai : [], catatan = d.penilaian ? d.penilaian.catatan : '';
      const tandaKandidat = '<div class="hindari-pecah"><p class="font-label text-label-md">Tanda tangan kandidat</p>' + (d.ttd ? '<img src="' + d.ttd + '" alt="Tanda tangan kandidat" class="h-20 w-auto max-w-[240px] object-contain">' : '<div class="h-16 w-60 border-b border-transparent"></div>') + '</div>';
      const identitas = teks('Nama: ' + E(p.nama) + ' · No. ' + E(p.noKandidat) + ' · ' + E(bidang) + (p.posisi ? ' · ' + E(p.posisi) : '') + ' · Tanggal tes: ' + U.tglPendek(p.jadwal || p.dibuatPada) + (p.pewawancara ? ' · Pewawancara: ' + E(p.pewawancara) : ''));
      const aspek = [['K3 &amp; Keselamatan', Aplikasi.awal.set.bobot.k3 + '%', pct(s.k3), ket(s.k3)], ['Teknis Bidang', Aplikasi.awal.set.bobot.teknis + '%', pct(s.teknis), ket(s.teknis)], ['Sikap &amp; Motivasi', Aplikasi.awal.set.bobot.sikap + '%', pct(s.sikap), ket(s.sikap)], ['<strong>Total / Peringkat di bidang</strong>', '100%', '<strong>' + pct(s.total) + '</strong>', '<strong>' + (d.peringkat ? '#' + d.peringkat : '-') + '</strong>']];
      if (jenis === 'individu') return kertas(kop('LAPORAN EVALUASI INDIVIDU', 'DOK-3') + identitas + tabel(['Aspek', 'Bobot', 'Skor', 'Keterangan'], aspek) + teks('<strong>Rekomendasi:</strong> ' + rek(s.rekomendasi, s.gugur)) + teks('<strong>Catatan:</strong> ' + E(catatan || '-')) + tandaKandidat + ttd(['Pewawancara', kolomPejabat('', pejabat().hrdEstate), 'Manajer Pabrik']));
      if (jenis === 'rekap') {
        const i = d.integritas;
        return kertas(kop('REKAP LENGKAP PER KANDIDAT', 'DOK-5') + identitas + teks('Total ' + pct(s.total) + ' · ' + rek(s.rekomendasi, s.gugur)) + tabel(['No', 'Pertanyaan', 'Jawaban', 'Nilai'], d.soal.map(q => { const j = d.jawaban[q.nomor] || {}; return [q.nomor, E(q.pertanyaan), E(j.teks || j.transkrip || (j.audio ? '(jawaban lisan, belum ditranskripsi)' : '-')), nilai[q.nomor - 1] || '-']; })) +
          teks('<strong>Integritas:</strong> ' + (p.metode === 'Kertas' ? 'tes kertas.' : i.pindah + ' kali pindah aplikasi (total ' + i.detikPindah + ' detik), ' + i.layarPenuh + ' kali keluar layar penuh, ' + i.perangkat + ' kali pindah perangkat, ' + i.snapshot + ' snapshot' + (i.tanpaLayarPenuh ? '; layar penuh tidak didukung perangkat' : '') + '.')) + tandaKandidat);
      }
      const kp = d.keputusan;
      return kertas(kop('BERITA ACARA &amp; SURAT REKOMENDASI', 'DOK-6') + teks('Pada ' + hariIni + ' telah dilakukan evaluasi kandidat ' + E(p.noKandidat) + ' atas nama ' + E(p.nama) + ' untuk bidang ' + E(bidang) + '.') + tabel(['Uraian', 'Hasil'], [['Status tahap', d.akhir ? E(d.akhir.tahap.label) + ' · ' + E(d.akhir.tahap.ket) : '-']].concat(rincianNilai(d.akhir), [['Nilai akhir (akumulatif ' + (d.akhir && Number(d.akhir.bobot.tertulis) > 0 ? '3' : '2') + ' tahap)', pct(d.akhir ? d.akhir.nilai : s.total, 2)], ['Rekomendasi sistem', d.akhir ? rek(d.akhir.rekomendasi, d.akhir.gugur) : rek(s.rekomendasi, s.gugur)], ['Peringkat di bidang', d.peringkat ? '#' + d.peringkat : '-'], ['Keputusan Manajemen', E(kp.status) + (kp.pada ? ' (' + U.tglPendek(kp.pada) + ')' : '')], ['Alasan', E(kp.alasan || '-')]])) + teks('<strong>Catatan penilai:</strong> ' + E(catatan || '-')) + ttd([kolomPejabat('', pejabat().hrdEstate), kolomPejabat('', pejabat().hrdManager), (m => ({ label: mdLabel(m), nama: m.nama }))(mdOtomatis(p.idBidang))]));
    }
    Object.assign(k.aksi, {
      jenis: (t, a) => { jenis = a; gambar(); },
      cetak: () => window.print(),
      excel: () => eksporExcel(dash)
    });
    k.isi.addEventListener('click', () => {});
    await gambar();
  };
})();
