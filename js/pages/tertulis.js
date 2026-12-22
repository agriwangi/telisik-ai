/* Interview Kandidat v2.3 — Wawancara Tertulis (Massal): cetak lembar A4 ber-QR + 4 penanda sudut, pindai (kamera HP / unggah hasil scanner),
   pencocokan otomatis lewat QR, penilaian AI per kandidat (antrean, satu panggilan per kandidat), verifikasi HRD berdampingan.
   Gambar diluruskan & dipotong DI PERANGKAT: AI hanya menerima area jawaban (tanpa nama, NIK, tanda tangan). Skor resmi dihitung server. */
(function () {
  const { E, btn, badge, card, field, input, select, area, alert, table, icon, pct, CARD, LOW, LINE, MUTED, HEAD, OK, WARN, NETRAL } = U;
  const RF = ['K3', 'Kesiapan Shift/Lapangan', 'Kejujuran', 'Jawaban Kosong/Asal'];
  const r4 = x => Math.round(x * 10000) / 10000;
  const termuat = {};
  const muatSkrip = src => termuat[src] || (termuat[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res;
    s.onerror = () => { delete termuat[src]; s.remove(); rej(new Error('Pustaka ' + src + ' gagal dimuat. Periksa sambungan lalu coba lagi.')); };
    document.head.appendChild(s);
  }));
  const GAYA = { 'Dicetak': [NETRAL, 'print'], 'Sebagian Dipindai': [WARN, 'document_scanner'], 'Siap Dinilai AI': [WARN, 'hourglass_top'], 'Diproses AI': [WARN, 'progress_activity'], 'Dinilai AI': [OK, 'auto_awesome'], 'Gagal AI': [WARN, 'error'], 'Selesai': [OK, 'verified'], 'Belum Dinilai': [NETRAL, 'radio_button_unchecked'] };
  const badgeTl = s => { const g = GAYA[s] || GAYA['Belum Dinilai']; return badge(s || 'Belum Dinilai', g[0], g[1]); };
  const badgeYakin = y => badge(y === 'Tinggi' ? 'Keyakinan: Tinggi' : y === 'Sedang' ? 'Keyakinan: Sedang' : 'Perlu Cek Manual', y === 'Tinggi' ? OK : WARN, y === 'Tinggi' ? 'check' : 'visibility');
  const KO_TEKS = 'color:#DC2626';

  /* salinan aturan server (hitungTertulis_) untuk pratinjau; skor final bilangan bulat 0..100 */
  function hitungT(soal, nilai, flags, set) {
    const komp = {}, urut = [], kosong = []; let sNB = 0, sB = 0, terisi = 0;
    soal.forEach((s, i) => {
      if (!komp[s.kompetensi]) { komp[s.kompetensi] = { nb: 0, b: 0, bobot: 0, kurang: false }; urut.push(s.kompetensi); }
      const k = komp[s.kompetensi], v = nilai[s.idSoal];
      k.bobot += s.bobot;
      if (v === undefined || v === null || v === '' || isNaN(v)) { kosong.push(i + 1); k.kurang = true; return; }
      terisi++; k.nb += s.bobot * v / 100; k.b += s.bobot; sNB += s.bobot * v / 100; sB += s.bobot;
    });
    const lengkap = soal.length > 0 && !kosong.length && sB > 0;
    const kompetensi = urut.map(n => { const k = komp[n]; return { nama: n, bobot: r4(k.bobot), skor: k.kurang || !k.b ? null : r4(k.nb / k.b) }; });
    const total = lengkap ? r4(sNB / sB) : null;
    let alasan = '';
    soal.some((s, i) => {
      const v = nilai[s.idSoal];
      if (s.kritis && v !== undefined && v !== '' && !isNaN(v) && v <= set.batas.q1 * 20) { alasan = 'Soal kritis K3 no. ' + (i + 1) + ' bernilai ' + v + '/100.'; return true; }
      if ((flags[s.idSoal] || []).includes('K3')) { alasan = 'Red flag K3 dikonfirmasi pada soal no. ' + (i + 1) + '.'; return true; }
      return false;
    });
    if (!alasan && lengkap) kompetensi.forEach(k => { if (!alasan && /^K3/i.test(k.nama) && k.skor !== null && k.skor < r4(set.batas.k3 / 100)) alasan = 'Kompetensi K3 di bawah ' + set.batas.k3 + '%.'; });
    const gugur = !!alasan;
    return { kompetensi, total, lengkap, terisi, jumlah: soal.length, kosong, gugur, alasan, rekomendasi: gugur ? 'Belum Lolos K3' : !lengkap ? 'Belum Lengkap' : PratinjauWawancara.labelRek(total, set) };
  }

  /* ---------- lembar cetak (geometri mm sama dengan PindaiLembar.GEO) ---------- */
  function svgQR(teks) { const q = qrcode(0, 'M'); q.addData(teks); q.make(); return q.createSvgTag({ cellSize: 1, margin: 0, scalable: true, alt: 'QR lembar', title: '' }); }
  function lembarHtml(L) {
    const G = PindaiLembar.GEO, org = (Aplikasi.awal.set.kop && Aplikasi.awal.set.kop.nama) || 'PT. Agri Wangi Sentosa';
    return L.halaman.map(h => {
      const kepala = G.KEPALA[h.hal > 1 ? 1 : 0], tinggi = G.BAWAH - kepala - 2, per = tinggi / Math.max(1, h.soal.length);
      const garis = Math.max(3, Math.floor((per - 13) / 8));
      const ident = h.hal === 1
        ? '<table class="tl-identitas"><tbody><tr><th>Nama</th><td>' + E(L.nama) + '</td></tr><tr><th>NIK / ID Kandidat</th><td>' + E(L.nik || '-') + ' / ' + E(L.noKandidat) + '</td></tr><tr><th>Posisi / Divisi</th><td>' + E(L.posisi || '-') + ' / ' + E(L.divisi) + '</td></tr><tr><th>Tanggal Tes</th><td>' + E(U.tglPendek(L.tanggal + 'T00:00:00')) + '</td></tr><tr><th>Tanda Tangan</th><td class="tl-ttd"></td></tr></tbody></table>'
        : '<p class="tl-lanjut">' + E(L.nama) + ' · ' + E(L.noKandidat) + ' · ' + E(L.divisi) + ' — lanjutan</p>';
      const butir = h.soal.map(q => '<div class="tl-butir"><div class="tl-jawab"><p class="tl-tanya"><b>' + q.no + '.</b> ' + E(q.pertanyaan) + '</p><div class="tl-garis">' + '<i></i>'.repeat(garis) + '</div></div>' +
        '<div class="tl-verif"><span>Skor (0–100)</span><span class="tl-kotak"></span><span>Catatan verifikator</span><i></i><i></i><i></i></div></div>').join('');
      return '<article class="lembar-tl" data-no="' + E(L.noKandidat) + '" data-hal="' + h.hal + '"><i class="pn pn-1"></i><i class="pn pn-2"></i><i class="pn pn-3"></i><i class="pn pn-4"></i>' +
        '<div class="tl-qr">' + svgQR(h.qr) + '</div><p class="tl-hal">Hal ' + h.hal + ' dari ' + h.n + '</p>' +
        '<header class="tl-kepala" style="height:' + (kepala - 2) + 'mm"><p class="tl-org">' + E(org.toUpperCase()) + '</p><h2>LEMBAR WAWANCARA TERTULIS</h2><p class="tl-sub">Divisi ' + E(L.divisi) + ' · Sesi ' + E(L.idSesi) + '</p>' + ident + '</header>' +
        '<section class="tl-soal" style="top:' + (kepala + 1) + 'mm">' + butir + '</section>' +
        '<footer class="tl-kaki">Tulis jawaban hanya di dalam kotak bergaris · jangan menulis nama/NIK di area jawaban · jangan menutupi kotak hitam di sudut · Hal ' + h.hal + '/' + h.n + '</footer></article>';
    }).join('');
  }
  /* pratinjau di layar: diperkecil agar muat (cetak tetap 100%) */
  function skalaPratinjau() {
    const w = document.getElementById('pratinjauTl');
    if (!w || !w.firstElementChild) return;
    const lebar = w.parentElement.clientWidth, asli = w.querySelector('.lembar-tl').offsetWidth || 688;
    w.style.zoom = Math.min(1, (lebar - 8) / asli).toFixed(3);
  }

  /* ---------- gambar & berkas ---------- */
  async function kanvasBerkas(file) {
    const url = URL.createObjectURL(file);
    try { const i = await U.muatGambar(url); return PindaiLembar.kecilkan(i, 2600); } finally { URL.revokeObjectURL(url); }
  }
  async function halamanPdf(file, sisa) {
    const pdf = await import('../../vendor/pdf.min.mjs');
    pdf.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.mjs';
    const doc = await pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;   // patuh CSP (tanpa eval)
    if (doc.numPages > sisa) throw new Error('PDF berisi ' + doc.numPages + ' halaman; sisa kuota antrean ' + sisa + ' halaman. Pecah berkasnya.');
    const out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const hal = await doc.getPage(i), dasar = hal.getViewport({ scale: 1 }), vp = hal.getViewport({ scale: Math.min(4, 2400 / Math.max(dasar.width, dasar.height)) });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await hal.render({ canvasContext: ctx, viewport: vp, canvas: c }).promise;
      out.push(c);
    }
    return out;
  }
  const jpeg = (c, mutu) => c.toDataURL('image/jpeg', mutu || 0.85);
  const kecil = (c, sisi) => jpeg(PindaiLembar.kecilkan(c, sisi || 160), 0.7);
  async function potongAi(gambar, hal) {
    const i = await U.muatGambar(gambar), c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    c.getContext('2d').drawImage(i, 0, 0);
    return jpeg(PindaiLembar.areaJawaban(c, hal), 0.88);
  }

  Halaman.tertulis = async (k, arg) => {
    const set = Aplikasi.awal.set, bolehNilai = Aplikasi.bisa('nilai.offline');
    let [data, kandidat] = await Promise.all([api('tertulis.daftar'), api('kandidat.daftar')]);
    if (!k.hidup()) return;
    await Promise.all([muatSkrip('vendor/qrcode.js'), muatSkrip('js/pindaiLembar.js')]);
    if (!k.hidup()) return;
    const namaNo = no => (kandidat.find(p => p.noKandidat === no) || {}).nama || '';
    const [tabArg, noArg] = String(arg || '').split(':');
    let tab = ['cetak', 'scan', 'verif'].includes(tabArg) && (tabArg === 'cetak' || bolehNilai) ? tabArg : (bolehNilai && data.lembar.length ? 'scan' : 'cetak');
    const bobotT = Number((set.gabungan || {}).tertulis) || 0;
    k.kepala('Wawancara Tertulis (Massal)', 'Cetak lembar ber-QR untuk banyak kandidat, pindai dengan kamera HP atau scanner, AI membaca tulisan tangan & memberi skor sesuai rubrik, HRD memverifikasi.',
      badge('Bobot nilai akhir: ' + bobotT + '%', bobotT ? OK : NETRAL, 'percent'));
    k.tampil((bobotT ? '' : '<div class="no-print">' + alert('Bobot Wawancara Tertulis masih 0%: nilai tertulis tersimpan dan tampil di laporan, tetapi belum ikut Nilai Akhir. Atur di Pengaturan → Bobot & Batas → Bobot Nilai Akhir Akumulatif.', NETRAL, 'info') + '</div>') +
      U.tabs('tl', [['cetak', icon('print', 'text-title-md') + ' Cetak Lembar', '<div id="paneCetak" class="flex flex-col gap-5 min-w-0"></div>']].concat(bolehNilai ? [
        ['scan', icon('document_scanner', 'text-title-md') + ' Scan Lembar', '<div id="paneScan" class="flex flex-col gap-5 min-w-0"></div>'],
        ['verif', icon('fact_check', 'text-title-md') + ' Verifikasi HRD', '<div id="paneVerif" class="flex flex-col gap-5 min-w-0"></div>']] : []), tab));
    const segarkan = async () => { data = await api('tertulis.daftar'); };
    const onResize = () => skalaPratinjau();
    window.addEventListener('resize', onResize);
    Aplikasi.bersih.push(() => window.removeEventListener('resize', onResize));
    k.isi.addEventListener('click', e => {
      const t = e.target.closest('[data-tab^="tl:"]'); if (!t) return;
      tab = t.dataset.tab.split(':')[1];
      if (tab !== 'scan') Kamera.stop();
      if (tab === 'verif' && !detail) gambarVerif();
      if (tab === 'cetak') setTimeout(skalaPratinjau, 0);
    });

    /* ===================== 1. CETAK LEMBAR ===================== */
    const dipilih = new Set();
    let hasilCetak = null;
    function gambarCetak() {
      const el = document.getElementById('paneCetak'), statusTl = {};
      data.lembar.forEach(l => { statusTl[l.noKandidat] = l; });
      const alur = Array.from(new Set(kandidat.map(p => p.statusAlur).filter(Boolean)));
      el.innerHTML = '<div class="no-print flex flex-col gap-5 min-w-0">' +
        card('<div id="saringTl" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">' + field('Divisi / bidang', select('bidang', [['', 'Semua divisi']].concat(Aplikasi.awal.bidang.map(b => [b.id, b.nama])))) +
          field('Status alur', select('alur', [['', 'Semua status']].concat(alur.map(a => [a, a])))) + field('Tanggal jadwal tes', input('tanggal', '', 'date')) + field('Cari nama / nomor', input('cari', '', 'search', 'placeholder="Ketik nama atau nomor"')) + '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' + btn('Pilih Semua yang Tampil', { ic: 'select_all', act: 'pilihSemua' }) + btn('Kosongkan Pilihan', { ic: 'deselect', act: 'kosongkan' }) + '<span id="jumlahPilih" class="font-label text-label-lg"></span></div><div id="tabelCetak" class="overflow-x-auto"></div>', '1. Pilih Kandidat', badge('Satu lembar per kandidat', NETRAL, 'person')) +
        card('<div id="fSesi" class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Nama sesi', input('nama', 'Wawancara Tertulis ' + new Date().toLocaleDateString('id-ID'), 'text', 'maxlength="80"')) + field('Tanggal tes', input('tanggal', new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), 'date')) + '</div>' +
          alert('Soal diambil dari bank soal Interview Offline divisi masing-masing (soal umum + soal divisi). Setiap halaman memuat QR bertanda tangan digital (nomor kandidat, sesi, divisi, halaman) dan 4 kotak hitam penanda sudut. Cetak di kertas A4, skala 100%, tanpa "Fit to page".', NETRAL, 'info') +
          '<div class="flex flex-wrap gap-2">' + btn('Buat Sesi & Siapkan Lembar', { jenis: 'primary', ic: 'post_add', act: 'buatSesi', id: 'tombolSesi' }) + (hasilCetak ? btn('Cetak / Simpan PDF', { jenis: 'accent', ic: 'print', act: 'cetakTl' }) : '') + '</div><div id="hasilSesi"></div>', '2. Sesi & Cetak (PDF A4)') +
        card(data.sesi.length ? table(['ID Sesi', 'Nama', 'Tanggal', 'Kandidat', 'Progres', 'Aksi'], data.sesi.map(s => ['<span class="font-mono text-mono-sm whitespace-nowrap">' + E(s.idSesi) + '</span>', E(s.nama), U.tglPendek(s.tanggal + 'T00:00:00'), String(s.progres.kandidat),
          '<span class="font-body text-body-md">' + s.progres.dipindai + ' dipindai · ' + s.progres.dinilai + ' dinilai AI · ' + s.progres.selesai + ' final</span>', btn('Cetak Ulang', { ic: 'print', act: 'cetakUlang', arg: s.idSesi })]), '') : '<p class="font-body text-body-md ' + MUTED + '">Belum ada sesi.</p>', 'Sesi Tersimpan') + '</div>' +
        '<div class="min-w-0 overflow-hidden"><div id="pratinjauTl" class="pratinjau-tl flex flex-col gap-6">' + (hasilCetak ? lembarHtml0(hasilCetak) : '') + '</div></div>';
      const saring = document.getElementById('saringTl');
      const tabel = () => {
        const f = U.form(saring), q = f.cari.toLowerCase();
        const cocok = kandidat.filter(p => p.idBidang && (!f.bidang || p.idBidang === f.bidang) && (!f.alur || p.statusAlur === f.alur) && (!f.tanggal || (p.jadwal && U.keTanggalInput(p.jadwal).startsWith(f.tanggal))) && (!q || (p.nama + ' ' + p.noKandidat).toLowerCase().includes(q)));
        el._cocok = cocok;
        document.getElementById('tabelCetak').innerHTML = table(['Pilih', 'Nomor', 'Nama', 'Posisi / Divisi', 'Status alur', 'Lembar tertulis'], cocok.slice(0, 300).map(p => {
          const l = statusTl[p.noKandidat];
          return ['<input type="checkbox" class="w-6 h-6" data-pilih="' + E(p.noKandidat) + '"' + (dipilih.has(p.noKandidat) ? ' checked' : '') + ' aria-label="Pilih ' + E(p.nama) + '">', '<span class="font-mono text-mono-md whitespace-nowrap">' + E(p.noKandidat) + '</span>', E(p.nama),
            E(p.posisi || '-') + '<br><span class="' + MUTED + '">' + E(Aplikasi.namaBidang(p.idBidang)) + '</span>', U.badgeAlur(p.statusAlur), l ? badgeTl(l.status) + '<br><span class="font-mono text-mono-sm ' + MUTED + '">' + E(l.idSesi) + '</span>' : '<span class="' + MUTED + '">Belum ada</span>'];
        }), 'Tidak ada kandidat yang cocok. Kandidat wajib sudah punya divisi/bidang.') + (cocok.length > 300 ? '<p class="p-3 font-body text-body-md ' + MUTED + '">Menampilkan 300 dari ' + cocok.length + '. Persempit saringan.</p>' : '');
        document.getElementById('jumlahPilih').textContent = dipilih.size + ' kandidat dipilih (maks. 200 per sesi)';
      };
      saring.addEventListener('input', tabel);
      document.getElementById('tabelCetak').addEventListener('change', e => { const c = e.target.closest('[data-pilih]'); if (!c) return; c.checked ? dipilih.add(c.dataset.pilih) : dipilih.delete(c.dataset.pilih); document.getElementById('jumlahPilih').textContent = dipilih.size + ' kandidat dipilih (maks. 200 per sesi)'; });
      tabel();
      setTimeout(skalaPratinjau, 0);
    }
    const lembarHtml0 = h => h.lembar.map(lembarHtml).join('');
    function tampilkanCetak(h) {
      hasilCetak = h; gambarCetak();
      const info = document.getElementById('hasilSesi');
      info.innerHTML = (h.lembar.length ? U.alert(h.lembar.length + ' kandidat siap dicetak (' + h.lembar.reduce((a, l) => a + l.halaman.length, 0) + ' halaman A4). Tekan "Cetak / Simpan PDF".', OK, 'check_circle') : '') +
        (h.dilewati.length ? U.alert('Dilewati ' + h.dilewati.length + ' kandidat: ' + h.dilewati.map(x => E(x.noKandidat) + ' (' + E(x.alasan) + ')').join('; '), WARN, 'info') : '');
      const p = document.getElementById('pratinjauTl'); if (p && p.firstElementChild) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    Object.assign(k.aksi, {
      pilihSemua: () => { (document.getElementById('paneCetak')._cocok || []).slice(0, 200).forEach(p => dipilih.add(p.noKandidat)); gambarCetak(); },
      kosongkan: () => { dipilih.clear(); gambarCetak(); },
      buatSesi: t => {
        if (!dipilih.size) return U.toast('Pilih minimal satu kandidat.', true);
        if (dipilih.size > 200) return U.toast('Maksimal 200 kandidat per sesi.', true);
        const f = U.form(document.getElementById('fSesi'));
        return U.jalan(t, async () => { const h = await api('tertulis.buatSesi', { noKandidat: Array.from(dipilih), nama: f.nama, tanggal: f.tanggal }); dipilih.clear(); await segarkan(); tampilkanCetak(h); }, 'Sesi dibuat.');
      },
      cetakUlang: (t, id) => U.jalan(t, async () => tampilkanCetak(await api('tertulis.cetak', { idSesi: id }))),
      cetakTl: () => { skalaPratinjau(); window.print(); }
    });

    /* ===================== 2. SCAN LEMBAR ===================== */
    const antre = [];                      // { id, sumber, nama, thumb, qr, info, no, hal, gambar, sumberAsli, mutu, penanda, status, pesan }
    let urutId = 0, sibuk = false, aiOtomatis = true;
    const MAKS_ANTRE = 120;
    const Kamera = {
      aliran: null, tik: null,
      stop() { clearInterval(this.tik); this.tik = null; if (this.aliran) this.aliran.getTracks().forEach(x => x.stop()); this.aliran = null; const p = document.getElementById('panelKamera'); if (p) p.classList.add('hidden'); },
      async mulai() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Peramban ini tidak mendukung kamera. Pakai Chrome terbaru atau unggah foto.');
        this.stop();
        try { this.aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 3840 }, resizeMode: { ideal: 'none' } }, audio: false }); }
        catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan situs, lalu coba lagi.' : 'Kamera tidak bisa dibuka: ' + e.message); }
        const v = document.getElementById('videoTl'); v.srcObject = this.aliran; await v.play();
        document.getElementById('panelKamera').classList.remove('hidden');
        this.tik = setInterval(() => this.cek(), 700);
      },
      cek() {
        const v = document.getElementById('videoTl'), s = document.getElementById('statusKamera');
        if (!v || !v.videoWidth || !s) return;
        const c = PindaiLembar.kecilkan(v, 640), m = PindaiLembar.mutu(c), p = PindaiLembar.cariPenanda(c);
        const butir = [[p.jumlah === 4, 'Penanda sudut ' + p.jumlah + '/4'], [m.tajam >= PindaiLembar.AMBANG.buram, m.tajam >= PindaiLembar.AMBANG.buram ? 'Tajam' : 'Buram'], [m.terang >= PindaiLembar.AMBANG.gelap, m.terang < PindaiLembar.AMBANG.gelap ? 'Kurang cahaya' : 'Cahaya cukup']];
        s.innerHTML = butir.map(b => badge(b[1], b[0] ? OK : WARN, b[0] ? 'check_circle' : 'warning')).join(' ');
        document.getElementById('bingkaiKamera').classList.toggle('siap', butir.every(b => b[0]));
      }
    };
    Aplikasi.bersih.push(() => Kamera.stop());

    function gambarScan() {
      const el = document.getElementById('paneScan');
      if (!el) return;
      el.innerHTML = card('<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + btn('Mode Kamera HP', { jenis: 'accent', ic: 'photo_camera', act: 'kamera', penuh: true }) +
        '<label class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-lg cursor-pointer w-full ' + LOW + ' border ' + LINE + '">' + icon('upload_file', 'text-title-md') + '<span>Unggah Hasil Scanner (JPG/PNG/PDF)</span><input id="berkasTl" type="file" accept="image/jpeg,image/png,application/pdf" multiple class="sr-only"></label></div>' +
        '<p class="font-body text-body-md ' + MUTED + '">Boleh puluhan berkas sekaligus (PDF multi-halaman juga). Halaman dicocokkan ke kandidat lewat QR; halaman 1 dan 2 kandidat yang sama digabung otomatis. Gambar diluruskan di perangkat; hanya area jawaban yang dikirim ke AI.</p>' +
        '<div id="panelKamera" class="hidden flex flex-col gap-3"><div id="bingkaiKamera" class="kamera-tl"><video id="videoTl" playsinline muted autoplay></video><div class="kamera-bingkai"><i></i><i></i><i></i><i></i></div></div>' +
        '<div id="statusKamera" class="flex flex-wrap gap-1.5" aria-live="polite"></div><p id="petunjukKamera" class="font-label text-label-lg" aria-live="polite">Arahkan kamera belakang ke lembar. Pastikan 4 kotak hitam berada di dalam bingkai.</p>' +
        '<div class="flex flex-wrap gap-2">' + btn('Ambil Foto Halaman', { jenis: 'primary', ic: 'camera', act: 'ambil', id: 'tombolAmbil' }) + btn('Tutup Kamera', { ic: 'videocam_off', act: 'tutupKamera' }) + '</div></div>', '1. Ambil / Unggah Lembar') +
        card('<div id="daftarAntre" class="flex flex-col gap-3"></div><label class="flex items-center gap-2 font-body text-body-md min-h-[44px]"><input id="aiOtomatis" type="checkbox" class="w-6 h-6"' + (aiOtomatis ? ' checked' : '') + '> Langsung nilai dengan AI setelah semua halaman kandidat terunggah</label>' +
          '<div class="flex flex-wrap gap-2">' + btn('Unggah Semua', { jenis: 'primary', ic: 'cloud_upload', act: 'unggahSemua', id: 'tombolUnggah' }) + btn('Kosongkan Antrean', { ic: 'delete_sweep', act: 'kosongAntre' }) + '</div><div id="progresAntre" class="font-body text-body-md" aria-live="polite"></div>', '2. Antrean Pindaian', '<span id="ringkasAntre" class="font-label text-label-md ' + MUTED + '"></span>');
      document.getElementById('berkasTl').addEventListener('change', async e => { const f = Array.from(e.target.files || []); e.target.value = ''; await tambahBerkas(f); });
      document.getElementById('aiOtomatis').addEventListener('change', e => { aiOtomatis = e.target.checked; });
      gambarAntre();
    }
    const lembarAktif = () => data.lembar.filter(l => l.status !== 'Selesai');
    function gambarAntre() {
      const el = document.getElementById('daftarAntre'); if (!el) return;
      const grup = {};
      antre.forEach(a => { const kunci = a.no || '?'; (grup[kunci] = grup[kunci] || []).push(a); });
      const opsiK = [['', 'Pilih kandidat (QR tak terbaca)']].concat(lembarAktif().map(l => [l.noKandidat, l.noKandidat + ' · ' + l.nama + ' · ' + l.halaman + ' hal']));
      el.innerHTML = !antre.length ? '<p class="font-body text-body-md ' + MUTED + '">Antrean kosong. Ambil foto atau unggah berkas.</p>' : Object.keys(grup).map(kunci => {
        const L = data.lembar.find(l => l.noKandidat === kunci), isi = grup[kunci].sort((a, b) => (a.hal || 0) - (b.hal || 0));
        const judul = kunci === '?' ? '<span class="font-label text-label-lg">Belum dikenali — pilih kandidat & halaman</span>' : '<span class="font-mono text-mono-md">' + E(kunci) + '</span> <span class="font-label text-label-lg">' + E(namaNo(kunci) || (L && L.nama) || '') + '</span>' + (L ? ' ' + badge(isi.filter(a => a.hal).map(a => a.hal).join(', ') ? 'Hal ' + Array.from(new Set(isi.map(a => a.hal).filter(Boolean))).join(' & ') + ' dari ' + L.halaman : 'Halaman belum dipilih', Array.from(new Set(isi.map(a => a.hal).filter(Boolean))).length >= L.halaman ? OK : WARN, 'description') : '');
        return '<div class="' + CARD + ' p-3 flex flex-col gap-2"><div class="flex flex-wrap items-center gap-2">' + judul + '</div>' + isi.map(a => {
          const st = { siap: [NETRAL, 'schedule', 'Siap diunggah'], unggah: [WARN, 'progress_activity', 'Mengunggah…'], ok: [OK, 'cloud_done', 'Terunggah'], gagal: [WARN, 'error', 'Gagal'], olah: [NETRAL, 'progress_activity', 'Mengolah…'] }[a.status];
          const n = a.no ? ((data.lembar.find(l => l.noKandidat === a.no) || {}).halaman || (a.info && a.info.n) || 1) : 1;
          return '<div class="flex flex-col sm:flex-row gap-3 p-2 rounded ' + LOW + '" data-item="' + a.id + '">' + (a.thumb ? '<img src="' + a.thumb + '" alt="Pratinjau halaman" class="w-20 h-28 object-contain bg-white rounded border ' + LINE + ' shrink-0">' : '<div class="w-20 h-28 rounded ' + LOW + ' shrink-0"></div>') +
            '<div class="flex flex-col gap-1.5 min-w-0 flex-1"><div class="flex flex-wrap gap-1.5">' + badge(st[2], st[0], st[1]) + (a.qr ? badge('QR cocok' + (a.info ? ' · hal ' + a.info.hal + '/' + a.info.n : ''), OK, 'qr_code_2') : badge('QR tidak terbaca', WARN, 'qr_code_2')) +
            (a.penanda ? badge('4 penanda sudut', OK, 'crop_free') : badge(a.manual ? 'Sudut diatur manual' : 'Penanda tidak lengkap', a.manual ? NETRAL : WARN, 'crop_free')) + badge(a.sumber === 'kamera' ? 'Kamera' : 'Scanner/unggah', NETRAL, a.sumber === 'kamera' ? 'photo_camera' : 'upload_file') + '</div>' +
            (a.mutu && a.mutu.peringatan.length ? '<p class="font-body text-body-md">' + icon('warning', 'text-title-md align-middle') + ' ' + E(a.mutu.peringatan.join(' ')) + '</p>' : '') +
            (a.pesan ? '<p class="font-body text-body-md">' + E(a.pesan) + '</p>' : '') +
            (!a.qr && a.status !== 'ok' ? '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' + select('no_' + a.id, opsiK, a.no, 'data-manual="no" data-id="' + a.id + '" aria-label="Kandidat"') + select('hal_' + a.id, [['', 'Halaman']].concat(Array.from({ length: n }, (_, i) => [i + 1, 'Halaman ' + (i + 1)])), a.hal || '', 'data-manual="hal" data-id="' + a.id + '" aria-label="Halaman"') + '</div>' : '') +
            '<div class="flex flex-wrap gap-2">' + (a.status !== 'ok' && a.sumberAsli ? btn('Atur Sudut Manual', { ic: 'crop', act: 'aturSudut', arg: a.id }) : '') + (a.status !== 'ok' ? btn('Hapus', { ic: 'delete', act: 'hapusItem', arg: a.id }) : '') + '</div></div></div>';
        }).join('') + '</div>';
      }).join('');
      const siap = antre.filter(a => a.status === 'siap' || a.status === 'gagal');
      document.getElementById('ringkasAntre').textContent = antre.length + ' halaman · ' + siap.length + ' belum terunggah';
    }
    async function hasilKeItem(h, sumber, nama) {
      const a = { id: ++urutId, sumber, nama, mutu: h.mutu, penanda: !!h.penanda, manual: !!h.manual, status: 'siap', pesan: '' };
      if (h.halaman) {
        a.gambar = jpeg(h.halaman, 0.85); a.thumb = kecil(h.halaman, 180); a.qr = h.qr || null; a.info = h.info;
        if (h.info) { a.no = h.info.noKandidat; a.hal = h.info.hal; }
        if (!h.penanda && !h.manual) a.sumberAsli = jpeg(PindaiLembar.kecilkan(h.src.c, 2000), 0.85);
        else if (!h.qr) a.sumberAsli = jpeg(PindaiLembar.kecilkan(h.src.c, 2000), 0.85);
        if (!h.qr) a.pesan = 'QR tidak terbaca. Pilih kandidat dan nomor halaman secara manual, atau atur sudut lalu coba lagi.';
      } else {
        a.sumberAsli = jpeg(PindaiLembar.kecilkan(h.src.c, 2000), 0.85); a.thumb = kecil(h.src.c, 180);
        a.pesan = 'Hanya ' + h.jumlahPenanda + ' dari 4 kotak penanda sudut terlihat. Tekan "Atur Sudut Manual" lalu geser 4 titik ke kotak hitam.';
      }
      // halaman ganda (QR sama, belum terunggah) diganti pindaian terbaru
      if (a.qr) { const lama = antre.findIndex(x => x.qr === a.qr && x.status !== 'ok'); if (lama >= 0) { antre.splice(lama, 1); U.toast('Halaman yang sama dipindai ulang: memakai pindaian terbaru.'); } }
      antre.push(a);
      return a;
    }
    async function tambahBerkas(daftar) {
      if (!daftar.length) return;
      const prog = document.getElementById('progresAntre');
      try { await muatSkrip('vendor/jsQR.js'); } catch (e) { U.toast(e.message, true); return; }
      let n = 0;
      for (const f of daftar) {
        try {
          if (antre.length >= MAKS_ANTRE) throw new Error('Antrean penuh (' + MAKS_ANTRE + ' halaman). Unggah dulu yang ada.');
          prog.textContent = 'Mengolah ' + f.name + '…';
          if (f.type === 'application/pdf') {
            if (f.size > 40 * 1048576) throw new Error('PDF maksimal 40 MB per berkas.');
            const hal = await halamanPdf(f, MAKS_ANTRE - antre.length);
            for (let i = 0; i < hal.length; i++) { prog.textContent = 'Mengolah ' + f.name + ' halaman ' + (i + 1) + '/' + hal.length + '…'; await hasilKeItem(await PindaiLembar.proses(hal[i]), 'unggah', f.name + ' #' + (i + 1)); n++; gambarAntre(); }
          } else if (/^image\/(jpeg|png)$/.test(f.type)) {
            if (f.size > 25 * 1048576) throw new Error('Gambar maksimal 25 MB.');
            await hasilKeItem(await PindaiLembar.proses(await kanvasBerkas(f)), 'unggah', f.name); n++; gambarAntre();
          } else throw new Error('Format harus JPG, PNG, atau PDF.');
        } catch (e) { console.error(e); U.toast(f.name + ': ' + e.message, true); }
      }
      prog.textContent = n + ' halaman ditambahkan ke antrean.';
      gambarAntre();
    }
    /* sudut manual: 4 titik bisa digeser (urutan kiri-atas, kanan-atas, kanan-bawah, kiri-bawah) */
    async function aturSudut(a) {
      const img = await U.muatGambar(a.sumberAsli), w = img.width, h = img.height;
      const titik = [{ x: .08, y: .06 }, { x: .92, y: .06 }, { x: .92, y: .94 }, { x: .08, y: .94 }].map(p => ({ x: p.x * w, y: p.y * h }));
      const d = document.createElement('dialog');
      d.className = 'rounded-lg p-4 w-[96vw] max-w-2xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface';
      d.innerHTML = '<div class="flex flex-col gap-3"><h3 class="font-headline text-title-lg">Atur Sudut Manual</h3><p class="font-body text-body-md">Geser titik 1–4 tepat ke tengah kotak hitam: 1 kiri-atas, 2 kanan-atas, 3 kanan-bawah, 4 kiri-bawah lembar. Halaman yang terbalik dikenali otomatis lewat QR.</p>' +
        '<div class="sudut-tl"><img alt="Lembar yang akan diluruskan" src="' + a.sumberAsli + '">' + titik.map((_, i) => '<button type="button" class="titik-tl" data-i="' + i + '" aria-label="Titik sudut ' + (i + 1) + '">' + (i + 1) + '</button>').join('') + '</div>' +
        '<div class="flex flex-wrap justify-end gap-2"><button type="button" data-batal class="min-h-[44px] px-4 rounded border ' + LINE + ' font-label text-label-lg">Batal</button><button type="button" data-ya class="min-h-[44px] px-4 rounded bg-forest-green text-light-on-primary font-label text-label-lg">Luruskan</button></div></div>';
      document.body.appendChild(d); d.showModal();
      const wadah = d.querySelector('.sudut-tl'), tombol = Array.from(d.querySelectorAll('.titik-tl'));
      const tata = () => tombol.forEach((b, i) => { b.style.left = (titik[i].x / w * 100) + '%'; b.style.top = (titik[i].y / h * 100) + '%'; });
      tata();
      let aktif = null;
      wadah.addEventListener('pointerdown', e => { const b = e.target.closest('.titik-tl'); if (!b) return; aktif = Number(b.dataset.i); b.setPointerCapture(e.pointerId); e.preventDefault(); });
      wadah.addEventListener('pointermove', e => { if (aktif === null) return; const r = wadah.getBoundingClientRect(); titik[aktif] = { x: Math.max(0, Math.min(w, (e.clientX - r.left) / r.width * w)), y: Math.max(0, Math.min(h, (e.clientY - r.top) / r.height * h)) }; tata(); });
      wadah.addEventListener('pointerup', () => { aktif = null; });
      wadah.addEventListener('keydown', e => { const b = e.target.closest('.titik-tl'); if (!b) return; const i = Number(b.dataset.i), lang = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!lang) return; e.preventDefault(); titik[i].x = Math.max(0, Math.min(w, titik[i].x + lang[0] * w / 200)); titik[i].y = Math.max(0, Math.min(h, titik[i].y + lang[1] * h / 200)); tata(); });
      const ok = await new Promise(res => { d.querySelector('[data-batal]').onclick = () => res(false); d.querySelector('[data-ya]').onclick = () => res(true); d.addEventListener('cancel', () => res(false)); });
      d.remove();
      if (!ok) return;
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      const src = PindaiLembar.sumberData(c), f = src.c.width / w;
      const hsl = await PindaiLembar.prosesManual(src, titik.map(p => ({ x: p.x * f, y: p.y * f })));
      const idx = antre.indexOf(a); if (idx >= 0) antre.splice(idx, 1);
      const baru = await hasilKeItem(Object.assign(hsl, { mutu: a.mutu, manual: true }), a.sumber, a.nama);
      if (!baru.qr && a.no) { baru.no = a.no; baru.hal = a.hal; }
      gambarAntre();
      U.toast(baru.qr ? 'Lembar diluruskan & QR terbaca.' : 'Lembar diluruskan. QR tetap tidak terbaca: pilih kandidat & halaman manual.');
    }
    /* unggah berurutan (satu halaman per panggilan: jauh di bawah batas 6 menit Apps Script) */
    async function unggahSemua(t) {
      if (sibuk) return;
      const daftar = antre.filter(a => a.status === 'siap' || a.status === 'gagal');
      if (!daftar.length) return U.toast('Tidak ada halaman yang perlu diunggah.');
      const kurang = daftar.filter(a => !a.gambar || (!a.qr && (!a.no || !a.hal)));
      if (kurang.length) return U.toast(kurang.length + ' halaman belum siap: atur sudut manual atau pilih kandidat & halaman dulu.', true);
      sibuk = true; t.disabled = true;
      const prog = document.getElementById('progresAntre'), kena = new Set();
      let ok = 0, gagal = 0;
      for (let i = 0; i < daftar.length; i++) {
        const a = daftar[i];
        a.status = 'unggah'; a.pesan = ''; gambarAntre();
        prog.textContent = 'Mengunggah ' + (i + 1) + ' dari ' + daftar.length + '…';
        try {
          const hal = a.qr ? a.info.hal : a.hal;
          const isi = { gambar: a.gambar, gambarAi: await potongAi(a.gambar, hal), sumber: a.sumber, mutu: { penanda: a.penanda, tajam: a.mutu ? a.mutu.tajam : 0, terang: a.mutu ? a.mutu.terang : 0 } };
          if (a.qr) isi.qr = a.qr; else { isi.noKandidat = a.no; isi.hal = a.hal; }
          const r = await api('tertulis.unggah', isi, { requestId: a.rid || (a.rid = idAcak()) });
          a.status = 'ok'; a.no = r.noKandidat; a.hal = r.hal; a.pesan = 'Halaman ' + r.hal + '/' + r.n + ' tersimpan' + (r.ganti ? ' (mengganti pindaian lama)' : '') + ' · ' + r.status + '.';
          a.gambar = null; a.sumberAsli = null; ok++;
          if (r.dipindai.length >= r.n) kena.add(r.noKandidat);
        } catch (e) { a.status = 'gagal'; a.pesan = e.message; gagal++; }
        gambarAntre();
      }
      sibuk = false; t.disabled = false;
      prog.textContent = ok + ' halaman terunggah' + (gagal ? ', ' + gagal + ' gagal (tekan Unggah Semua lagi untuk mengulang)' : '') + '.';
      await segarkan();
      gambarAntre();
      if (aiOtomatis && kena.size && data.aiAktif) await antreanAi(Array.from(kena), prog);
      else if (kena.size) U.toast(kena.size + ' kandidat lengkap dipindai. Nilai dengan AI di tab Verifikasi HRD.');
    }
    /* AI: satu kandidat per panggilan, berurutan. Yang gagal tetap aman dan akan diulang pemicu otomatis server tiap 5 menit. */
    async function antreanAi(nomor, prog) {
      let ok = 0, gagal = 0;
      for (let i = 0; i < nomor.length; i++) {
        if (prog) prog.textContent = 'AI menilai kandidat ' + (i + 1) + ' dari ' + nomor.length + ' (' + nomor[i] + ')…';
        try { const r = await api('tertulis.nilaiAi', { noKandidat: nomor[i] }, { ulang: 0 }); r.status === 'Dinilai AI' ? ok++ : gagal++; }
        catch (e) { if (e.code !== 'VALIDASI') gagal++; }
      }
      if (prog) prog.textContent = 'Penilaian AI selesai: ' + ok + ' kandidat dinilai' + (gagal ? ', ' + gagal + ' gagal/sibuk (akan dicoba ulang otomatis oleh server tiap 5 menit, atau ulangi dari tab Verifikasi)' : '') + '.';
      await segarkan();
      U.toast(ok + ' kandidat dinilai AI. Lanjutkan verifikasi HRD.');
    }
    Object.assign(k.aksi, {
      kamera: t => U.jalan(t, async () => { await muatSkrip('vendor/jsQR.js'); await Kamera.mulai(); }),
      tutupKamera: () => Kamera.stop(),
      ambil: t => U.jalan(t, async () => {
        await muatSkrip('vendor/jsQR.js');
        const v = document.getElementById('videoTl');
        if (!v || !v.videoWidth) throw new Error('Kamera belum siap.');
        const c = PindaiLembar.kecilkan(v, 2600), h = await PindaiLembar.proses(c), a = await hasilKeItem(h, 'kamera', 'Kamera');
        gambarAntre();
        const p = document.getElementById('petunjukKamera');
        if (a.info && a.info.hal < a.info.n) p.textContent = 'Halaman ' + a.info.hal + ' dari ' + a.info.n + ' ' + a.info.noKandidat + ' (' + namaNo(a.info.noKandidat) + ') tersimpan. Balik kertas: foto halaman ' + (a.info.hal + 1) + '.';
        else if (a.info) p.textContent = 'Lembar ' + a.info.noKandidat + ' (' + namaNo(a.info.noKandidat) + ') lengkap ' + a.info.n + ' halaman. Lanjut ke kandidat berikutnya.';
        else p.textContent = a.pesan;
        if (h.mutu.peringatan.length) U.toast(h.mutu.peringatan.join(' '), true);
      }),
      unggahSemua: t => unggahSemua(t),
      kosongAntre: async () => { if (!antre.some(a => a.status !== 'ok') || await U.dialog('Kosongkan Antrean', '<p class="font-body text-body-md">Halaman yang belum terunggah akan dibuang dari perangkat ini.</p>', 'Kosongkan')) { antre.length = 0; gambarAntre(); } },
      hapusItem: (t, id) => { const i = antre.findIndex(a => String(a.id) === id); if (i >= 0) antre.splice(i, 1); gambarAntre(); },
      aturSudut: (t, id) => { const a = antre.find(x => String(x.id) === id); if (a) U.jalan(t, async () => { await muatSkrip('vendor/jsQR.js'); await aturSudut(a); }); }
    });

    /* ===================== 3. VERIFIKASI HRD ===================== */
    let detail = null, zoom = 100, halAktif = 1, cacheGambar = {};
    let isian = null;                      // { transkrip:{}, nilai:{}, koreksi:{}, flag:{} }
    function gambarVerif() {
      const el = document.getElementById('paneVerif'); if (!el) return;
      detail = null;
      const siapAi = data.lembar.filter(l => l.status === 'Siap Dinilai AI' || l.status === 'Gagal AI').map(l => l.noKandidat);
      el.innerHTML = card('<div id="saringV" class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Status', select('status', [['', 'Semua status'], ['perlu', 'Perlu verifikasi (Dinilai AI)'], ['Siap Dinilai AI', 'Siap Dinilai AI'], ['Gagal AI', 'Gagal AI'], ['Sebagian Dipindai', 'Sebagian Dipindai'], ['Dicetak', 'Dicetak (belum dipindai)'], ['Selesai', 'Selesai']], 'perlu')) +
        field('Sesi', select('sesi', [['', 'Semua sesi']].concat(data.sesi.map(s => [s.idSesi, s.idSesi + ' · ' + s.nama])))) + field('Cari', input('cari', '', 'search', 'placeholder="Nama atau nomor"')) + '</div>' +
        '<div class="flex flex-wrap gap-2">' + btn('Nilai AI Semua yang Siap (' + siapAi.length + ')', { jenis: 'accent', ic: 'auto_awesome', act: 'aiSemua', mati: !siapAi.length || !data.aiAktif, label: data.aiAktif ? 'Nilai semua lembar siap dengan AI' : 'GEMINI_API_KEY belum diisi di Script Properties' }) + '</div><p id="progresAi" class="font-body text-body-md" aria-live="polite"></p>' +
        (data.aiAktif ? '' : alert('AI nonaktif (GEMINI_API_KEY belum diisi di Script Properties). Skor tetap bisa diisi manual di layar verifikasi.', NETRAL, 'info')) + '<div id="tabelV" class="overflow-x-auto"></div>', 'Daftar Lembar') + '<div id="detailTl" class="flex flex-col gap-4 min-w-0"></div>';
      const tabel = () => {
        const f = U.form(document.getElementById('saringV')), q = f.cari.toLowerCase();
        const rows = data.lembar.filter(l => (!f.status || (f.status === 'perlu' ? l.status === 'Dinilai AI' : l.status === f.status)) && (!f.sesi || l.idSesi === f.sesi) && (!q || (l.nama + ' ' + l.noKandidat).toLowerCase().includes(q)));
        document.getElementById('tabelV').innerHTML = table(['Nomor', 'Nama', 'Divisi', 'Dipindai', 'Status', 'Red flag', 'Total', 'Aksi'], rows.map(l => ['<span class="font-mono text-mono-md whitespace-nowrap">' + E(l.noKandidat) + '</span>', E(l.nama), E(Aplikasi.pendek(l.idBidang)), l.dipindai.length + '/' + l.halaman, badgeTl(l.status) + (l.aiGalat ? '<br><span class="font-body text-body-md">' + E(l.aiGalat) + '</span>' : ''),
          l.redFlag ? badge(l.redFlag + ' tanda', WARN, 'flag') : '-', l.total === null ? '–' : (l.gugur ? '<strong style="' + KO_TEKS + '">' + pct(l.total, 2) + ' · Belum Lolos K3</strong>' : pct(l.total, 2)),
          btn(l.status === 'Selesai' ? 'Lihat' : 'Verifikasi', { ic: 'fact_check', act: 'buka', arg: l.noKandidat, mati: !l.dipindai.length, label: l.dipindai.length ? 'Buka verifikasi ' + l.noKandidat : 'Belum ada halaman dipindai' })]), f.status === 'perlu' ? 'Tidak ada lembar yang menunggu verifikasi. Pilih "Semua status" untuk melihat semuanya.' : 'Belum ada lembar.');
      };
      document.getElementById('saringV').addEventListener('input', tabel);
      tabel();
    }
    async function bukaDetail(no) {
      detail = await api('tertulis.detail', { noKandidat: no });
      if (!k.hidup()) return;
      halAktif = 1; zoom = 100; cacheGambar = {};
      const nilaiAwal = {};
      detail.soal.forEach(s => { if (detail.nilai[s.idSoal] !== undefined) nilaiAwal[s.idSoal] = detail.nilai[s.idSoal]; });
      isian = { transkrip: Object.fromEntries(detail.soal.map(s => [s.idSoal, (detail.transkrip[s.idSoal] || {}).teks || ''])), nilai: nilaiAwal, koreksi: Object.assign({}, detail.koreksi), flag: JSON.parse(JSON.stringify(detail.redFlag || {})) };
      gambarDetail();
      muatHalaman();
      document.getElementById('detailTl').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    async function muatHalaman() {
      const box = document.getElementById('gambarV'); if (!box) return;
      const no = detail.peserta.noKandidat, kunci = no + ':' + halAktif;
      if (!detail.pindaian.some(z => z.hal === halAktif)) { box.innerHTML = '<p class="p-4 font-body text-body-md ' + MUTED + '">Halaman ' + halAktif + ' belum dipindai.</p>'; return; }
      box.innerHTML = '<p class="p-4 font-body text-body-md ' + MUTED + '">Memuat gambar halaman ' + halAktif + '…</p>';
      try {
        if (!cacheGambar[kunci]) { const g = await api('tertulis.gambar', { noKandidat: no, hal: halAktif }); cacheGambar[kunci] = 'data:' + g.mime + ';base64,' + g.data; }
        if (!detail || detail.peserta.noKandidat !== no) return;
        box.innerHTML = '<img id="imgV" src="' + cacheGambar[kunci] + '" alt="Pindaian halaman ' + halAktif + '" style="width:' + zoom + '%;max-width:none" class="block bg-white">';
      } catch (e) { box.innerHTML = U.alert(E(e.message), WARN, 'error') + btn('Coba Lagi', { ic: 'refresh', act: 'halV', arg: halAktif }); }
    }
    function bacaIsian() {
      const el = document.getElementById('formV'); if (!el) return;
      detail.soal.forEach(s => {
        const t = el.querySelector('[name="t_' + s.idSoal + '"]'), n = el.querySelector('[name="n_' + s.idSoal + '"]'), kr = el.querySelector('[name="k_' + s.idSoal + '"]');
        if (t) isian.transkrip[s.idSoal] = t.value;
        if (n) { if (n.value === '') delete isian.nilai[s.idSoal]; else isian.nilai[s.idSoal] = Number(n.value); }
        if (kr) isian.koreksi[s.idSoal] = kr.value;
        const f = Array.from(el.querySelectorAll('[data-rf="' + s.idSoal + '"]')).filter(x => x.checked).map(x => x.value);
        if (f.length) isian.flag[s.idSoal] = f; else delete isian.flag[s.idSoal];
      });
    }
    function ringkas() {
      const box = document.getElementById('ringkasV'); if (!box || !detail) return;
      const h = hitungT(detail.soal, isian.nilai, isian.flag, set), ak = detail.akhir, gab = detail.gabungan;
      const a = PratinjauWawancara.hitungAkhir({ total: ak.online.total, gugur: ak.online.gugur }, { total: ak.offline.total, gugur: ak.offline.gugur }, gab, set, { total: h.total, gugur: h.gugur });
      box.innerHTML = '<div class="p-4 rounded-md flex flex-col gap-1 ' + (h.gugur ? 'bg-knockout-red text-on-knockout-red' : h.total === null ? NETRAL : h.total >= .7 ? OK : WARN) + '" aria-live="polite"><span class="font-label text-label-md">Total Wawancara Tertulis</span><span id="totalTl" class="font-headline text-headline-lg tabular-nums">' + pct(h.total, 2) + '</span><span class="font-label text-label-lg">' + E(h.rekomendasi) + '</span>' + (h.gugur ? '<span class="font-body text-body-md">' + E(h.alasan) + '</span>' : '') + '<span class="font-body text-body-md">' + h.terisi + ' dari ' + h.jumlah + ' skor final terisi' + (h.kosong.length ? ' · belum: no. ' + h.kosong.join(', ') : '') + '</span></div>' +
        '<div class="flex flex-col gap-1.5">' + h.kompetensi.map(x => '<div class="flex justify-between gap-2 p-2 rounded ' + LOW + ' font-body text-body-md"><span class="min-w-0">' + E(x.nama) + '</span><span class="font-mono tabular-nums shrink-0">' + pct(x.skor, 2) + '</span></div>').join('') + '</div>' +
        '<div class="p-3 rounded-md border ' + LINE + ' flex flex-col gap-1"><span class="font-label text-label-md">Pratinjau Nilai Akhir (bobot ' + gab.online + '/' + (gab.tertulis || 0) + '/' + gab.offline + ')</span><p class="font-mono text-mono-sm ' + MUTED + ' break-words">' + E(PratinjauWawancara.rumus(ak.online.total, ak.offline.total, gab, a.nilai, h.total)) + '</p><span class="font-headline text-title-lg tabular-nums">' + pct(a.nilai, 2) + ' · ' + E(a.rekomendasi) + '</span><span class="font-body text-body-md">' + E(a.tahap.ket) + '</span>' + (Number(gab.tertulis) > 0 ? '' : '<span class="font-body text-body-md ' + MUTED + '">Bobot tertulis 0%: belum memengaruhi Nilai Akhir.</span>') + '</div>';
      detail.soal.forEach(s => {
        const ai = detail.ai[s.idSoal], v = isian.nilai[s.idSoal], w = document.getElementById('koreksi_' + s.idSoal);
        if (w) w.classList.toggle('hidden', !(ai && v !== undefined && v !== ai.skor));
      });
    }
    function gambarDetail() {
      const el = document.getElementById('detailTl'), d = detail, p = d.peserta, bisa = bolehNilai && d.status !== 'Selesai', adaAi = Object.keys(d.ai).length > 0;
      const hal = Array.from({ length: d.halaman }, (_, i) => i + 1);
      el.innerHTML = '<div class="' + CARD + ' p-4 flex flex-wrap items-center justify-between gap-3"><div class="flex flex-wrap items-center gap-2"><span class="font-mono text-mono-md px-2.5 py-1 rounded ' + LOW + '">' + E(p.noKandidat) + '</span><span class="font-label text-label-lg">' + E(p.nama) + '</span>' + badge(Aplikasi.pendek(p.idBidang), NETRAL) + badgeTl(d.status) + (d.diverifikasiOleh ? badge('Diverifikasi ' + d.diverifikasiOleh, OK, 'verified') : '') + '</div><div class="flex flex-wrap gap-2">' +
        (bolehNilai && d.status !== 'Selesai' && d.status !== 'Diproses AI' ? btn(adaAi ? 'Nilai Ulang dengan AI' : 'Nilai dengan AI', { jenis: 'accent', ic: 'auto_awesome', act: 'aiSatu', mati: !d.aiAktif || d.pindaian.length < d.halaman, label: !d.aiAktif ? 'GEMINI_API_KEY belum diisi di Script Properties' : d.pindaian.length < d.halaman ? 'Halaman belum lengkap dipindai' : 'Nilai lembar ini dengan AI' }) : '') + btn('Tutup', { ic: 'close', act: 'tutupDetail' }) + '</div></div>' +
        (d.aiGalat ? alert('AI gagal: ' + E(d.aiGalat) + ' Pindaian tetap tersimpan; ulangi atau isi skor manual.', WARN, 'error') : '') +
        (d.status === 'Selesai' ? alert('Sudah diverifikasi final. Untuk mengubah, tekan "Buka Kembali (Draf)"; keputusan manajemen yang sudah ada akan kembali Pending.', NETRAL, 'lock') : '') +
        '<div class="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start min-w-0">' +
        '<section class="' + CARD + ' p-3 flex flex-col gap-3 min-w-0 xl:sticky xl:top-4"><div class="flex flex-wrap items-center justify-between gap-2"><div class="flex flex-wrap gap-1.5">' + hal.map(i => btn('Hal ' + i, { act: 'halV', arg: i, jenis: i === halAktif ? 'primary' : 'plain' })).join('') + '</div><div class="flex gap-1.5">' + btn('', { ic: 'zoom_out', act: 'zoomV', arg: -25, label: 'Perkecil' }) + btn(zoom + '%', { act: 'zoomV', arg: 0, label: 'Ukuran asli' }) + btn('', { ic: 'zoom_in', act: 'zoomV', arg: 25, label: 'Perbesar' }) + '</div></div>' +
        '<div id="gambarV" class="overflow-auto rounded border ' + LINE + ' bg-white" style="height:72vh"></div><p class="font-body text-body-md ' + MUTED + '">' + d.pindaian.map(z => 'Hal ' + z.hal + ': ' + (z.cocok === 'qr' ? 'QR' : 'manual') + ', ' + (z.sumber === 'kamera' ? 'kamera' : 'scanner') + (z.penanda ? '' : ', sudut manual') + ' · ' + U.tgl(z.pada)).join(' · ') + '</p></section>' +
        '<section id="formV" class="flex flex-col gap-3 min-w-0">' +
        (bisa && adaAi ? '<div class="flex flex-wrap gap-2">' + btn('Setujui Semua Nilai AI', { jenis: 'primary', ic: 'done_all', act: 'setujuiSemua' }) + '</div>' : '') +
        d.soal.map(s => {
          const ai = d.ai[s.idSoal], tr = d.transkrip[s.idSoal] || {}, flags = (ai && ai.redFlag) || [], kon = isian.flag[s.idSoal] || [], v = isian.nilai[s.idSoal];
          return '<article class="' + CARD + ' p-4 flex flex-col gap-2.5 min-w-0"><div class="flex flex-wrap items-center gap-1.5"><span class="font-headline text-title-md">No. ' + s.no + '</span>' + badge(s.kompetensi, NETRAL) + badge('Bobot ' + s.bobot, NETRAL) + (s.kritis ? badge('Kritis K3', WARN, 'health_and_safety') : '') + (tr.teks !== undefined || tr.keyakinan ? badgeYakin(tr.keyakinan) : '') + (tr.dikoreksi ? badge('Transkrip dikoreksi', NETRAL, 'edit') : '') + '</div>' +
            '<p class="font-label text-label-lg">' + E(s.pertanyaan) + '</p>' + (s.kataKunci ? '<p class="font-body text-body-md ' + MUTED + '">Kata kunci wajib: ' + E(s.kataKunci) + '</p>' : '') +
            field('Transkrip jawaban (verbatim dari AI, boleh dikoreksi)', area('t_' + s.idSoal, isian.transkrip[s.idSoal], 3, 'maxlength="2000"' + (bisa ? '' : ' disabled'))) +
            (ai ? '<div class="p-3 rounded ' + LOW + ' flex flex-col gap-1"><p class="font-label text-label-md">' + icon('auto_awesome', 'text-title-md align-middle') + ' Saran AI: <span class="font-mono tabular-nums">' + ai.skor + '/100</span></p><p class="font-body text-body-md">' + E(ai.alasan) + '</p></div>' : '') +
            (flags.length ? '<div class="flex flex-col gap-1.5">' + flags.map(f => '<label class="flex items-start gap-2 p-2 rounded ' + WARN + ' font-body text-body-md"><input type="checkbox" class="w-5 h-5 mt-0.5 shrink-0" data-rf="' + E(s.idSoal) + '" value="' + E(f.jenis) + '"' + (kon.includes(f.jenis) ? ' checked' : '') + (bisa ? '' : ' disabled') + '><span><strong>Red flag ' + E(f.jenis) + ':</strong> ' + E(f.ket) + (f.jenis === 'K3' ? ' <em>(dikonfirmasi = Belum Lolos K3)</em>' : '') + ' — centang untuk mengonfirmasi</span></label>').join('') + '</div>' : '') +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 items-end">' + field('Skor final (0–100)', input('n_' + s.idSoal, v === undefined ? '' : String(v), 'number', 'min="0" max="100" step="1" inputmode="numeric"' + (bisa ? '' : ' disabled'))) + (bisa && ai ? btn('Setujui Nilai AI (' + ai.skor + ')', { ic: 'check', act: 'setujuiAi', arg: s.idSoal }) : '') + '</div>' +
            '<div id="koreksi_' + s.idSoal + '" class="hidden">' + field('Alasan koreksi skor (wajib bila berbeda dari AI)', input('k_' + s.idSoal, isian.koreksi[s.idSoal] || '', 'text', 'maxlength="300" placeholder="mis. contoh lapangan jelas, AI terlalu rendah"' + (bisa ? '' : ' disabled'))) + '</div></article>';
        }).join('') +
        '<div id="ringkasV" class="flex flex-col gap-3"></div>' +
        ((d.ringkasan.kekuatan || []).length || (d.ringkasan.konfirmasi || []).length ? card('<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 font-body text-body-md"><div><p class="font-label text-label-md">Kekuatan</p><ul class="list-disc pl-5">' + (d.ringkasan.kekuatan || []).map(x => '<li>' + E(x) + '</li>').join('') + '</ul></div><div><p class="font-label text-label-md">Konfirmasi saat tatap muka singkat</p><ul class="list-disc pl-5">' + (d.ringkasan.konfirmasi || []).map(x => '<li>' + E(x) + '</li>').join('') + '</ul></div></div>', 'Ringkasan Profil (AI)') : '') +
        (d.keOffline ? '<div id="keOffline" class="p-3 rounded ' + LOW + ' border ' + LINE + ' flex flex-wrap items-center justify-between gap-2 min-w-0"><p class="font-body text-body-md min-w-0 flex-1">' + icon('record_voice_over', 'text-title-md align-middle') + ' Transkrip di atas otomatis menjadi jawaban <strong>Interview Offline</strong> kandidat ini (' + d.keOffline.butir.length + ' dari ' + d.soal.length + ' butir), sama persis. Setiap simpan di sini langsung memperbarui jawaban di Interview Offline.</p>' + btn('Buka Interview Offline', { ic: 'open_in_new', href: '#/wawancara/' + d.peserta.noKandidat }) + '</div>' : '') +
        (bolehNilai ? '<div class="flex flex-wrap gap-2">' + (d.status === 'Selesai' ? btn('Buka Kembali (Draf)', { ic: 'lock_open', act: 'bukaKembali' }) : btn('Simpan Draf', { ic: 'save', act: 'simpanV', arg: 'draf' }) + btn('Simpan & Verifikasi Final', { jenis: 'primary', ic: 'verified', act: 'simpanV', arg: 'final' })) + '</div>' : '') +
        '</section></div>';
      const f = document.getElementById('formV');
      f.addEventListener('input', () => { bacaIsian(); ringkas(); });
      f.addEventListener('change', () => { bacaIsian(); ringkas(); });
      ringkas();
    }
    async function simpanV(t, selesai) {
      bacaIsian();
      const h = hitungT(detail.soal, isian.nilai, isian.flag, set);
      if (selesai && !h.lengkap) return U.toast('Isi skor final semua soal dulu (belum: no. ' + h.kosong.join(', ') + ').', true);
      for (const s of detail.soal) {
        const ai = detail.ai[s.idSoal], v = isian.nilai[s.idSoal];
        if (v !== undefined && (!Number.isInteger(v) || v < 0 || v > 100)) return U.toast('Skor soal ' + s.no + ' harus bilangan bulat 0–100.', true);
        if (ai && v !== undefined && v !== ai.skor && String(isian.koreksi[s.idSoal] || '').trim().length < 5) { const w = document.getElementById('koreksi_' + s.idSoal); if (w) { w.classList.remove('hidden'); w.querySelector('input').focus(); } return U.toast('Tulis alasan koreksi soal ' + s.no + ' (skor berbeda dari AI).', true); }
      }
      if (selesai && h.gugur && !(await U.dialog('Konfirmasi Belum Lolos K3', '<p class="font-body text-body-md">' + E(h.alasan) + ' Kandidat akan berstatus <strong style="' + KO_TEKS + '">Belum Lolos K3</strong> bila bobot tertulis lebih dari 0%.</p>', 'Tetap Simpan'))) return;
      await U.jalan(t, async () => {
        const nilai = {}, koreksi = {};
        detail.soal.forEach(s => { if (isian.nilai[s.idSoal] !== undefined) nilai[s.idSoal] = isian.nilai[s.idSoal]; if (isian.koreksi[s.idSoal]) koreksi[s.idSoal] = isian.koreksi[s.idSoal]; });
        const r = await api('tertulis.simpan', { noKandidat: detail.peserta.noKandidat, versi: detail.versi, transkrip: isian.transkrip, nilai, koreksi, redFlag: isian.flag, selesai });
        detail = r; await segarkan();
        if (r.resetKeputusan) U.toast('Nilai berubah: keputusan manajemen kembali Pending.');
        gambarDetail(); muatHalaman();
      }, selesai ? 'Diverifikasi final. Nilai Akhir kandidat diperbarui.' : 'Draf tersimpan.');
    }
    Object.assign(k.aksi, {
      buka: (t, no) => U.jalan(t, () => bukaDetail(no)),
      tutupDetail: () => { detail = null; document.getElementById('detailTl').innerHTML = ''; },
      halV: (t, h) => { bacaIsian(); halAktif = Number(h); gambarDetail(); muatHalaman(); },
      zoomV: (t, d) => { bacaIsian(); zoom = Number(d) === 0 ? 100 : Math.max(50, Math.min(300, zoom + Number(d))); const i = document.getElementById('imgV'); if (i) i.style.width = zoom + '%'; t.closest('section').querySelectorAll('[data-act="zoomV"][data-arg="0"] span').forEach(x => { x.textContent = zoom + '%'; }); },
      setujuiAi: (t, id) => { bacaIsian(); const ai = detail.ai[id]; if (!ai) return; isian.nilai[id] = ai.skor; const n = document.querySelector('[name="n_' + id + '"]'); if (n) n.value = ai.skor; ringkas(); },
      setujuiSemua: () => { bacaIsian(); detail.soal.forEach(s => { const ai = detail.ai[s.idSoal]; if (ai) { isian.nilai[s.idSoal] = ai.skor; const n = document.querySelector('[name="n_' + s.idSoal + '"]'); if (n) n.value = ai.skor; } }); ringkas(); U.toast('Semua skor final diisi dari saran AI. Periksa lalu simpan.'); },
      simpanV: (t, a) => simpanV(t, a === 'final'),
      bukaKembali: async t => { if (await U.dialog('Buka Kembali', '<p class="font-body text-body-md">Status kembali ke draf (belum final). Keputusan manajemen yang sudah dibuat untuk kandidat ini akan kembali Pending.</p>', 'Buka Kembali')) { await simpanV(t, false); } },
      aiSatu: t => U.jalan(t, async () => {
        const no = detail.peserta.noKandidat, ulang = Object.keys(detail.ai).length > 0;
        if (ulang && !(await U.dialog('Nilai Ulang dengan AI', '<p class="font-body text-body-md">Transkrip & saran AI lama diganti. Skor final yang sudah Anda isi tidak berubah.</p>', 'Nilai Ulang'))) return;
        const r = await api('tertulis.nilaiAi', { noKandidat: no, ulang }, { ulang: 0 });
        await segarkan(); await bukaDetail(no);
        U.toast(r.status === 'Dinilai AI' ? 'AI selesai menilai. Tinjau lalu setujui.' : 'AI gagal: ' + (r.gagal || '') + ' Coba lagi nanti.', r.status !== 'Dinilai AI');
      }),
      aiSemua: t => U.jalan(t, async () => { const no = data.lembar.filter(l => l.status === 'Siap Dinilai AI' || l.status === 'Gagal AI').map(l => l.noKandidat); await antreanAi(no, document.getElementById('progresAi')); gambarVerif(); })
    });

    gambarCetak();
    if (bolehNilai) {
      gambarScan();
      document.getElementById('paneScan').addEventListener('change', e => {
        const s = e.target.closest('[data-manual]'); if (!s) return;
        const a = antre.find(x => String(x.id) === s.dataset.id); if (!a) return;
        if (s.dataset.manual === 'no') { a.no = s.value; a.hal = null; } else a.hal = s.value ? Number(s.value) : null;
        gambarAntre();
      });
      gambarVerif();
      if (tab === 'verif' && noArg) await bukaDetail(noArg);
    }
  };
})();
