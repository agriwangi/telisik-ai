/* Interview Kandidat v2.2 — penilaian & rubrik, log integritas. Angka di layar hanya pratinjau; skor resmi dari server. */
(function () {
  const { E, btn, badge, badgeRek, card, field, select, area, table, alert, icon, pct, CARD, SURF, LOW, LINE, MUTED, HEAD, OK, WARN, NETRAL } = U;
  const aspek = n => n <= 2 ? 'K3' : n >= 9 ? 'Sikap' : 'Teknis';
  const pemilih = (daftar, no, rute) => '<div class="' + CARD + ' p-4">' + field('Kandidat', select('no', [['', 'Pilih kandidat']].concat(daftar.map(p => [p.noKandidat, p.noKandidat + ' · ' + Aplikasi.pendek(p.idBidang) + ' · ' + p.statusProses])), no, 'id="pilihK" data-rute="' + rute + '"')) + '</div>';
  const pasangPemilih = () => { const s = document.getElementById('pilihK'); if (s) s.addEventListener('change', () => { location.hash = '#/' + s.dataset.rute + (s.value ? '/' + s.value : ''); }); };

  /* salinan aturan PRD 6 untuk pratinjau saat memilih nilai */
  function pratinjau(n, set) {
    const r4 = x => Math.round(x * 10000) / 10000;
    const rata = (a, b) => { const s = n.slice(a, b); return s.some(x => !x) ? null : r4(s.reduce((p, q) => p + q, 0) / (s.length * 5)); };
    const k3 = rata(0, 2), teknis = rata(2, 8), sikap = rata(8, 10), lengkap = n.every(Boolean);
    const total = lengkap ? r4((set.bobot.k3 * k3 + set.bobot.teknis * teknis + set.bobot.sikap * sikap) / 100) : null;
    const gugur = (!!n[0] && n[0] <= set.batas.q1) || (lengkap && k3 < r4(set.batas.k3 / 100));
    const rekomendasi = gugur ? 'Belum Lolos K3' : !lengkap ? 'Belum Lengkap' : total >= r4(set.batas.sangat / 100) ? 'Sangat Direkomendasikan' : total >= r4(set.batas.rekom / 100) ? 'Direkomendasikan' : total >= r4(set.batas.timbang / 100) ? 'Dipertimbangkan' : 'Belum Direkomendasikan';
    return { k3, teknis, sikap, total, gugur, rekomendasi };
  }
  window.pratinjauSkor = pratinjau;

  Halaman.penilaian = async (k, no) => {
    const daftar = (await api('kandidat.daftar')).filter(p => p.idBidang);
    if (!k.hidup()) return;
    k.kepala('Penilaian & Rubrik AI', 'AI hanya mengusulkan. Penilai memeriksa tiap soal sebelum menyimpan.');
    if (!no) { k.tampil(pemilih(daftar, '', 'penilaian') + U.keadaan('Pilih kandidat', 'fact_check', 'Pilih nomor kandidat di atas.', '', true)); return pasangPemilih(); }
    let d = await api('kandidat.detail', { noKandidat: no });
    if (!k.hidup()) return;
    const ubah = Aplikasi.bisa('nilai.online');
    let nilai, catatan;
    const mulaiDari = () => {
      const p = d.penilaian;
      nilai = Array.from({ length: 10 }, (_, i) => (p && p.nilai[i]) || null);
      catatan = p ? p.catatan : '';
    };
    mulaiDari();
    const online = () => d.peserta.metode !== 'Kertas';
    const siapDinilai = () => !online() || d.peserta.terkirim;

    function ringkasan() {
      const s = pratinjau(nilai, Aplikasi.awal.set);
      const warna = s.gugur ? 'bg-knockout-red text-on-knockout-red' : s.total === null ? NETRAL : s.total >= .7 ? OK : WARN;
      document.getElementById('skor').innerHTML = '<div class="flex flex-col gap-2">' + [['Aspek K3', s.k3, 'k3'], ['Aspek Teknis', s.teknis, 'teknis'], ['Aspek Sikap', s.sikap, 'sikap']].map(a => '<div class="flex items-center justify-between gap-2 p-3 rounded ' + LOW + '"><span class="font-label text-label-md">' + a[0] + ' (' + Aplikasi.awal.set.bobot[a[2]] + '%)</span><span class="font-mono text-mono-md tabular-nums">' + pct(a[1]) + '</span></div>').join('') + '</div>' +
        '<div id="kotakTotal" class="p-4 rounded-md flex flex-col gap-1 ' + warna + '" aria-live="polite"><span class="font-label text-label-md">' + 'Skor Tahap Online' + '</span><span id="total" class="font-headline text-headline-lg tabular-nums">' + pct(s.total) + '</span><span id="rek" class="font-label text-label-lg">' + s.rekomendasi + '</span></div>';
    }
    /* v2.2: rekaman jawaban lisan per soal (diputar ulang penilai/HRD/Manager) + penanda koreksi kandidat atas hasil transkripsi */
    const rekN = n => (d.rekaman || []).filter(r => r.nomor === n).slice().reverse();
    function rekamanOnline(n, teks) {
      const daf = rekN(n);
      if (!daf.length) return '';
      const akhir = daf.find(r => r.status === 'Selesai' && r.jawaban), dikoreksi = akhir && teks && teks.indexOf(akhir.jawaban.trim()) < 0;
      return '<details class="rounded border ' + LINE + ' p-2 min-w-0"><summary class="cursor-pointer min-h-[44px] flex flex-wrap items-center gap-1.5 font-label text-label-md">' + icon('graphic_eq', 'text-title-md') + 'Jawaban lisan (' + daf.length + ' rekaman)' +
        (akhir ? badge(dikoreksi ? 'Transkripsi dikoreksi kandidat' : 'Dari transkripsi lisan', dikoreksi ? WARN : OK, dikoreksi ? 'edit' : 'record_voice_over') : '') + '</summary><div class="flex flex-col gap-2 mt-2">' +
        daf.map(r => '<div class="flex flex-col gap-1.5 p-2 rounded ' + LOW + ' min-w-0"><div class="flex flex-wrap items-center gap-1.5">' + badge(r.status, r.status === 'Selesai' ? OK : WARN) + badge(PerekamLisan.waktu(r.durasiDetik), NETRAL, 'schedule') + '<span class="font-body text-body-md ' + MUTED + '">' + U.tgl(r.dibuatPada) + '</span></div>' +
          (r.jawaban ? '<p class="font-body text-body-md ' + MUTED + '">Transkrip AI: ' + E(r.jawaban) + '</p>' : r.galat ? '<p class="font-body text-body-md">' + E(r.galat) + '</p>' : '') +
          '<span id="rk_' + E(r.idRekaman) + '" class="flex flex-wrap gap-2">' + btn('Putar Rekaman', { ic: 'play_circle', act: 'putarR', arg: r.idRekaman }) + (ubah && r.status !== 'Selesai' ? btn('Transkripsi Ulang', { ic: 'refresh', act: 'ulangR', arg: r.idRekaman }) : '') + '</span></div>').join('') + '</div></details>';
    }
    function soalHtml(s) {
      const n = s.nomor, j = d.jawaban[n] || {}, u = d.penilaian && d.penilaian.usulan[n - 1];
      const teks = j.teks || j.transkrip || '';
      const radios = [1, 2, 3, 4, 5].map(v => '<label class="cursor-pointer"><input type="radio" name="q' + n + '" value="' + v + '"' + (nilai[n - 1] === v ? ' checked' : '') + (ubah ? '' : ' disabled') + ' class="sr-only peer"><span class="w-11 h-11 rounded border ' + LINE + ' ' + (n === 1 && v <= Aplikasi.awal.set.batas.q1 ? 'peer-checked:bg-knockout-red peer-checked:text-on-knockout-red' : 'peer-checked:bg-forest-green peer-checked:text-light-on-primary') + ' peer-focus-visible:ring-4 peer-focus-visible:ring-tangerine-accent flex items-center justify-center font-mono text-mono-md">' + v + '</span></label>').join('');
      return '<article class="' + SURF + ' ' + (n === 1 ? 'border-2 border-warning-amber' : 'border ' + LINE) + ' rounded-md p-4 flex flex-col gap-3 min-w-0">' + (n === 1 ? alert('Soal K3 Kritis: nilai 1–' + Aplikasi.awal.set.batas.q1 + ' menggugurkan kandidat.') : '') +
        '<div class="flex flex-wrap items-start justify-between gap-2"><h2 class="font-headline text-title-md flex-1 min-w-[200px]">' + n + '. ' + E(s.pertanyaan) + '</h2>' + badge(aspek(n), NETRAL) + '</div>' +
        '<div class="grid grid-cols-1 ' + (s.kunci ? 'md:grid-cols-2' : '') + ' gap-3"><div class="p-3 rounded ' + LOW + ' min-w-0 flex flex-col gap-2"><p class="font-label text-label-md ' + MUTED + '">Jawaban kandidat' + (j.sumber === 'pindai' ? ' (pindaian)' : j.teks ? '' : j.transkrip ? ' (transkripsi)' : '') + '</p>' +
        (j.perluVerifikasi ? badge('PERLU VERIFIKASI', WARN, 'visibility') : '') +
        (teks ? '<p class="font-body text-body-md whitespace-pre-wrap">' + E(teks) + '</p>' : '<p class="font-body text-body-md ' + MUTED + '">' + (j.audio ? 'Jawaban lisan, belum ditranskripsi.' : 'Tidak ada jawaban.') + '</p>') +
        (j.teks && j.transkrip ? '<p class="font-body text-body-md ' + MUTED + '">Transkripsi: ' + E(j.transkrip) + '</p>' : '') +
        rekamanOnline(n, j.teks || '') +
        '<div class="flex flex-wrap gap-2">' + (j.audio && ubah ? '<span id="audio' + n + '">' + btn('Putar rekaman', { ic: 'play_circle', act: 'putar', arg: n }) + '</span>' : '') + (ubah && siapDinilai() ? btn(teks ? 'Ubah teks' : 'Ketik jawaban', { ic: 'keyboard', act: 'ketik', arg: n }) : '') + '</div></div>' +
        (s.kunci ? '<div class="p-3 rounded bg-light-primary-container/40 dark:bg-dark-primary-container/30 min-w-0"><p class="font-label text-label-md text-forest-green dark:text-dark-primary mb-1">Kunci ideal</p><p class="font-body text-body-md">' + E(s.kunci) + '</p><p class="font-body text-body-md mt-2 ' + MUTED + '"><strong>Tanda lemah:</strong> ' + E(s.lemah) + '</p></div>' : '') + '</div>' +
        '<div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t ' + LINE + '"><div class="flex flex-wrap items-center gap-2 min-w-0"><span class="font-body text-body-md ' + MUTED + '">' + (u && u.nilai ? 'Usulan AI: <strong>' + u.nilai + '/5</strong> — ' + E(u.alasan) + (u.redFlag || []).map(f => ' ' + badge('Red flag ' + f.jenis + ': ' + f.ket, WARN, 'flag')).join('') : u && u.alasan ? E(u.alasan) : 'Belum ada usulan AI.') + '</span>' + (u && u.nilai && ubah ? btn('Pakai', { act: 'pakai', arg: n }) : '') + '</div><div class="flex gap-1.5 flex-wrap" role="radiogroup" aria-label="Nilai soal ' + n + '">' + radios + '</div></div></article>';
    }
    function gambar() {
      const p = d.peserta, adaAudio = Object.values(d.jawaban).some(j => j.audio && !j.transkrip) || (d.rekaman || []).some(r => { const j = d.jawaban[r.nomor] || {}; return !String(j.teks || '').trim() && !j.transkrip; }), usul = d.penilaian && d.penilaian.usulan.some(u => u && u.nilai);
      const ttd = d.berkas.filter(b => b.jenis !== 'ttd' && b.jenis !== 'audio');
      const kepala = '<div class="' + CARD + ' p-4 flex flex-wrap items-center justify-between gap-3"><div class="flex flex-wrap items-center gap-2"><span class="font-mono text-mono-md px-2.5 py-1 rounded ' + LOW + '">' + E(p.noKandidat) + '</span>' + badge(Aplikasi.pendek(p.idBidang), NETRAL) + badge('Tes ' + p.metode.toLowerCase(), NETRAL) + (d.akhir ? TahapInterview.badgeKelengkapan(d.akhir.tahap.label, d.akhir.tahap.ket) : '') + badge(p.statusKeputusan, NETRAL) + '</div><div class="flex flex-wrap gap-2">' +
        (ubah && adaAudio && d.lisanAi !== false && siapDinilai() ? btn('Transkripsi Semua Rekaman', { ic: 'record_voice_over', act: 'transkripsi' }) : '') +
        (ubah && !p.terkirim ? btn('Pindai Lembar', { ic: 'document_scanner', href: '#/pindai/' + p.noKandidat }) : '') +
        (ubah ? ttd.map(b => btn(b.jenis === 'pindai' ? 'Lembar hal ' + b.nomor : b.jenis.toUpperCase(), { ic: 'attach_file', act: 'berkas', arg: b.id })).join('') : '') +
        btn('Interview Offline', { ic: 'record_voice_over', href: '#/wawancara/' + p.noKandidat }) + btn('Log Integritas', { ic: 'shield_person', href: '#/integritas/' + p.noKandidat }) + btn('Laporan', { ic: 'description', href: '#/dokumen/' + p.noKandidat }) + btn('Laporan Final', { ic: 'summarize', href: '#/dokumen/final:' + p.noKandidat }) + '</div></div>';
      const panel = '<aside class="xl:col-span-4 ' + CARD + ' p-4 sm:p-5 flex flex-col gap-4 xl:sticky xl:top-4 min-w-0"><h2 class="font-headline text-title-lg ' + HEAD + '">Ringkasan Skor Terbobot</h2><div id="skor" class="flex flex-col gap-4"></div>' +
        (ubah ? btn('Nilai Jawaban (AI)', { jenis: 'accent', ic: 'auto_awesome', act: 'usul', penuh: true, mati: !siapDinilai() }) + (usul ? btn('Pakai Semua Usulan', { ic: 'done_all', act: 'semua', penuh: true }) : '') : '') +
        (d.penilaian && d.penilaian.catatanBasi ? alert('Catatan lama tidak sesuai nilai terbaru. Perbarui lalu simpan.') : '') +
        field('Catatan', area('catatan', catatan, 5, 'id="catatan" maxlength="1000"' + (ubah ? ' placeholder="Kosongkan untuk catatan otomatis"' : ' readonly'))) +
        (ubah ? btn('Buat Catatan (AI)', { ic: 'edit_note', act: 'catatanAi', penuh: true }) + btn('Simpan Nilai', { jenis: 'primary', ic: 'save', act: 'simpan', penuh: true, mati: !siapDinilai() }) : '') +
        '<p class="font-body text-body-md ' + MUTED + '">Angka di layar adalah pratinjau. Skor resmi dihitung server. Mengubah nilai setelah keputusan mengembalikan status ke Pending.</p></aside>';
      const ak = d.akhir;
      const infoMetode = ak ? alert('Nilai akhir akumulatif ' + (Number(ak.bobot.tertulis) > 0 ? '3' : '2') + ' tahap: ' + E(PratinjauWawancara.rumus(ak.online.total, ak.offline.total, ak.bobot, ak.nilai, ak.tertulis ? ak.tertulis.total : null)) + ' · <strong>' + E(ak.tahap.ket) + '</strong> · ' + E(ak.rekomendasi) + '.', NETRAL, 'info') : '';
      k.tampil(pemilih(daftar, no, 'penilaian') + kepala + infoMetode + (siapDinilai() ? '' : alert('Kandidat belum mengirim jawaban. Penilaian dibuka setelah tes terkirim.')) + '<div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start"><div class="xl:col-span-8 flex flex-col gap-4 min-w-0">' + (d.soal.length ? d.soal.map(soalHtml).join('') : alert('Soal bidang ini belum lengkap.')) + '</div>' + panel + '</div>');
      pasangPemilih();
      document.getElementById('catatan').addEventListener('input', e => { catatan = e.target.value; });
      k.isi.querySelectorAll('input[type=radio]').forEach(r => r.addEventListener('change', () => { nilai[Number(r.name.slice(1)) - 1] = Number(r.value); ringkasan(); }));
      ringkasan();
    }
    const muatUlang = async (pertahankan) => {
      const simpanNilai = nilai.slice(), simpanCatatan = catatan;
      d = await api('kandidat.detail', { noKandidat: no });
      mulaiDari();
      if (pertahankan) { nilai = simpanNilai; catatan = simpanCatatan; }
      if (k.hidup()) gambar();
    };
    const set = (n, v) => { nilai[n - 1] = v; const r = k.isi.querySelector('input[name="q' + n + '"][value="' + v + '"]'); if (r) r.checked = true; };
    Object.assign(k.aksi, {
      pakai: (t, n) => { set(Number(n), d.penilaian.usulan[n - 1].nilai); ringkasan(); },
      semua: () => { d.penilaian.usulan.forEach(u => { if (u && u.nilai) set(u.nomor, u.nilai); }); ringkasan(); U.toast('Usulan dipakai. Periksa tiap soal sebelum menyimpan.'); },
      usul: t => U.jalan(t, async () => { await api('ai.usulNilai', { noKandidat: no }); await muatUlang(true); }, 'Usulan AI siap diperiksa.'),
      transkripsi: t => U.jalan(t, async () => { const r = await api('ai.transkripsi', { noKandidat: no }); await muatUlang(true); U.toast(r.ditranskripsi + ' rekaman ditranskripsi' + (r.sisa ? ', ' + r.sisa + ' tersisa (tekan lagi).' : '.')); }),
      putarR: (t, id) => U.jalan(t, async () => {
        const b = await api('rekaman.putar', { idRekaman: id }), el = document.getElementById('rk_' + id);
        if (el) el.innerHTML = '<audio controls autoplay src="data:' + b.mime + ';base64,' + b.data + '" class="w-full max-w-sm"></audio>';
      }),
      ulangR: (t, id) => U.jalan(t, async () => { const h = await api('rekaman.ulang', { idRekaman: id }); await muatUlang(true); U.toast(h.rekaman.status === 'Selesai' ? 'Transkripsi berhasil. Tekan Transkripsi Semua Rekaman untuk memasukkannya ke jawaban kosong.' : 'Transkripsi masih gagal: ' + h.rekaman.galat, h.rekaman.status !== 'Selesai'); }),
      putar: (t, n) => U.jalan(t, async () => {
        const b = await api('berkas.ambil', { noKandidat: no, id: d.jawaban[n].audio });
        const el = document.getElementById('audio' + n);
        el.className = 'block w-full';
        el.innerHTML = '<audio controls autoplay src="data:' + b.mime + ';base64,' + b.data + '" class="w-full max-w-xs"></audio>';
      }),
      ketik: async (t, n) => {
        const j = d.jawaban[n] || {};
        const r = await U.dialog('Jawaban soal ' + n, field('Teks jawaban', area('teks', j.teks || j.transkrip || '', 6, 'maxlength="1500"')), 'Simpan Teks');
        if (r) await U.jalan(null, async () => { await api('jawaban.simpan', { noKandidat: no, jawaban: { [n]: r.teks } }); await muatUlang(true); }, 'Teks disimpan.');
      },
      berkas: (t, id) => U.jalan(t, async () => {
        const b = await api('berkas.ambil', { noKandidat: no, id });
        const url = 'data:' + b.mime + ';base64,' + b.data;
        if (b.mime === 'application/pdf') U.unduh(no + '_cv.pdf', await (await fetch(url)).blob());
        else await U.dialog('Berkas ' + E(no), '<img src="' + url + '" alt="Berkas kandidat" class="w-full rounded">', 'Tutup', true);
      }),
      catatanAi: t => U.jalan(t, async () => { const r = await api('ai.catatan', { noKandidat: no, nilai }); catatan = r.catatan; document.getElementById('catatan').value = catatan; }),
      simpan: t => U.jalan(t, async () => {
        const lama = d.penilaian;
        /* catatan otomatis lama dibuat ulang oleh server bila nilai berubah */
        const berubah = !lama || JSON.stringify(nilai) !== JSON.stringify(Array.from({ length: 10 }, (_, i) => lama.nilai[i] || null));
        const kirimCatatan = berubah && lama && catatan === lama.catatan ? '' : catatan;
        const r = await api('nilai.simpan', { noKandidat: no, nilai, catatan: kirimCatatan, versi: lama ? lama.versi : 0 });
        await muatUlang(false);
        U.toast(r.skor.rekomendasi + ' tersimpan.' + (r.akhir ? ' Nilai akhir: ' + pct(r.akhir.nilai, 2) + ' · ' + r.akhir.tahap.label + ' (' + r.akhir.rekomendasi + ').' : '') + (r.resetKeputusan ? ' Keputusan kembali Pending.' : ''));
      })
    });
    gambar();
  };

  const LABEL = { pindah_aplikasi: 'Pindah tab/aplikasi', keluar_layar_penuh: 'Keluar layar penuh', pindah_perangkat: 'Pindah perangkat', layar_penuh_tidak_didukung: 'Layar penuh tidak didukung', setuju_tata_tertib: 'Menyetujui tata tertib' };
  Halaman.integritas = async (k, no) => {
    const daftar = (await api('kandidat.daftar')).filter(p => p.metode !== 'Kertas');
    if (!k.hidup()) return;
    k.kepala('Log Integritas', 'Catatan perilaku selama tes online.');
    if (!no) { k.tampil(pemilih(daftar, '', 'integritas') + U.keadaan('Pilih kandidat', 'shield_person', 'Pilih nomor kandidat di atas.', '', true)); return pasangPemilih(); }
    let d = await api('integritas.daftar', { noKandidat: no });
    if (!k.hidup()) return;
    function gambar() {
      const r = d.ringkas, ubah = Aplikasi.bisa(['nilai.online', 'kandidat.kelola']), manajemen = !ubah;
      const kp = '<section class="grid grid-cols-2 xl:grid-cols-4 gap-3">' + kpiKartu('Pindah aplikasi/tab', r.pindah, 'total ' + r.detikPindah + ' detik', 'tab') + kpiKartu('Keluar layar penuh', r.layarPenuh, r.tanpaLayarPenuh ? 'perangkat tidak mendukung' : 'kali', 'fullscreen_exit') + kpiKartu('Pindah perangkat', r.perangkat, 'kali', 'devices') + kpiKartu('Snapshot', r.snapshot, 'foto tersimpan', 'photo_camera') + '</section>';
      const rinci = manajemen ? alert('Peran Anda melihat ringkasan saja.', NETRAL, 'info') :
        card(table(['Waktu', 'Kejadian', 'Lama', 'Soal'], d.kejadian.map(x => [U.tgl(x.waktu), E(LABEL[x.jenis] || x.jenis), x.detik ? x.detik + ' dtk' : '–', x.soal || '–']), 'Tidak ada kejadian tercatat.'), 'Urutan Kejadian') +
        card(d.snapshot.length ? '<div class="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-3">' + d.snapshot.map((s, i) => '<button type="button" data-act="foto" data-arg="' + E(s.id) + '" aria-label="Lihat snapshot ' + (i + 1) + '" class="' + LOW + ' rounded border ' + LINE + ' aspect-[4/3] flex flex-col items-center justify-center gap-1 overflow-hidden">' + icon('person', 'text-headline-lg') + '<span class="font-mono text-mono-sm">' + new Date(s.waktu).toLocaleTimeString('id-ID') + '</span></button>').join('') + '</div>' : '<p class="font-body text-body-md ' + MUTED + '">Belum ada snapshot.</p>', 'Snapshot Kamera (ketuk untuk melihat)');
      const tinjau = card(d.catatan.map(c => '<p class="font-body text-body-md"><strong>' + E(c.oleh) + '</strong> · ' + U.tgl(c.waktu) + '<br>' + E(c.teks) + '</p>').join('') + (ubah ? field('Catatan peninjau', area('teks', '', 3, 'id="catatanTinjau" maxlength="400"')) + '<div class="flex justify-end">' + btn('Simpan Catatan', { jenis: 'primary', ic: 'save', act: 'simpan' }) + '</div>' : ''), 'Tinjauan HRD');
      k.tampil(pemilih(daftar, no, 'integritas') + alert('Pelanggaran tidak otomatis menggugurkan; HRD menilai sendiri. Snapshot tidak dikirim ke AI dan tidak ada pengenalan wajah. Pengaman peramban hanya menghambat dan mencatat.', NETRAL, 'info') + kp + rinci + tinjau);
      pasangPemilih();
    }
    Object.assign(k.aksi, {
      foto: (t, id) => U.jalan(t, async () => { const b = await api('berkas.ambil', { noKandidat: no, id }); await U.dialog('Snapshot ' + E(no), '<img src="data:' + b.mime + ';base64,' + b.data + '" alt="Snapshot kamera" class="w-full rounded">', 'Tutup', true); }),
      simpan: t => U.jalan(t, async () => { await api('integritas.catatan', { noKandidat: no, teks: document.getElementById('catatanTinjau').value }); d = await api('integritas.daftar', { noKandidat: no }); gambar(); }, 'Catatan disimpan.')
    });
    gambar();
  };
})();
