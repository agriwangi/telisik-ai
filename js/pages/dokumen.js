/* Interview Kandidat v1.2 — enam dokumen A4 (garis tanda tangan dihilangkan, ruangnya tetap) (cetak / simpan sebagai PDF lewat dialog cetak peramban) */
(function () {
  const { E, btn, field, select, alert, pct, CARD, NETRAL } = U;
  const ket = v => v === null ? '–' : v >= .8 ? 'Kuat' : v >= .6 ? 'Cukup' : 'Perlu pembinaan';

  const kop = (judul, kode) => { const s = Aplikasi.awal.set.kop; return '<header class="kop kop-simetris border-b-2 border-earth-brown pb-3"><img src="' + E(s.logo || 'assets/logo.png') + '" alt="Logo" class="kop-logo"><div class="kop-teks"><h2 class="font-headline text-title-lg text-earth-brown-deep">' + E((s.nama || '').toUpperCase()) + '</h2><p class="font-body text-body-md text-light-on-surface-variant">' + E([s.alamat, s.telepon].filter(Boolean).join(' · ')) + '</p></div><span class="kop-kode font-mono text-mono-sm text-light-on-surface-variant">' + kode + '</span></header><h3 class="font-headline text-title-lg text-earth-brown text-center">' + judul + '</h3>'; };
  const kertas = (isi, kelas) => '<article class="kertas ' + (kelas || '') + ' max-w-3xl w-full mx-auto bg-white text-light-on-surface border border-light-outline-variant rounded-sm p-4 sm:p-10 shadow-md flex flex-col gap-5 min-w-0">' + isi + '</article>';
  const ttd = labels => '<div class="hindari-pecah grid gap-4 pt-4 text-center" style="grid-template-columns:repeat(' + labels.length + ',minmax(0,1fr))">' + labels.map(l => '<div class="flex flex-col gap-14"><span class="font-label text-label-md">' + l + '</span><div class="border-t border-transparent pt-1.5 font-label text-label-md">(....................)</div></div>').join('') + '</div>';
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

  Halaman.dokumen = async (k, noAwal) => {
    const peran = Aplikasi.awal.user.role, kunciBoleh = peran !== 'Manajemen';
    const [kandidat, dash] = [await api('kandidat.daftar'), (await api('dashboard.ringkasan')).baris];
    if (!k.hidup()) return;
    const JENIS = [['soal', '1. Lembar Soal']].concat(kunciBoleh ? [['panduan', '2. Panduan Penilai']] : [], [['individu', '3. Laporan Individu'], ['ringkas', '4. Peringkat per Bidang'], ['rekap', '5. Rekap Lengkap'], ['berita', '6. Berita Acara']]);
    let jenis = noAwal ? 'individu' : 'soal', idBidang = (Aplikasi.awal.bidang[0] || {}).id, no = noAwal || '', pakaiKop = true;
    k.kepala('Dokumen Cetak A4', 'Pilih dokumen, lalu cetak atau simpan sebagai PDF.');
    document.getElementById('samping').innerHTML = '<label class="inline-flex items-center gap-2 min-h-[44px] font-label text-label-lg"><input id="pakaiKop" type="checkbox" checked class="w-5 h-5 rounded text-forest-green">Kop surat</label>' + btn('Cetak / Simpan PDF', { jenis: 'accent', ic: 'print', act: 'cetak' }) + btn('Ekspor Excel', { ic: 'download', act: 'excel' });
    k.tampil('<div id="pilihan" class="no-print flex flex-col gap-3"></div><div id="dokumen" class="flex flex-col gap-5 min-w-0"></div>');
    document.getElementById('pakaiKop').addEventListener('change', e => { pakaiKop = e.target.checked; aturKop(); });
    const aturKop = () => document.querySelectorAll('.kop').forEach(x => { x.style.display = pakaiKop ? '' : 'none'; });

    async function gambar() {
      const perKandidat = ['individu', 'rekap', 'berita'].includes(jenis), perBidang = ['soal', 'panduan'].includes(jenis);
      document.getElementById('pilihan').innerHTML = '<div class="flex flex-wrap gap-1.5 ' + CARD + ' p-1.5">' + JENIS.map(j => '<button type="button" data-act="jenis" data-arg="' + j[0] + '" class="tabbtn min-h-[44px] px-3 py-2 rounded font-label text-label-md ' + (j[0] === jenis ? 'aktif' : '') + '">' + j[1] + '</button>').join('') + '</div>' +
        (perKandidat ? '<div class="' + CARD + ' p-4">' + field('Kandidat', select('no', [['', 'Pilih kandidat']].concat(kandidat.filter(p => p.idBidang).map(p => [p.noKandidat, p.noKandidat + ' · ' + p.nama])), no, 'id="pNo"')) + '</div>' : '') +
        (perBidang ? '<div class="' + CARD + ' p-4">' + field('Bidang', select('bidang', Aplikasi.awal.bidang.map(b => [b.id, b.nama]), idBidang, 'id="pBidang"')) + '</div>' : '');
      const pn = document.getElementById('pNo'), pb = document.getElementById('pBidang');
      if (pn) pn.addEventListener('change', () => { no = pn.value; gambar(); });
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
      if (jenis === 'ringkas') {
        const urut = [];
        Aplikasi.awal.bidang.forEach(b => dash.filter(r => r.idBidang === b.id && (r.total !== null || r.gugur)).sort((a, c) => (a.peringkat || 1e9) - (c.peringkat || 1e9)).forEach(r => urut.push([E(b.pendek), r.peringkat || '-', E(r.no), pct(r.total), rek(r.rekomendasi, r.gugur), E(r.statusKeputusan)])));
        const sebar = ['Sangat Direkomendasikan', 'Direkomendasikan', 'Dipertimbangkan', 'Belum Direkomendasikan', 'Belum Lolos K3'].map(x => [x, dash.filter(r => r.rekomendasi === x).length]);
        return kertas(kop('RINGKASAN &amp; PERINGKAT PER BIDANG', 'DOK-4') + teks('Per ' + hariIni) + (urut.length ? tabel(['Bidang', 'Peringkat', 'Nomor', 'Total', 'Rekomendasi', 'Keputusan'], urut) : teks('Belum ada kandidat yang dinilai.')) + '<p class="font-label text-label-md">Sebaran rekomendasi</p>' + tabel(['Rekomendasi', 'Jumlah'], sebar));
      }
      const d = await api('laporan.data', { noKandidat: no }), p = d.peserta, s = d.skor || { k3: null, teknis: null, sikap: null, total: null, gugur: false, rekomendasi: 'Belum Lengkap' };
      const bidang = Aplikasi.namaBidang(p.idBidang), nilai = d.penilaian ? d.penilaian.nilai : [], catatan = d.penilaian ? d.penilaian.catatan : '';
      const tandaKandidat = '<div class="hindari-pecah"><p class="font-label text-label-md">Tanda tangan kandidat</p>' + (d.ttd ? '<img src="' + d.ttd + '" alt="Tanda tangan kandidat" class="h-20 w-auto max-w-[240px] object-contain">' : '<div class="h-16 w-60 border-b border-transparent"></div>') + '</div>';
      const identitas = teks('Nama: ' + E(p.nama) + ' · No. ' + E(p.noKandidat) + ' · ' + E(bidang) + (p.posisi ? ' · ' + E(p.posisi) : '') + ' · Tanggal tes: ' + U.tglPendek(p.jadwal || p.dibuatPada) + (p.pewawancara ? ' · Pewawancara: ' + E(p.pewawancara) : ''));
      const aspek = [['K3 &amp; Keselamatan', Aplikasi.awal.set.bobot.k3 + '%', pct(s.k3), ket(s.k3)], ['Teknis Bidang', Aplikasi.awal.set.bobot.teknis + '%', pct(s.teknis), ket(s.teknis)], ['Sikap &amp; Motivasi', Aplikasi.awal.set.bobot.sikap + '%', pct(s.sikap), ket(s.sikap)], ['<strong>Total / Peringkat di bidang</strong>', '100%', '<strong>' + pct(s.total) + '</strong>', '<strong>' + (d.peringkat ? '#' + d.peringkat : '-') + '</strong>']];
      if (jenis === 'individu') return kertas(kop('LAPORAN EVALUASI INDIVIDU', 'DOK-3') + identitas + tabel(['Aspek', 'Bobot', 'Skor', 'Keterangan'], aspek) + teks('<strong>Rekomendasi:</strong> ' + rek(s.rekomendasi, s.gugur)) + teks('<strong>Catatan:</strong> ' + E(catatan || '-')) + tandaKandidat + ttd(['Pewawancara', 'HRD', 'Manajer Pabrik']));
      if (jenis === 'rekap') {
        const i = d.integritas;
        return kertas(kop('REKAP LENGKAP PER KANDIDAT', 'DOK-5') + identitas + teks('Total ' + pct(s.total) + ' · ' + rek(s.rekomendasi, s.gugur)) + tabel(['No', 'Pertanyaan', 'Jawaban', 'Nilai'], d.soal.map(q => { const j = d.jawaban[q.nomor] || {}; return [q.nomor, E(q.pertanyaan), E(j.teks || j.transkrip || (j.audio ? '(jawaban lisan, belum ditranskripsi)' : '-')), nilai[q.nomor - 1] || '-']; })) +
          teks('<strong>Integritas:</strong> ' + (p.metode === 'Kertas' ? 'tes kertas.' : i.pindah + ' kali pindah aplikasi (total ' + i.detikPindah + ' detik), ' + i.layarPenuh + ' kali keluar layar penuh, ' + i.perangkat + ' kali pindah perangkat, ' + i.snapshot + ' snapshot' + (i.tanpaLayarPenuh ? '; layar penuh tidak didukung perangkat' : '') + '.')) + tandaKandidat);
      }
      const kp = d.keputusan;
      return kertas(kop('BERITA ACARA &amp; SURAT REKOMENDASI', 'DOK-6') + teks('Pada ' + hariIni + ' telah dilakukan evaluasi kandidat ' + E(p.noKandidat) + ' atas nama ' + E(p.nama) + ' untuk bidang ' + E(bidang) + '.') + tabel(['Uraian', 'Hasil'], [['Total nilai', pct(s.total)], ['Rekomendasi sistem', rek(s.rekomendasi, s.gugur)], ['Peringkat di bidang', d.peringkat ? '#' + d.peringkat : '-'], ['Keputusan Manajemen', E(kp.status) + (kp.pada ? ' (' + U.tglPendek(kp.pada) + ')' : '')], ['Alasan', E(kp.alasan || '-')]]) + teks('<strong>Catatan penilai:</strong> ' + E(catatan || '-')) + ttd(['HRD', 'Manajemen']));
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
