/* Interview Kandidat v1.2 — pindai lembar jawaban: ambil/unggah -> potong & tutup identitas -> konfirmasi -> AI membaca.
   Gambar asli tidak pernah meninggalkan perangkat; hanya salinan yang sudah dipotong/ditutup yang dikirim. */
(function () {
  const { E, btn, badge, card, field, select, area, alert, icon, CARD, LOW, LINE, MUTED, HEAD, OK, WARN, NETRAL } = U;

  async function halamanPdf(file) {
    const pdf = await import('../../vendor/pdf.min.mjs');
    pdf.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.mjs';
    const doc = await pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;   // patuh CSP (tanpa eval)
    if (doc.numPages > 6) throw new Error('PDF maksimal 6 halaman untuk satu kandidat.');
    const out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const hal = await doc.getPage(i), dasar = hal.getViewport({ scale: 1 });
      const vp = hal.getViewport({ scale: Math.min(2.2, 1800 / Math.max(dasar.width, dasar.height)) });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await hal.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise;
      out.push(c);
    }
    return out;
  }
  async function kanvasDariGambar(file) {
    const url = URL.createObjectURL(file);
    try {
      const i = await U.muatGambar(url), s = Math.min(1, 1800 / Math.max(i.width, i.height));
      const c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      return c;
    } finally { URL.revokeObjectURL(url); }
  }

  Halaman.pindai = async (k, noAwal) => {
    const daftar = (await api('kandidat.daftar')).filter(p => p.idBidang && (p.metode === 'Kertas' || !p.terkirim) && p.statusProses !== 'Sedang Tes');
    if (!k.hidup()) return;
    let no = daftar.some(p => p.noKandidat === noAwal) ? noAwal : '';
    let halaman = [], aktif = 0, alat = 'tutup', hasil = null, zoom = 100;
    k.kepala('Pindai Lembar Jawaban', 'Identitas dipotong atau ditutup manual sebelum gambar dikirim ke AI.');
    if (!daftar.length) return k.tampil(U.keadaan('Belum ada kandidat tes kertas', 'inbox', 'Tambahkan kandidat dengan metode Kertas dan bidang yang sudah ditetapkan.', btn('Ke Kandidat', { jenis: 'accent', ic: 'groups', href: '#/kandidat' }), true));

    function gambar() {
      const tahap = hasil && !hasil.tahan ? 4 : halaman.length ? 2 : 1;
      const step = '<ol class="grid grid-cols-2 lg:grid-cols-4 gap-2">' + ['Ambil/unggah', 'Potong &amp; tutup identitas', 'Konfirmasi', 'Baca &amp; nilai'].map((t, i) => '<li class="flex items-center gap-2 p-2 rounded ' + (i < tahap ? OK : NETRAL) + '"><strong class="font-mono">' + (i + 1) + '</strong><span class="font-label text-label-md">' + t + '</span></li>').join('') + '</ol>';
      const tombolBerkas = (id, label, ic, jenis, attr) => '<label class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-lg cursor-pointer text-center ' + U.BTN[jenis] + '">' + icon(ic, 'text-title-md') + '<span>' + label + '</span><input id="' + id + '" type="file" class="sr-only" ' + attr + '></label>';
      const sumber = card(field('Kandidat', select('no', [['', 'Pilih kandidat']].concat(daftar.map(p => [p.noKandidat, p.noKandidat + ' · ' + p.nama + ' · ' + Aplikasi.pendek(p.idBidang)])), no, 'id="pilih"')) +
        (no ? '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + tombolBerkas('kamera', 'Ambil Foto (Kamera)', 'photo_camera', 'accent', 'accept="image/*" capture="environment"') + tombolBerkas('unggah', 'Unggah JPG / PNG / PDF', 'upload_file', 'plain', 'accept="image/jpeg,image/png,application/pdf" multiple') + '</div>' : '') +
        '<p class="font-body text-body-md ' + MUTED + '">Foto dikompres di perangkat menjadi maksimal 2 MB. PDF maksimal 5 MB; tiap halaman menjadi gambar. Maksimal 6 halaman, untuk satu kandidat.</p>', '1. Sumber Lembar');
      const tombolAlat = (a, ic, t) => '<button type="button" data-act="alat" data-arg="' + a + '" class="alatbtn inline-flex items-center gap-2 min-h-[44px] px-3 rounded border ' + LINE + ' font-label text-label-lg ' + (alat === a ? 'aktif' : '') + '">' + icon(ic, 'text-title-md') + t + '</button>';
      const editor = halaman.length ? card('<div class="flex flex-wrap gap-2">' + tombolAlat('tutup', 'ink_highlighter', 'Tutup area') + tombolAlat('potong', 'crop', 'Potong') + btn('Urungkan', { ic: 'undo', act: 'urung' }) + btn('Putar', { ic: 'rotate_right', act: 'putar' }) + btn('Hapus Halaman', { ic: 'delete', act: 'buangHal' }) + '</div>' +
        (halaman.length > 1 ? '<div class="flex flex-wrap gap-2">' + halaman.map((_, i) => btn('Hal ' + (i + 1), { act: 'keHal', arg: i, jenis: i === aktif ? 'primary' : 'plain' })).join('') + '</div>' : '') +
        '<p class="font-body text-body-md ' + MUTED + '">Seret jari atau mouse di atas gambar. "Tutup area" menghitamkan bagian itu secara permanen pada salinan yang dikirim.</p><div id="tempatKanvas" class="flex justify-center ' + LOW + ' rounded p-3 overflow-auto max-h-[70vh]"></div>' +
        '<label class="flex items-start gap-3 p-3 rounded ' + LOW + ' border ' + LINE + '"><input id="bebas" type="checkbox" class="mt-0.5 w-5 h-5 rounded text-forest-green"><span class="font-label text-label-lg">Saya sudah memeriksa SEMUA halaman: tidak ada nama, nomor HP, email, tanda tangan, atau wajah.</span></label>' +
        btn('Kirim ke AI untuk Dibaca', { jenis: 'accent', ic: 'auto_awesome', act: 'kirim', id: 'kirimAI', mati: true, penuh: true }), '2–3. Potong, Tutup, Konfirmasi') : '';
      k.tampil(step + alert('Nomor Kandidat dan Bidang yang terbaca dari lembar dicocokkan dengan data. Bila berbeda, penyimpanan ditahan.', NETRAL, 'info') + '<div class="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">' + sumber + editor + '</div><div id="hasil"></div>');
      document.getElementById('pilih').addEventListener('change', e => { no = e.target.value; halaman = []; hasil = null; gambar(); });
      ['kamera', 'unggah'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', () => tambah(el.files)); });
      if (halaman.length) pasangKanvas();
      gambarHasil();
    }
    async function tambah(files) {
      try {
        U.toast('Menyiapkan gambar…');
        for (const f of Array.from(files)) {
          if (f.type === 'application/pdf') { if (f.size > 5 * 1048576) throw new Error('PDF maksimal 5 MB.'); (await halamanPdf(f)).forEach(c => halaman.push({ c, riwayat: [] })); }
          else if (f.type.startsWith('image/')) halaman.push({ c: await kanvasDariGambar(f), riwayat: [] });
          else throw new Error('Format harus JPG, PNG, atau PDF.');
        }
        if (halaman.length > 6) { halaman = halaman.slice(0, 6); U.toast('Hanya 6 halaman pertama yang dipakai.', true); }
        aktif = halaman.length - 1; hasil = null;
      } catch (e) { U.toast(e.message, true); }
      gambar();
    }
    function batalKonfirmasi() {
      const b = document.getElementById('bebas');
      if (b) b.checked = false;
      segarKirim();
    }
    function segarKirim() {
      const t = document.getElementById('kirimAI');
      if (!t) return;
      const ok = document.getElementById('bebas').checked;
      t.disabled = !ok;
      t.className = 'inline-flex items-center justify-center gap-2 min-h-[44px] w-full px-4 py-2 rounded font-label text-label-lg ' + U.BTN[ok ? 'accent' : 'off'];
    }
    function pasangKanvas() {
      const h = halaman[aktif], tempat = document.getElementById('tempatKanvas');
      const cv = h.c; cv.id = 'kanvas';
      cv.className = 'max-w-full h-auto bg-white rounded border-2 border-dashed border-forest-green';
      cv.style.touchAction = 'none'; cv.setAttribute('aria-label', 'Penyunting potong dan tutup');
      tempat.replaceChildren(cv);
      const cx = cv.getContext('2d');
      let mulai = null, dasar = null;
      const titik = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); mulai = titik(e); dasar = cx.getImageData(0, 0, cv.width, cv.height); };
      cv.onpointermove = e => { if (!mulai) return; const p = titik(e); cx.putImageData(dasar, 0, 0); cx.strokeStyle = '#F97316'; cx.lineWidth = Math.max(2, cv.width / 300); cx.strokeRect(mulai[0], mulai[1], p[0] - mulai[0], p[1] - mulai[1]); };
      cv.onpointerup = e => {
        if (!mulai) return;
        const p = titik(e), x = Math.max(0, Math.min(mulai[0], p[0])), y = Math.max(0, Math.min(mulai[1], p[1]));
        const w = Math.min(cv.width - x, Math.abs(p[0] - mulai[0])), t = Math.min(cv.height - y, Math.abs(p[1] - mulai[1]));
        cx.putImageData(dasar, 0, 0); mulai = null;
        if (w < 8 || t < 8) return;
        h.riwayat.push(dasar); if (h.riwayat.length > 8) h.riwayat.shift();
        if (alat === 'tutup') { cx.fillStyle = '#000'; cx.fillRect(x, y, w, t); }
        else { const bag = cx.getImageData(x, y, w, t); cv.width = bag.width; cv.height = bag.height; cv.getContext('2d').putImageData(bag, 0, 0); }
        batalKonfirmasi();
      };
      document.getElementById('bebas').addEventListener('change', segarKirim);
    }
    function gambarHasil() {
      const el = document.getElementById('hasil');
      if (!el) return;
      if (!hasil) { el.innerHTML = ''; return; }
      if (hasil.tahan) { el.innerHTML = card(alert('<strong>Penyimpanan ditahan.</strong> ' + hasil.beda.map(E).join('; ') + '. Pastikan lembar milik kandidat yang dipilih, lalu foto ulang; atau ketik jawaban di layar Penilaian.', WARN, 'block') + '<div class="flex flex-wrap gap-2">' + btn('Foto Ulang', { jenis: 'accent', ic: 'refresh', act: 'ulang' }) + btn('Ketik Manual', { ic: 'keyboard', href: '#/penilaian/' + no }) + '</div>', 'Data tidak cocok'); return; }
      const usul = hasil.usulan || [];
      const kotak = Array.from({ length: 10 }, (_, i) => {
        const n = i + 1, j = hasil.jawaban[n] || {}, u = usul[i] || {};
        const tanda = j.perluVerifikasi ? badge('PERLU VERIFIKASI', WARN, 'visibility') : (u.nilai ? badge('Draf nilai ' + u.nilai + '/5', OK) : badge('Tanpa draf', NETRAL));
        return '<div class="p-3 rounded border ' + (j.perluVerifikasi ? 'border-warning-amber bg-warning-container/30' : n === 1 ? 'border-warning-amber' : LINE) + ' flex flex-col gap-2"><div class="flex flex-wrap items-center justify-between gap-2"><span class="font-label text-label-md">Jawaban No. ' + n + ' (' + (n === 1 ? 'K3 Kritis' : n === 2 ? 'K3' : n >= 9 ? 'Sikap' : 'Teknis') + ')</span>' + tanda + '</div>' + area('j' + n, j.teks, 2, 'aria-label="Jawaban ' + n + '"') + (u.alasan && u.nilai ? '<p class="font-body text-body-md ' + MUTED + '">' + E(u.alasan) + '</p>' : '') + '</div>';
      }).join('');
      const ragu = Object.values(hasil.jawaban).filter(j => j.perluVerifikasi).length;
      el.innerHTML = '<div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start"><div class="xl:col-span-5 ' + CARD + ' p-4 flex flex-col gap-3 min-w-0"><div class="flex items-center justify-between gap-2"><span class="font-label text-label-lg">Gambar yang dikirim</span><div class="flex gap-1">' + btn('', { ic: 'zoom_out', act: 'zoom', arg: -20, label: 'Perkecil' }) + btn('', { ic: 'zoom_in', act: 'zoom', arg: 20, label: 'Perbesar' }) + '</div></div><div class="' + LOW + ' rounded p-3 overflow-auto max-h-[70vh]"><div id="zoomBox" style="width:' + zoom + '%">' + hasil.gambar.map((g, i) => '<img src="' + g + '" alt="Halaman ' + (i + 1) + '" class="w-full rounded mb-2">').join('') + '</div></div></div>' +
        '<div id="kotakJawaban" class="xl:col-span-7 ' + CARD + ' p-4 flex flex-col gap-3 min-w-0"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-headline text-title-lg ' + HEAD + '">4. Hasil Baca (Soal 1–10)</h2>' + (ragu ? badge(ragu + ' perlu verifikasi', WARN, 'fact_check') : badge('Semua terbaca', OK)) + '</div>' +
        (hasil.galatNilai ? alert('Teks terbaca, tetapi draf nilai gagal: ' + E(hasil.galatNilai)) : '') + alert('Draf belum berlaku. Nilai dan status K3 baru dihitung setelah Anda menekan Simpan Nilai di layar Penilaian.') + kotak +
        '<div class="flex flex-wrap justify-end gap-2">' + btn('Foto Ulang', { ic: 'refresh', act: 'ulang' }) + btn('Periksa &amp; Simpan Nilai', { jenis: 'primary', ic: 'save', act: 'lanjut' }) + '</div></div></div>';
    }
    Object.assign(k.aksi, {
      alat: (t, a) => { alat = a; k.isi.querySelectorAll('.alatbtn').forEach(x => x.classList.toggle('aktif', x.dataset.arg === a)); },
      urung: () => { const h = halaman[aktif], d = h.riwayat.pop(); if (!d) return; h.c.width = d.width; h.c.height = d.height; h.c.getContext('2d').putImageData(d, 0, 0); batalKonfirmasi(); },
      putar: () => {
        const h = halaman[aktif], c = h.c, salinan = document.createElement('canvas'); salinan.width = c.width; salinan.height = c.height; salinan.getContext('2d').drawImage(c, 0, 0);
        h.riwayat.push(c.getContext('2d').getImageData(0, 0, c.width, c.height));
        c.width = salinan.height; c.height = salinan.width;
        const x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(salinan, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
        batalKonfirmasi();
      },
      buangHal: () => { halaman.splice(aktif, 1); aktif = Math.max(0, aktif - 1); gambar(); },
      keHal: (t, i) => { aktif = Number(i); gambar(); },
      kirim: t => U.jalan(t, async () => {
        const gambarKirim = [];
        for (const h of halaman) gambarKirim.push(await U.kompres(h.c, 1800, 1.8 * 1048576));
        const r = await api('pindai.baca', { noKandidat: no, konfirmasiBebasIdentitas: document.getElementById('bebas').checked, halaman: gambarKirim.map(g => g.split(',')[1]) });
        hasil = Object.assign({ gambar: gambarKirim }, r);
        gambarHasil();
        document.getElementById('hasil').scrollIntoView({ behavior: 'smooth' });
      }),
      zoom: (t, d) => { zoom = Math.min(200, Math.max(60, zoom + Number(d))); document.getElementById('zoomBox').style.width = zoom + '%'; },
      ulang: () => { halaman = []; hasil = null; gambar(); },
      lanjut: t => U.jalan(t, async () => {
        const f = U.form(document.getElementById('kotakJawaban')), jawaban = {};
        for (let n = 1; n <= 10; n++) if (f['j' + n] !== (hasil.jawaban[n] || {}).teks) jawaban[n] = f['j' + n];
        if (Object.keys(jawaban).length) await api('jawaban.simpan', { noKandidat: no, jawaban });
        location.hash = '#/penilaian/' + no;
      })
    });
    gambar();
  };
})();
