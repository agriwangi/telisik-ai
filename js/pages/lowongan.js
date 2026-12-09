/* Interview Kandidat v2.0 — Lowongan & Rekrutmen: lowongan kerja + pembuat iklan AI, verifikasi lamaran -> undangan Interview Online otomatis,
   slot & jadwal Interview Offline. Setiap tombol mengikuti izin peran; server memeriksa ulang izin di setiap aksi. */
(function () {
  const { E, btn, badge, card, field, input, area, select, table, alert, icon, CARD, LOW, LINE, MUTED, HEAD, OK, WARN, NETRAL } = U;
  const STATUS_LK = ['Draf', 'Aktif', 'Ditutup'];
  const GAYA_LK = { Aktif: OK, Draf: WARN, Ditutup: NETRAL };
  const urlLamar = id => location.origin + '/lamar.html?id=' + encodeURIComponent(id);
  const tombolWa = (url, label) => '<a href="' + E(url) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-lg ' + U.BTN.primary + '">' + icon('chat', 'text-title-md') + '<span>' + (label || 'Kirim WhatsApp') + '</span></a>';
  const tglID = s => s ? new Date(s + 'T00:00:00+07:00').toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '–';
  const besok = () => { const d = new Date(Date.now() + 86400000 + 7 * 3600000); return d.toISOString().slice(0, 10); };

  Halaman.lowongan = async (k, tabAwal) => {
    const bisa = Aplikasi.bisa;
    const lihatLk = bisa('lowongan.lihat'), tambahLk = bisa('lowongan.tambah'), editLk = bisa('lowongan.edit'), hapusLk = bisa('lowongan.hapus');
    const verif = bisa('lamaran.verifikasi'), lihatK = bisa('kandidat.lihat'), aturSlot = bisa('pengaturan.jadwal'), undang = bisa('undangan.kirim');
    const lihatSlot = bisa(['pengaturan.jadwal', 'undangan.kirim', 'nilai.offline']);
    let lk = [], kd = [], slot = [];
    async function muat() {
      [lk, kd, slot] = await Promise.all([lihatLk ? api('lowongan.daftar') : [], lihatK ? api('kandidat.daftar') : [], lihatSlot ? api('slot.daftar') : []]);
    }
    await muat();
    if (!k.hidup()) return;
    k.kepala('Lowongan & Rekrutmen', 'Lowongan → lamaran → verifikasi → Interview Online → pilih jadwal → Interview Offline. Status berpindah otomatis.', btn('Muat Ulang', { ic: 'refresh', act: 'segar' }));
    let tab = tabAwal || '', form = null, ai = { posisi: '', divisi: '', jumlah: 1, kualifikasi: '', lokasi: '', gaya: 'Formal' }, saringL = { idLowongan: '', alur: 'Menunggu Verifikasi', cari: '' };
    let detail = null, hasilVerif = null, formSlot = null, hasilJadwal = null;
    const posisi = () => Aplikasi.posisi(), posisiById = id => posisi().find(x => x.id === id);
    const opsiBidang = () => [['', 'Pilih bidang soal']].concat(Aplikasi.awal.bidang.filter(b => b.aktif).map(b => [b.id, b.nama]));
    const judulLk = id => (lk.find(l => l.idLowongan === id) || {}).judul || id || '–';

    /* ---------- tab Lowongan ---------- */
    function paneLowongan() {
      const atas = '<div class="flex flex-wrap items-center justify-between gap-2"><p class="font-body text-body-md ' + MUTED + '">Lowongan berstatus <strong>Aktif</strong> dan belum lewat batas akhir tampil di halaman Karir.</p><div class="flex flex-wrap gap-2">' +
        btn('Lihat Halaman Karir', { ic: 'open_in_new', href: 'index.html#karir' }) + (tambahLk && !form ? btn('Tambah Lowongan', { jenis: 'accent', ic: 'add', act: 'lkBaru' }) : '') + '</div></div>';
      const daftar = lk.length ? '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' + lk.map(kartuLk).join('') + '</div>' : U.keadaan('Belum ada lowongan', 'work', tambahLk ? 'Buat lowongan pertama — bisa dibantu AI.' : 'Lowongan dibuat oleh HRD.', tambahLk && !form ? btn('Tambah Lowongan', { jenis: 'accent', ic: 'add', act: 'lkBaru' }) : '', true);
      return atas + (form ? formLowongan() : '') + daftar;
    }
    function kartuLk(l) {
      const p = l.pelamar || { total: 0 }, tunggu = p['Menunggu Verifikasi'] || 0;
      return '<article class="' + CARD + ' p-4 flex flex-col gap-3 min-w-0"><div class="flex flex-wrap items-start justify-between gap-2"><div class="min-w-0"><h3 class="font-headline text-title-md ' + HEAD + '">' + E(l.judul) + '</h3><p class="font-body text-body-md ' + MUTED + '">' + E(l.posisi) + ' · ' + E(l.level) + ' · ' + E(l.divisi) + '</p></div><div class="flex flex-wrap gap-1">' + badge(l.status, GAYA_LK[l.status]) + (l.status === 'Aktif' && !l.terbuka ? badge('Lewat batas', WARN, 'event_busy') : '') + '</div></div>' +
        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' + [['Lokasi', E(l.lokasi)], ['Kebutuhan', l.kebutuhan + ' orang'], ['Batas akhir', tglID(l.batasAkhir)], ['Pelamar', p.total + (tunggu ? ' · ' + tunggu + ' menunggu' : '')]].map(x => '<div class="p-2 rounded ' + LOW + ' min-w-0"><p class="font-label text-label-sm ' + MUTED + '">' + x[0] + '</p><p class="font-body text-body-md break-words">' + x[1] + '</p></div>').join('') + '</div>' +
        '<p class="font-body text-body-md line-clamp-2">' + E(l.ringkasan) + '</p>' +
        '<div class="flex flex-wrap gap-1.5">' + (editLk ? btn('Ubah', { ic: 'edit', act: 'lkUbah', arg: l.idLowongan }) : '') + btn('Salin Caption', { ic: 'content_copy', act: 'lkCaption', arg: l.idLowongan }) + btn('Salin Tautan Lamar', { ic: 'link', act: 'lkTautan', arg: l.idLowongan }) +
        (verif && lihatK ? btn('Lihat Pelamar', { ic: 'groups', act: 'lkPelamar', arg: l.idLowongan }) : '') + (hapusLk ? btn('Hapus', { ic: 'delete', act: 'lkHapus', arg: l.idLowongan, mati: p.total > 0, label: p.total ? 'Lowongan yang sudah punya pelamar tidak bisa dihapus — ubah status menjadi Ditutup' : 'Hapus lowongan ' + l.judul }) : '') + '</div></article>';
    }
    function formLowongan() {
      const f = form, ps = posisiById(f.idPosisi), dokSet = {};
      (f.dokumen || []).forEach(x => { dokSet[x.jenis] = x; });
      const panelAi = '<div id="fAi" class="p-4 rounded-md border-2 border-dashed ' + LINE + ' flex flex-col gap-3"><div class="flex items-center gap-2">' + icon('auto_awesome', 'text-title-md text-tangerine-accent') + '<h3 class="font-headline text-title-md">Buat dengan AI</h3></div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">' + field('Posisi', select('posisi', [['', 'Pilih posisi']].concat(posisi().map(x => [x.nama, x.nama])), ai.posisi)) + field('Divisi', input('divisi', ai.divisi, 'text', 'maxlength="60" placeholder="Contoh: Kebun Afdeling 2"')) + field('Jumlah kebutuhan', input('jumlah', ai.jumlah, 'number', 'min="1" max="999"')) +
        field('Lokasi', input('lokasi', ai.lokasi, 'text', 'maxlength="100"')) + field('Gaya bahasa', select('gaya', ['Formal', 'Santai', 'Ringkas'], ai.gaya)) + '</div>' + field('Kualifikasi utama', area('kualifikasi', ai.kualifikasi, 3, 'maxlength="800" placeholder="Contoh: pengalaman pemetikan teh, siap kerja shift pagi, sehat jasmani"')) +
        '<div class="flex flex-wrap items-center justify-between gap-2"><p class="font-body text-body-md ' + MUTED + '">AI mengisi judul, deskripsi, persyaratan, benefit, dan caption WA/media sosial. Semua bisa diedit sebelum diterbitkan. Syarat diskriminatif (agama, suku, ras, status nikah, kehamilan, politik) ditolak otomatis.</p>' + btn('Buat dengan AI', { jenis: 'accent', ic: 'auto_awesome', act: 'lkAi' }) + '</div></div>';
      const dok = Aplikasi.awal.dokumenJenis.map(x => { const v = dokSet[x.jenis]; return '<div class="flex flex-wrap items-center gap-x-4 gap-y-1 p-2 rounded ' + LOW + '"><span class="font-label text-label-md min-w-[160px]">' + E(x.label) + '</span><label class="inline-flex items-center gap-2 min-h-[44px] font-body text-body-md"><input type="checkbox" data-dok="' + x.jenis + '"' + (v ? ' checked' : '') + ' class="w-5 h-5 rounded text-forest-green">Diminta</label><label class="inline-flex items-center gap-2 min-h-[44px] font-body text-body-md"><input type="checkbox" data-wajib="' + x.jenis + '"' + (v && v.wajib ? ' checked' : '') + ' class="w-5 h-5 rounded text-forest-green">Wajib</label></div>'; }).join('');
      const isi = panelAi + '<div id="fLk" class="flex flex-col gap-4">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">' + field('Judul lowongan', input('judul', f.judul, 'text', 'maxlength="120"')) + field('Posisi (master)', select('idPosisi', [['', 'Pilih posisi']].concat(posisi().map(x => [x.id, x.nama + ' · ' + x.level])), f.idPosisi)) + field('Divisi', input('divisi', f.divisi, 'text', 'maxlength="60"')) +
        field('Lokasi', input('lokasi', f.lokasi, 'text', 'maxlength="100"')) + field('Jumlah kebutuhan', input('kebutuhan', f.kebutuhan || 1, 'number', 'min="1" max="999"')) +
        field('Bidang soal', select('idBidang', opsiBidang(), ps && ps.worker ? Aplikasi.awal.bidangWorker : f.idBidang, ps && ps.worker ? 'disabled' : ''), ps && ps.worker ? 'Posisi Worker otomatis memakai soal Worker (bahasa sederhana).' : 'Soal Interview Online & Offline mengikuti bidang ini.') +
        field('Batas akhir pendaftaran', input('batasAkhir', f.batasAkhir || '', 'date')) + field('Status', select('status', STATUS_LK, f.status || 'Draf'), 'Aktif = tampil di halaman Karir.') + '</div>' +
        field('Ringkasan persyaratan (tampil di kartu Karir)', area('ringkasan', f.ringkasan, 2, 'maxlength="300"')) + field('Deskripsi pekerjaan', area('deskripsi', f.deskripsi, 5, 'maxlength="3000"')) +
        '<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">' + field('Persyaratan', area('persyaratan', f.persyaratan, 6, 'maxlength="3000"')) + field('Benefit', area('benefit', f.benefit, 6, 'maxlength="2000"')) + '</div>' +
        field('Caption WhatsApp / media sosial', area('caption', f.caption, 4, 'maxlength="2000"'), 'Tautan lamaran ditambahkan otomatis saat tombol Salin Caption ditekan.') +
        '<fieldset class="flex flex-col gap-2 min-w-0"><legend class="font-label text-label-md mb-1">Lampiran yang diminta dari pelamar (PDF/JPG/PNG, maks 2 MB per berkas, maks 5 berkas)</legend>' + dok + '</fieldset></div>' +
        '<div class="flex flex-wrap items-center justify-between gap-2"><span class="font-mono text-mono-sm ' + MUTED + '">' + (f.idLowongan ? E(f.idLowongan) + ' · versi ' + f.versi : 'Lowongan baru') + '</span><div class="flex flex-wrap gap-2">' + btn('Batal', { act: 'lkBatal' }) + btn('Simpan Lowongan', { jenis: 'primary', ic: 'save', act: 'lkSimpan' }) + '</div></div>';
      return card(isi, f.idLowongan ? 'Ubah Lowongan' : 'Lowongan Baru');
    }
    /* simpan isian layar ke variabel sebelum digambar ulang */
    function bacaFormLk() {
      const el = document.getElementById('fLk');
      if (!el) return;
      const v = U.form(el), dok = [];
      el.querySelectorAll('[data-dok]').forEach(c => { if (c.checked) dok.push({ jenis: c.dataset.dok, wajib: el.querySelector('[data-wajib="' + c.dataset.dok + '"]').checked }); });
      ['judul', 'idPosisi', 'divisi', 'lokasi', 'kebutuhan', 'idBidang', 'batasAkhir', 'status', 'ringkasan', 'deskripsi', 'persyaratan', 'benefit', 'caption'].forEach(n => { if (v[n] !== undefined) form[n] = v[n]; });
      form.dokumen = dok;
      const fa = document.getElementById('fAi'); if (fa) Object.assign(ai, U.form(fa));
    }

    /* ---------- tab Lamaran & Verifikasi ---------- */
    function paneLamaran() {
      const opsiLk = [['', 'Semua lowongan']].concat(lk.length ? lk.map(l => [l.idLowongan, l.judul]) : Array.from(new Set(kd.map(p => p.idLowongan).filter(Boolean))).map(x => [x, x]));
      const saring = '<div id="saringL" class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Cari nama / nomor', input('cari', saringL.cari, 'search')) + field('Lowongan', select('idLowongan', opsiLk, saringL.idLowongan)) + field('Status alur', select('alur', [['', 'Semua']].concat(Aplikasi.awal.statusAlur.map(s => [s, s])), saringL.alur)) + '</div>';
      return (hasilVerif ? kartuHasilVerif() : '') + (detail ? kartuDetail() : '') + card(saring + '<div id="tabelL"></div>', 'Lamaran Masuk');
    }
    function barisLamaran() {
      const q = saringL.cari.toLowerCase();
      return kd.filter(p => (p.sumber !== 'Input HRD' || p.statusAlur === 'Menunggu Verifikasi' || p.statusAlur === 'Tidak Lolos Administrasi') && (!saringL.idLowongan || p.idLowongan === saringL.idLowongan) && (!saringL.alur || p.statusAlur === saringL.alur) && (!q || (p.nama + ' ' + p.noKandidat).toLowerCase().includes(q)))
        .sort((a, b) => (a.dibuatPada < b.dibuatPada ? 1 : -1));
    }
    function gambarTabelL() {
      const el = document.getElementById('tabelL');
      if (!el) return;
      const rows = barisLamaran();
      el.innerHTML = table(['Nomor', 'Nama', 'Lowongan / Posisi', 'Pendidikan · Domisili', 'Sumber', 'Masuk', 'Status', 'Aksi'], rows.slice(0, 200).map(p => ['<span class="font-mono text-mono-md whitespace-nowrap">' + E(p.noKandidat) + '</span>', E(p.nama), E(p.idLowongan ? judulLk(p.idLowongan) : p.posisi || '–'), E([p.pendidikan, p.domisili].filter(Boolean).join(' · ') || '–'), E(p.sumber), U.tgl(p.dibuatPada), U.badgeAlur(p.statusAlur) + (p.catatanVerifikasi ? '<span class="block font-body text-body-md ' + MUTED + ' mt-1 line-clamp-2">' + E(p.catatanVerifikasi) + '</span>' : ''),
        btn(p.statusAlur === 'Menunggu Verifikasi' && verif ? 'Periksa & Verifikasi' : 'Lihat Berkas', { jenis: p.statusAlur === 'Menunggu Verifikasi' && verif ? 'accent' : 'plain', ic: 'folder_open', act: 'lmBuka', arg: p.noKandidat })]), 'Tidak ada lamaran pada saringan ini.') +
        (rows.length > 200 ? alert('Menampilkan 200 dari ' + rows.length + ' lamaran. Persempit saringan.', NETRAL, 'info') : '');
    }
    function kartuDetail() {
      const p = detail.peserta, berkas = detail.berkas.filter(b => b.jenis === 'lampiran' || b.jenis === 'cv' || b.jenis === 'foto');
      const jenisNama = j => (Aplikasi.awal.dokumenJenis.find(x => x.jenis === j) || {}).label || j;
      const lk0 = lk.find(l => l.idLowongan === p.idLowongan), wajib = lk0 ? lk0.dokumen.filter(x => x.wajib).map(x => x.jenis) : [], ada = berkas.map(b => b.dok || b.jenis);
      const kurang = wajib.filter(j => !ada.includes(j));
      const data = [['Nomor registrasi', '<span class="font-mono">' + E(p.noKandidat) + '</span>'], ['Nama', E(p.nama)], ['NIK', '<span class="font-mono">' + E(p.nik || '–') + '</span>'], ['WhatsApp / HP', '<span class="font-mono">' + E(p.hp) + '</span>'], ['Email', '<span class="break-all">' + E(p.email || '–') + '</span>'],
        ['Pendidikan', E(p.pendidikan || '–')], ['Domisili', E(p.domisili || '–')], ['Pengalaman', '<span class="whitespace-pre-wrap">' + E(p.pengalaman || '–') + '</span>'], ['Lowongan / posisi', E(p.idLowongan ? judulLk(p.idLowongan) : '–') + ' · ' + E(p.posisi || '–')], ['Bidang soal', E(Aplikasi.namaBidang(p.idBidang))], ['Sumber', E(p.sumber)], ['Status', U.badgeAlur(p.statusAlur)]];
      const lamp = berkas.length ? berkas.map(b => '<div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded ' + LOW + '"><span class="font-body text-body-md min-w-0 break-words">' + icon(b.mime === 'application/pdf' ? 'picture_as_pdf' : 'image', 'align-middle') + ' ' + E(jenisNama(b.dok || b.jenis)) + ' · ' + E(b.nama || '') + ' · ' + U.ukuran(b.ukuran || 0) + '</span>' + btn('Lihat', { ic: 'visibility', act: 'lmBerkas', arg: b.id }) + '</div>').join('') : '<p class="font-body text-body-md ' + MUTED + '">Tidak ada lampiran.</p>';
      const bolehVerif = verif && (p.statusAlur === 'Menunggu Verifikasi' || p.statusAlur === 'Tidak Lolos Administrasi');
      return card('<div class="grid grid-cols-1 lg:grid-cols-2 gap-4"><div class="flex flex-col gap-1">' + data.map(x => '<div class="grid grid-cols-3 gap-2 py-1.5 border-b ' + LINE + '"><span class="font-label text-label-md ' + MUTED + '">' + x[0] + '</span><span class="col-span-2 font-body text-body-md min-w-0">' + x[1] + '</span></div>').join('') + '</div>' +
        '<div class="flex flex-col gap-2"><p class="font-label text-label-lg">Lampiran</p>' + lamp + (kurang.length ? alert('Lampiran wajib belum ada: ' + kurang.map(jenisNama).join(', ') + '.') : '') + '</div></div>' +
        (!p.idBidang ? alert('Bidang soal belum ditetapkan. Tetapkan dulu di menu Kandidat (Ubah) sebelum meloloskan, agar soal Interview Online sesuai posisi.') : '') +
        (bolehVerif ? '<div class="flex flex-col gap-3 pt-2 border-t ' + LINE + '">' + field('Catatan verifikasi', area('catatan', '', 2, 'id="catatanVerif" maxlength="500" placeholder="Wajib bila Tidak Lolos; opsional bila Lolos"')) +
          '<div class="flex flex-wrap justify-end gap-2">' + btn('Tutup', { act: 'lmTutup' }) + btn('Tidak Lolos Administrasi', { ic: 'block', act: 'lmTolak', arg: p.noKandidat }) + btn('Lolos Administrasi & Kirim Undangan Online', { jenis: 'primary', ic: 'how_to_reg', act: 'lmLolos', arg: p.noKandidat }) + '</div></div>' : '<div class="flex justify-end">' + btn('Tutup', { act: 'lmTutup' }) + '</div>'), 'Berkas Lamaran ' + E(p.noKandidat));
    }
    function kartuHasilVerif() {
      const r = hasilVerif;
      return card(alert('Lolos administrasi. Status kandidat kini <strong>Diundang Interview Online</strong>. Tautan pribadi berlaku sampai ' + U.tgl(r.undangan.berlakuSampai) + (r.emailTerkirim ? '; undangan juga sudah dikirim ke email kandidat.' : '; kandidat tidak punya email — kirim lewat WhatsApp.'), OK, 'check_circle') +
        '<div class="p-3 rounded ' + LOW + ' font-mono text-mono-sm whitespace-pre-wrap break-words">' + E(r.teks) + '</div><div class="flex flex-wrap gap-2">' + tombolWa(r.wa) + btn('Salin Pesan', { ic: 'content_copy', act: 'salinTeks', arg: 'verif' }) + btn('Tutup', { act: 'tutupHasil' }) + '</div>', 'Undangan Interview Online ' + E(r.noKandidat));
    }

    /* ---------- tab Jadwal Interview Offline ---------- */
    const slotById = id => slot.find(s => s.idSlot === id);
    const labelSlot = s => tglID(s.tanggal) + ' · ' + s.jamMulai + '–' + s.jamSelesai + ' WIB · ' + s.lokasi;
    function paneJadwal() {
      const form0 = aturSlot ? card(formSlotHtml(), formSlot && formSlot.idSlot ? 'Ubah Slot' : 'Tambah Slot Jadwal') : '';
      const tabel = card(table(['Tanggal', 'Jam', 'Lokasi', 'Terisi / Kuota', 'Status', 'Kandidat', 'Aksi'], slot.map(s => [tglID(s.tanggal), '<span class="font-mono whitespace-nowrap">' + E(s.jamMulai + '–' + s.jamSelesai) + '</span>', E(s.lokasi) + (s.catatan ? '<span class="block font-body text-body-md ' + MUTED + '">' + E(s.catatan) + '</span>' : ''),
        '<span class="font-mono">' + s.terisi + ' / ' + s.kuota + '</span>', badge(s.lewat ? 'Lewat' : !s.aktif ? 'Nonaktif' : s.terisi >= s.kuota ? 'Penuh' : 'Tersedia', s.lewat || !s.aktif ? NETRAL : s.terisi >= s.kuota ? WARN : OK),
        s.peserta.length ? s.peserta.map(x => '<span class="block font-body text-body-md">' + E(x.noKandidat) + ' · ' + E(x.nama) + '</span>').join('') : '–', aturSlot ? btn('Ubah', { ic: 'edit', act: 'slUbah', arg: s.idSlot }) : '–']), 'Belum ada slot. ' + (aturSlot ? 'Tambahkan slot agar kandidat bisa memilih jadwal.' : '')), 'Slot Interview Offline');
      const tunggu = kd.filter(p => p.statusAlur === 'Menunggu Pilih Jadwal Offline' || p.statusAlur === 'Terjadwal Interview Offline' || (p.statusAlur === 'Diundang Interview Online' && p.terkirim));
      const kandidat = lihatK ? card(table(['Nomor', 'Nama', 'Posisi', 'Status', 'Jadwal', 'Aksi'], tunggu.map(p => { const s = p.idSlot ? slotById(p.idSlot) : null; return ['<span class="font-mono">' + E(p.noKandidat) + '</span>', E(p.nama), E(p.posisi || '–'), U.badgeAlur(p.statusAlur) + (p.statusAlur === 'Menunggu Pilih Jadwal Offline' && p.jadwalSampai ? '<span class="block font-body text-body-md ' + MUTED + '">Tautan s.d. ' + U.tgl(p.jadwalSampai) + '</span>' : ''), s && p.statusAlur === 'Terjadwal Interview Offline' ? E(labelSlot(s)) : '–',
        undang ? '<div class="flex flex-wrap gap-1.5">' + btn('Kirim Tautan Pilih Jadwal', { ic: 'send', act: 'jdTawar', arg: p.noKandidat }) + btn('Tetapkan Slot', { ic: 'event_available', act: 'jdTetap', arg: p.noKandidat }) + (p.statusAlur === 'Terjadwal Interview Offline' ? btn('Batalkan Jadwal', { ic: 'event_busy', act: 'jdBatal', arg: p.noKandidat }) : '') + '</div>' : '–']; }), 'Belum ada kandidat yang selesai Interview Online.') +
        alert('Setelah kandidat mengirim Interview Online, sistem otomatis memberi tautan pilih jadwal (berlaku 7 hari) di layar terima kasih. Slot yang tampil: aktif, kuota tersisa, mulai lebih dari 2 jam lagi. Kandidat boleh mengganti jadwal sampai 24 jam sebelum interview.', NETRAL, 'info'), 'Kandidat & Jadwal') : '';
      return (hasilJadwal ? card('<div class="p-3 rounded ' + LOW + ' font-mono text-mono-sm whitespace-pre-wrap break-words">' + E(hasilJadwal.teks) + '</div><div class="flex flex-wrap gap-2">' + tombolWa(hasilJadwal.wa) + btn('Salin Pesan', { ic: 'content_copy', act: 'salinTeks', arg: 'jadwal' }) + btn('Tutup', { act: 'tutupJadwal' }) + '</div>', 'Tautan Pilih Jadwal (berlaku s.d. ' + U.tgl(hasilJadwal.sampai) + ')') : '') + form0 + tabel + kandidat;
    }
    function formSlotHtml() {
      const s = formSlot || { tanggal: besok(), jamMulai: '08:00', jamSelesai: '10:00', lokasi: '', kuota: 5, catatan: '', aktif: true };
      return '<div id="fSlot" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">' + field('Tanggal', input('tanggal', s.tanggal, 'date')) + field('Jam mulai', input('jamMulai', s.jamMulai, 'time')) + field('Jam selesai', input('jamSelesai', s.jamSelesai, 'time')) + field('Kuota kandidat', input('kuota', s.kuota, 'number', 'min="1" max="200"')) +
        '<div class="sm:col-span-2">' + field('Lokasi', input('lokasi', s.lokasi, 'text', 'maxlength="150" placeholder="Contoh: Kantor HRD Estate, Gedung A"')) + '</div><div class="sm:col-span-2">' + field('Catatan untuk kandidat', input('catatan', s.catatan, 'text', 'maxlength="300" placeholder="Contoh: bawa KTP asli & alat tulis"')) + '</div>' +
        '<label class="inline-flex items-center gap-2 min-h-[44px] font-label text-label-md"><input type="checkbox" name="aktif"' + (s.aktif === false ? '' : ' checked') + ' class="w-5 h-5 rounded text-forest-green">Aktif (bisa dipilih kandidat)</label></div>' +
        '<div class="flex flex-wrap justify-end gap-2">' + (formSlot && formSlot.idSlot ? btn('Batal', { act: 'slBatal' }) : '') + btn(formSlot && formSlot.idSlot ? 'Simpan Slot' : 'Tambah Slot', { jenis: 'primary', ic: 'save', act: 'slSimpan' }) + '</div>';
    }

    /* ---------- kerangka ---------- */
    function gambar(baca) {
      if (form && baca !== false) bacaFormLk();
      const item = [];
      if (lihatLk) item.push(['lowongan', 'Lowongan Kerja', paneLowongan()]);
      if (lihatK && (verif || lihatLk)) item.push(['lamaran', 'Lamaran & Verifikasi', paneLamaran()]);
      if (lihatSlot) item.push(['jadwal', 'Jadwal Interview Offline', paneJadwal()]);
      if (!item.length) return k.tampil(U.keadaan('Tidak ada akses', 'block', 'Peran Anda belum punya izin di menu ini.', ''));
      if (!item.some(x => x[0] === tab)) tab = item[0][0];
      k.tampil(U.tabs('lr', item, tab));
      k.isi.querySelectorAll('[data-tab^="lr:"]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab.split(':')[1]; }));
      const sl = document.getElementById('saringL');
      if (sl) sl.addEventListener('input', () => { saringL = U.form(sl); gambarTabelL(); });
      gambarTabelL();
      const fl = document.getElementById('fLk');
      if (fl) fl.querySelector('[name=idPosisi]').addEventListener('change', e => {
        const ps = posisiById(e.target.value), sb = fl.querySelector('[name=idBidang]');
        sb.disabled = !!(ps && ps.worker);
        if (ps && ps.worker) sb.value = Aplikasi.awal.bidangWorker; else if (ps && ps.idBidang) sb.value = ps.idBidang;
        if (ps && !fl.querySelector('[name=judul]').value) fl.querySelector('[name=judul]').value = ps.nama;
      });
    }
    const segarkan = async () => { await muat(); if (k.hidup()) gambar(); };
    const keAtas = () => window.scrollTo({ top: 0, behavior: 'smooth' });

    Object.assign(k.aksi, {
      segar: t => U.jalan(t, segarkan),
      salinTeks: (t, a) => U.salin(a === 'verif' ? hasilVerif.teks : hasilJadwal.teks),
      tutupHasil: () => { hasilVerif = null; gambar(); },
      tutupJadwal: () => { hasilJadwal = null; gambar(); },
      /* lowongan */
      lkBaru: () => { form = { status: 'Draf', kebutuhan: 1, batasAkhir: '', dokumen: [{ jenis: 'cv', wajib: true }, { jenis: 'ktp', wajib: true }] }; tab = 'lowongan'; gambar(false); keAtas(); },
      lkUbah: (t, id) => { form = JSON.parse(JSON.stringify(lk.find(l => l.idLowongan === id))); tab = 'lowongan'; gambar(false); keAtas(); },
      lkBatal: () => { form = null; gambar(); },
      lkAi: t => { bacaFormLk(); return U.jalan(t, async () => {
        if (!ai.posisi || !ai.divisi || !ai.lokasi) throw new Error('Isi posisi, divisi, dan lokasi pada panel Buat dengan AI.');
        const h = await api('lowongan.ai', { posisi: ai.posisi, divisi: ai.divisi, jumlah: Number(ai.jumlah) || 1, kualifikasi: ai.kualifikasi, lokasi: ai.lokasi, gaya: ai.gaya });
        Object.assign(form, h);
        const ps = posisi().find(x => x.nama === ai.posisi);
        if (ps) { form.idPosisi = ps.id; if (ps.worker) form.idBidang = Aplikasi.awal.bidangWorker; else if (ps.idBidang && !form.idBidang) form.idBidang = ps.idBidang; }
        form.divisi = ai.divisi; form.lokasi = ai.lokasi; form.kebutuhan = Number(ai.jumlah) || 1;
        gambar(false);
        U.toast('Draf AI diisikan. Periksa & edit, lalu Simpan Lowongan.');
      }); },
      lkSimpan: t => { bacaFormLk(); return U.jalan(t, async () => {
        const f = Object.assign({}, form), ps = posisiById(f.idPosisi);
        if (ps && ps.worker) f.idBidang = Aplikasi.awal.bidangWorker;
        f.kebutuhan = Number(f.kebutuhan);
        await api('lowongan.simpan', f);
        form = null; await segarkan();
      }, 'Lowongan disimpan.'); },
      lkHapus: async (t, id) => {
        const l = lk.find(x => x.idLowongan === id);
        if (!await U.dialog('Hapus lowongan?', '<p class="font-body text-body-md">' + E(l.judul) + ' akan dihapus permanen. Lowongan yang sudah punya pelamar tidak bisa dihapus.</p>', 'Hapus')) return;
        await U.jalan(t, async () => { await api('lowongan.hapus', { idLowongan: id }); await segarkan(); }, 'Lowongan dihapus.');
      },
      lkCaption: (t, id) => { const l = lk.find(x => x.idLowongan === id); U.salin((l.caption || l.ringkasan || l.judul) + '\n\nLamar di: ' + urlLamar(id)); },
      lkTautan: (t, id) => U.salin(urlLamar(id)),
      lkPelamar: (t, id) => { saringL = { idLowongan: id, alur: '', cari: '' }; tab = 'lamaran'; gambar(); },
      /* lamaran */
      lmBuka: (t, no) => U.jalan(t, async () => { detail = await api('kandidat.detail', { noKandidat: no }); hasilVerif = null; tab = 'lamaran'; gambar(); keAtas(); }),
      lmTutup: () => { detail = null; gambar(); },
      lmBerkas: (t, id) => U.jalan(t, async () => {
        const b = detail.berkas.find(x => x.id === id), r = await api('berkas.ambil', { noKandidat: detail.peserta.noKandidat, id });
        const blob = new Blob([Uint8Array.from(atob(r.data), c => c.charCodeAt(0))], { type: r.mime });
        if (/^image\//.test(r.mime)) await U.dialog(E(b.nama || 'Lampiran'), '<img src="data:' + E(r.mime) + ';base64,' + r.data + '" alt="Lampiran ' + E(b.nama || '') + '" class="w-full h-auto rounded border ' + LINE + '">', 'Tutup', true);
        else U.unduh((b.nama || 'lampiran') + (/\.pdf$/i.test(b.nama || '') ? '' : '.pdf'), blob);
      }),
      lmLolos: async (t, no) => {
        const catatan = (document.getElementById('catatanVerif') || {}).value || '';
        if (!await U.dialog('Loloskan administrasi?', '<p class="font-body text-body-md">Kandidat ' + E(no) + ' akan langsung menerima tautan Interview Online pribadi (sekali pakai, satu perangkat). Status menjadi <strong>Diundang Interview Online</strong>.</p>', 'Loloskan & Kirim')) return;
        await U.jalan(t, async () => { hasilVerif = await api('lamaran.verifikasi', { noKandidat: no, lolos: true, catatan }); detail = null; await muat(); gambar(); keAtas(); }, 'Undangan Interview Online terbit.');
      },
      lmTolak: async (t, no) => {
        const catatan = ((document.getElementById('catatanVerif') || {}).value || '').trim();
        if (!catatan) { U.toast('Tulis alasan tidak lolos pada Catatan verifikasi.', true); const c = document.getElementById('catatanVerif'); if (c) c.focus(); return; }
        if (!await U.dialog('Tandai tidak lolos administrasi?', '<p class="font-body text-body-md">Alasan: ' + E(catatan) + '</p><p class="font-body text-body-md">Status masih bisa diverifikasi ulang bila berkas dilengkapi.</p>', 'Tandai Tidak Lolos')) return;
        await U.jalan(t, async () => { await api('lamaran.verifikasi', { noKandidat: no, lolos: false, catatan }); detail = null; await segarkan(); }, 'Status: Tidak Lolos Administrasi.');
      },
      /* slot & jadwal */
      slUbah: (t, id) => { formSlot = Object.assign({}, slotById(id)); tab = 'jadwal'; gambar(); keAtas(); },
      slBatal: () => { formSlot = null; gambar(); },
      slSimpan: t => U.jalan(t, async () => {
        const f = U.form(document.getElementById('fSlot'));
        await api('slot.simpan', { idSlot: formSlot && formSlot.idSlot || '', tanggal: f.tanggal, jamMulai: f.jamMulai, jamSelesai: f.jamSelesai, lokasi: f.lokasi, kuota: Number(f.kuota), catatan: f.catatan, aktif: f.aktif });
        formSlot = null; await segarkan();
      }, 'Slot disimpan.'),
      jdTawar: async (t, no) => {
        const p = kd.find(x => x.noKandidat === no);
        if (p.statusAlur === 'Terjadwal Interview Offline' && !await U.dialog('Kirim ulang tautan pilih jadwal?', '<p class="font-body text-body-md">Jadwal ' + E(no) + ' saat ini dilepas dan kandidat memilih ulang lewat tautan baru. Tautan lama tidak berlaku.</p>', 'Kirim Tautan Baru')) return;
        await U.jalan(t, async () => { hasilJadwal = await api('jadwal.atur', { noKandidat: no, aksi: 'tawarkan' }); await muat(); gambar(); keAtas(); });
      },
      jdTetap: async (t, no) => {
        const ada = slot.filter(s => s.aktif && !s.lewat && (s.terisi < s.kuota || s.peserta.some(x => x.noKandidat === no)));
        if (!ada.length) return U.toast('Tidak ada slot tersedia. Tambahkan slot terlebih dahulu.', true);
        const r = await U.dialog('Tetapkan slot untuk ' + E(no), field('Slot', select('idSlot', ada.map(s => [s.idSlot, labelSlot(s) + ' (' + s.terisi + '/' + s.kuota + ')'])), 'Kandidat dijadwalkan langsung tanpa memilih sendiri.'), 'Tetapkan');
        if (r) await U.jalan(t, async () => { await api('jadwal.atur', { noKandidat: no, aksi: 'tetapkan', idSlot: r.idSlot }); await segarkan(); }, 'Jadwal ditetapkan.');
      },
      jdBatal: async (t, no) => {
        if (!await U.dialog('Batalkan jadwal ' + E(no) + '?', '<p class="font-body text-body-md">Kuota slot dikembalikan. Status menjadi Menunggu Pilih Jadwal Offline.</p>', 'Batalkan Jadwal')) return;
        await U.jalan(t, async () => { await api('jadwal.atur', { noKandidat: no, aksi: 'batal' }); await segarkan(); }, 'Jadwal dibatalkan.');
      }
    });
    gambar();
  };
})();
