/* Interview Kandidat v2.3 — arsip & riwayat, pengaturan (tab per izin, Hak Akses RBAC, Master Posisi) */
(function () {
  const { E, btn, badge, badgeRek, badgeStatus, card, field, input, area, select, table, alert, bar, pct, ukuran, tgl, MUTED, LINE, OK, WARN, NETRAL } = U;

  const barDrive = j => j.drive ? bar('Pemakaian Drive akun pemilik', j.drive.terpakai / j.drive.batas, ukuran(j.drive.terpakai) + ' dari ' + ukuran(j.drive.batas), j.drive.terpakai / j.drive.batas > .85 ? 'bg-tangerine-accent' : 'bg-forest-green') + (j.drive.terpakai / j.drive.batas > .85 ? alert('Ruang Drive hampir penuh.') : '') : '';

  Halaman.arsip = async k => {
    const [dash, jt, log] = await Promise.all([api('dashboard.ringkasan'), api('berkas.jatuhTempo'), api('riwayat.daftar')]);
    if (!k.hidup()) return;
    const admin = Aplikasi.bisa('sistem');
    k.kepala('Arsip & Riwayat', 'Hasil, berkas, dan catatan aktivitas.', btn('Ekspor Excel', { ic: 'download', act: 'excel' }));
    const hasil = card(field('Cari nomor kandidat', input('cari', '', 'search', 'id="cariArsip"')) + '<div id="tabelArsip"></div>', 'Arsip Hasil Kandidat');
    const berkas = card((jt.daftar.length ? alert(jt.daftar.length + ' kandidat memiliki berkas yang melewati masa simpan. Tinjau, lalu Super Admin menghapus dengan konfirmasi. Tidak ada penghapusan otomatis.') : alert('Tidak ada berkas yang jatuh tempo.', OK, 'check_circle')) +
      table(['Nomor', 'Jenis', 'Jumlah', 'Ukuran', 'Jatuh tempo'], jt.daftar.map(x => [E(x.noKandidat), E(x.jenis.join(', ')), x.jumlah, ukuran(x.ukuran), tgl(x.hapusSetelah)]), 'Daftar kosong.') +
      '<p class="font-body text-body-md ' + MUTED + '">Berkas aplikasi: ' + ukuran(jt.ukuranAplikasi) + '</p>' + barDrive(jt) +
      (admin ? '<div class="flex justify-end">' + btn('Tinjau &amp; Hapus Berkas Jatuh Tempo', { ic: 'delete', act: 'hapus', mati: !jt.daftar.length }) + '</div>' : ''), 'Berkas & Retensi');
    const riwayat = card('<div id="saringLog" class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Pengguna', select('pengguna', [['', 'Semua']].concat(Array.from(new Set(log.map(x => x.pengguna))).map(x => [x, x])))) + field('Dari', input('dari', '', 'date')) + field('Sampai', input('sampai', '', 'date')) + '</div><div id="tabelLog"></div>', 'Riwayat Aktivitas (300 terakhir)');
    k.tampil(U.tabs('ar', [['hasil', 'Arsip Hasil', hasil], ['berkas', 'Berkas & Retensi', berkas], ['log', 'Riwayat', riwayat]]));
    const gambarArsip = () => {
      const q = document.getElementById('cariArsip').value.toLowerCase();
      const rows = dash.baris.filter(r => (r.total !== null || r.gugur) && r.no.toLowerCase().includes(q)).reverse().slice(0, 100);
      document.getElementById('tabelArsip').innerHTML = table(['Nomor', 'Bidang', 'Status Tahap', 'Nilai Akhir', 'Rekomendasi', 'Keputusan', 'Aksi'], rows.map(r => [E(r.no), E(Aplikasi.pendek(r.idBidang)), TahapInterview.badgeKelengkapan(r.statusTahap, r.ketTahap), pct(r.total, 2), badgeRek(r.rekomendasi), badgeStatus(r.statusKeputusan), btn('Laporan Final', { ic: 'description', href: '#/dokumen/final:' + r.no })]), 'Belum ada hasil.');
    };
    const gambarLog = () => {
      const f = U.form(document.getElementById('saringLog'));
      const rows = log.filter(x => (!f.pengguna || x.pengguna === f.pengguna) && (!f.dari || U.keTanggalInput(x.waktu).slice(0, 10) >= f.dari) && (!f.sampai || U.keTanggalInput(x.waktu).slice(0, 10) <= f.sampai)).slice(0, 150);
      document.getElementById('tabelLog').innerHTML = table(['Waktu', 'Pengguna', 'Tindakan', 'Kandidat', 'Hasil'], rows.map(x => [tgl(x.waktu), '<span class="break-all">' + E(x.pengguna) + '</span>', E(x.aksi), E(x.noKandidat || '–'), badge(x.hasil, x.hasil === 'OK' ? OK : WARN)]), 'Tidak ada catatan.');
    };
    document.getElementById('cariArsip').addEventListener('input', gambarArsip);
    document.getElementById('saringLog').addEventListener('change', gambarLog);
    gambarArsip(); gambarLog();
    k.aksi.excel = () => eksporExcel(dash.baris);
    k.aksi.hapus = async t => {
      if (!await U.dialog('Hapus berkas ' + jt.daftar.length + ' kandidat?', '<p class="font-body text-body-md">' + jt.daftar.map(x => E(x.noKandidat) + ': ' + E(x.jenis.join(', '))).join('<br>') + '</p><p class="font-body text-body-md">Berkas dipindah ke Sampah Drive dan dicatat di riwayat. Nilai dan data kandidat tetap ada.</p>', 'Ya, Hapus')) return;
      await U.jalan(t, async () => { const r = await api('berkas.hapusJatuhTempo', { daftar: jt.daftar.map(x => x.noKandidat) }); U.toast(r.dihapus + ' berkas dihapus.'); Aplikasi.muatUlang(); });
    };
  };

  Halaman.pengaturan = async (k, tabAwal) => {
    const bisa = Aplikasi.bisa, bolehAkun = bisa('pengaturan.user'), bolehNilai = bisa('pengaturan.bobot'), bolehTtd = bisa('pengaturan.pejabat'), bolehPosisi = bisa('pengaturan.posisi'), bolehSistem = bisa('sistem');
    let [p, akun, jt] = await Promise.all([api('pengaturan.ambil'), bolehAkun ? api('user.daftar') : Promise.resolve([]), bolehSistem ? api('berkas.jatuhTempo') : Promise.resolve(null)]);
    if (!k.hidup()) return;
    k.kepala('Pengaturan Sistem', 'Tab yang tampil mengikuti izin peran Anda. Setiap perubahan dicatat.');
    let logo = p.set.kop.logo || '', tabAktif = tabAwal || '';
    const saya = ((Sesi.baca() || {}).user || {}).email || '';   // akun sendiri: tombol Hapus nonaktif (server juga menolak)
    const simpanBtn = a => '<div class="flex justify-end">' + btn('Simpan Pengaturan', { jenis: 'primary', ic: 'save', act: a }) + '</div>';
    function gambar() {
      const s = p.set;
      const paneAkun = card(table(['Email Google', 'Nama', 'Peran', 'Status', 'Terakhir masuk', 'Aksi'], akun.map(u => ['<span class="break-all">' + E(u.email) + '</span>', E(u.nama), E(u.role), badge(u.aktif ? 'Aktif' : 'Nonaktif', u.aktif ? OK : NETRAL), tgl(u.terakhirMasuk), '<div class="flex flex-wrap gap-2">' + btn('Ubah', { ic: 'edit', act: 'akun', arg: u.email }) + btn('Hapus', { ic: 'delete', act: 'hapusAkun', arg: u.email, mati: u.email.toLowerCase() === saya, label: u.email.toLowerCase() === saya ? 'Akun Anda sendiri tidak bisa dihapus' : 'Hapus akun ' + u.nama }) + '</div>'])) + '<div class="flex justify-end">' + btn('Tambah Akun', { jenis: 'accent', ic: 'person_add', act: 'akun', arg: '' }) + '</div>', 'Akun Staf');
      const n = (name, v) => input(name, String(v), 'number');
      const paneNilai = card('<div id="fNilai" class="flex flex-col gap-3"><div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Bobot K3 (%)', n('k3', s.bobot.k3)) + field('Bobot Teknis (%)', n('teknis', s.bobot.teknis)) + field('Bobot Sikap (%)', n('sikap', s.bobot.sikap)) + '</div><p id="jumlah" class="font-label text-label-lg" aria-live="polite"></p><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Sangat Direkomendasikan, mulai (%)', n('sangat', s.batas.sangat)) + field('Direkomendasikan, mulai (%)', n('rekom', s.batas.rekom)) + field('Dipertimbangkan, mulai (%)', n('timbang', s.batas.timbang)) + field('Batas minimum aspek K3 (%), paling rendah 60', n('batasK3', s.batas.k3)) + field('Soal no. 1 menggugurkan bila nilai paling tinggi', select('q1', [[2, '2'], [3, '3'], [4, '4']], s.batas.q1)) + '</div></div>' + alert('Standar K3 tidak bisa diperlonggar. Perubahan tidak mengubah kandidat yang sudah diputuskan; kandidat lain dihitung ulang.', NETRAL, 'info') + simpanBtn('simpanNilai'), 'Bobot & Batas') +
        card('<div id="fGabung" class="flex flex-col gap-3"><div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Bobot Interview Online (%)', n('online', s.gabungan.online)) + field('Bobot Wawancara Tertulis Massal (%)', n('tertulis', s.gabungan.tertulis || 0), 'Isi 0 bila tidak dipakai.') + field('Bobot Interview Offline / Tatap Muka (%)', n('offline', s.gabungan.offline), 'Boleh 0 bila tatap muka tidak wajib.') + '</div><p id="jumlahGabung" class="font-label text-label-lg" aria-live="polite"></p></div>' + alert('Nilai Akhir = (Nilai Online × Bobot Online) + (Nilai Offline × Bobot Offline). Setiap kandidat menempuh 2 tahap; tahap yang belum diikuti bernilai 0 (tidak dinormalisasi menjadi 100%). Contoh 50/50: Online 80% saja = 40,00% (Belum Lengkap); setelah Offline 90% = 85,00% (Lengkap 2 Tahap). Rentang rekomendasi memakai batas di atas. Nilai akhir kandidat yang sudah diputuskan dibekukan.<br>v2.1: Wawancara Tertulis Massal ikut dihitung bila bobotnya lebih dari 0, misalnya 40/20/40 atau 40/60/0. Tahap wajib = komponen yang bobotnya lebih dari 0.', NETRAL, 'info') + simpanBtn('simpanGabung'), 'Bobot Nilai Akhir Akumulatif ' + (Number(s.gabungan.tertulis) > 0 ? '3' : '2') + ' Tahap');
      const paneTes = card('<div id="fTes" class="flex flex-col gap-3"><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Interval snapshot (detik)', n('snapshotDetik', s.tes.snapshotDetik)) + field('Maks rekaman per soal (menit)', n('rekamMenit', s.tes.rekamMenit)) + field('Transkripsi jawaban lisan Interview Online oleh AI', select('transkripsiAI', [['ya', 'Aktif (langsung saat kandidat merekam)'], ['tidak', 'Mati (audio disimpan; HRD mendengar dan mengetik)']], s.tes.transkripsiAI ? 'ya' : 'tidak')) + field('Masa simpan berkas (tahun)', n('retensiTahun', s.tes.retensiTahun)) + '</div>' + field('Tata tertib (versi ' + s.tataTertib.versi + '), satu butir per baris', area('tataTertib', s.tataTertib.butir.join('\n'), 10), 'Menyimpan perubahan membuat versi baru.') + '</div>' + simpanBtn('simpanTes'), 'Tes & Tata Tertib');
      const paneKop = card('<div id="fKop" class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Nama perusahaan', input('nama', s.kop.nama)) + field('Telepon', input('telepon', s.kop.telepon, 'tel')) + field('Alamat', input('alamat', s.kop.alamat)) + field('Logo kop (opsional, diperkecil otomatis)', input('logo', '', 'file', 'accept="image/png,image/jpeg" id="fLogo"')) + '</div><img id="pratinjauLogo" src="' + E(logo || 'assets/logo.png') + '" alt="Logo kop" class="h-16 w-auto self-start bg-white p-1 rounded">' + (logo ? '<div>' + btn('Pakai Logo Bawaan', { ic: 'restart_alt', act: 'logoBawaan' }) + '</div>' : '') + simpanBtn('simpanKop'), 'Kop Surat');
      const pj = p.set.pejabat;
      const panePejabat = card('<div id="fPejabat" class="flex flex-col gap-4">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><p class="sm:col-span-2 font-label text-label-lg">Dibuat oleh</p>' + field('Jabatan', input('estateJabatan', pj.hrdEstate.jabatan, 'text', 'maxlength="80"')) + field('Nama lengkap pejabat', input('estateNama', pj.hrdEstate.nama, 'text', 'maxlength="100" placeholder="Kosongkan untuk (....................)"')) + '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><p class="sm:col-span-2 font-label text-label-lg">Diperiksa oleh</p>' + field('Jabatan', input('managerJabatan', pj.hrdManager.jabatan, 'text', 'maxlength="80"')) + field('Nama lengkap pejabat', input('managerNama', pj.hrdManager.nama, 'text', 'maxlength="100" placeholder="Kosongkan untuk (....................)"')) + '</div>' +
        '<div class="flex flex-col gap-3"><p class="font-label text-label-lg">Disetujui oleh — daftar Manager Divisi</p><div id="daftarMd" class="flex flex-col gap-3"></div><div>' + btn('Tambah Manager Divisi', { ic: 'person_add', act: 'tambahMd' }) + '</div></div></div>' +
        alert('Blok 3 kolom Laporan Final: Dibuat oleh (jabatan di atas) · Diperiksa oleh · Disetujui oleh (Manager Divisi). Blok 2 kolom Berita Acara: HRD Estate · HRD Manager. Nama yang diisi tercetak di bawah ruang tanda tangan sebagai ( Nama ); nama kosong tercetak (....................). Manager Divisi dipilih otomatis sesuai bidang kandidat dan bisa diganti saat mencetak.', NETRAL, 'info') + simpanBtn('simpanPejabat'), 'Pejabat Penanda Tangan');
      const st = p.status;
      const paneSys = !bolehSistem || !st ? '' : card(table(['Komponen', 'Status'], [['Kunci Gemini (Script Properties)', badge(st.gemini ? 'Tersimpan' : 'Belum diisi', st.gemini ? OK : WARN)], ['Google Client ID (Script Properties)', badge(st.clientId ? 'Tersimpan' : 'Belum diisi', st.clientId ? OK : WARN)], ['Alamat frontend (FRONTEND_URL)', '<span class="break-all">' + E(st.frontendUrl || 'Belum diisi') + '</span>'], ['Model AI (GEMINI_MODEL)', '<span class="break-all">' + E(st.model) + '</span>']]) + alert('Data kandidat asli hanya boleh diproses dengan Gemini berbayar (penagihan aktif).', WARN) + barDrive(jt) + '<p class="font-body text-body-md ' + MUTED + '">Kunci rahasia tidak diisi dan tidak ditampilkan di aplikasi ini.</p>', 'Status Sistem & Penyimpanan');
      const item = [];
      if (bolehAkun) item.push(['akun', 'Akun', paneAkun]);
      if (bolehSistem) item.push(['hak', 'Hak Akses', paneHak()]);
      if (bolehPosisi) item.push(['posisi', 'Master Posisi', panePosisi()]);
      if (bolehNilai) item.push(['nilai', 'Bobot & Batas', paneNilai], ['tes', 'Tes & Tata Tertib', paneTes], ['kop', 'Kop Surat', paneKop]);
      if (bolehTtd) item.push(['ttd', 'Penanda Tangan', panePejabat]);
      if (bolehSistem) item.push(['sys', 'Sistem', paneSys]);
      if (!item.length) return k.tampil(U.keadaan('Tidak ada pengaturan untuk peran Anda', 'block', 'Hubungi Super Admin bila perlu akses.', ''));
      if (!item.some(x => x[0] === tabAktif)) tabAktif = item[0][0];
      k.tampil(U.tabs('set', item, tabAktif));
      gambarMd(); gambarPosisi();
      const fN = document.getElementById('fNilai');
      if (fN) {
        const jumlah = () => { const f = U.form(fN), t = Number(f.k3) + Number(f.teknis) + Number(f.sikap); document.getElementById('jumlah').textContent = 'Total bobot: ' + t + '%' + (t === 100 ? '' : ' — harus tepat 100% sebelum disimpan'); };
        fN.addEventListener('input', jumlah); jumlah();
        const jumlahG = () => { const f = U.form(document.getElementById('fGabung')), t = Number(f.online) + Number(f.tertulis || 0) + Number(f.offline); document.getElementById('jumlahGabung').textContent = 'Total: ' + t + '%' + (t === 100 ? '' : ' — harus tepat 100% sebelum disimpan'); };
        document.getElementById('fGabung').addEventListener('input', jumlahG); jumlahG();
      }
      const fL = document.getElementById('fLogo');
      if (fL) fL.addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        try { logo = await U.kompres(f, 360, 30000, 'image/png'); if (logo.length >= 45000) logo = await U.kompres(f, 240, 30000, 'image/jpeg'); document.getElementById('pratinjauLogo').src = logo; } catch (x) { U.toast(x.message, true); }
      });
    }
    /* v2.0: matriks hak akses per peran (hanya Super Admin asli; Super Admin selalu memegang semua izin) */
    function paneHak() {
      const peran = Aplikasi.awal.peranDaftar.slice(1), hak = p.set.hakAkses || {}, izin = Aplikasi.awal.izinDaftar;
      const grup = Array.from(new Set(izin.map(x => x.grup)));
      return alert('Centang izin untuk tiap peran. <strong>Super Admin</strong> selalu memegang semua izin dan dapat mensimulasikan peran lain dari menu samping (Lihat sebagai). Perubahan berlaku pada panggilan berikutnya setiap pengguna; server selalu memeriksa ulang izin di setiap aksi.', NETRAL, 'admin_panel_settings') +
        '<div id="fHak" class="flex flex-col gap-4 lg:[&_table]:table-fixed lg:[&_th:first-child]:w-[26%]">' + grup.map(g => card(table(['Izin', 'Super Admin'].concat(peran), izin.filter(x => x.grup === g).map(x => ['<span class="font-label text-label-md">' + E(x.label) + '</span><span class="block font-mono text-mono-sm ' + MUTED + '">' + E(x.kunci) + '</span>', '<input type="checkbox" checked disabled aria-label="Super Admin: ' + E(x.label) + '" class="w-5 h-5 rounded text-forest-green">'].concat(peran.map(r => '<label class="inline-flex items-center min-h-[44px] min-w-[44px]"><input type="checkbox" data-hak="' + E(r) + '|' + E(x.kunci) + '"' + ((hak[r] || []).indexOf(x.kunci) >= 0 ? ' checked' : '') + ' aria-label="' + E(r) + ': ' + E(x.label) + '" class="w-5 h-5 rounded text-forest-green"></label>')))), g)).join('') + '</div>' + simpanBtn('simpanHak');
    }
    /* v2.0: master posisi (dropdown di lowongan & impor). Posisi Worker otomatis memakai bank soal Worker (bahasa sederhana). */
    const LEVEL = ['Operasional', 'Pengawas & Teknis', 'Staff & Manajemen'];
    let pos = null;
    const opsiBidangPos = () => [['', 'Dipilih saat kandidat dibuat']].concat(Aplikasi.awal.bidang.filter(b => b.aktif || b.id === Aplikasi.awal.bidangWorker).map(b => [b.id, b.nama]));
    function panePosisi() {
      return alert('Posisi dipakai sebagai dropdown di Lowongan, Lamaran, dan Impor Excel. Centang <strong>Worker</strong> untuk posisi level pekerja: bidang soal otomatis Worker (Umum) — soal online & offline berbahasa sederhana: K3/APD, kesiapan fisik & shift, disiplin & kejujuran, patuh mandor/SOP, kerja sama tim.', NETRAL, 'badge') +
        card('<div id="daftarPos" class="flex flex-col gap-3"></div><div class="flex flex-wrap justify-between gap-2">' + btn('Tambah Posisi', { ic: 'add', act: 'tambahPos' }) + btn('Simpan Master Posisi', { jenis: 'primary', ic: 'save', act: 'simpanPos' }) + '</div>', 'Master Posisi (' + (p.set.posisi || []).length + ')');
    }
    const bacaPos = () => Array.from(document.querySelectorAll('#daftarPos [data-pos]')).map(el => ({ id: el.dataset.pos, nama: el.querySelector('[data-f=nama]').value.trim(), level: el.querySelector('[data-f=level]').value, worker: el.querySelector('[data-f=worker]').checked, idBidang: el.querySelector('[data-f=bidang]').value }));
    function gambarPosisi() {
      const el = document.getElementById('daftarPos');
      if (!el) return;
      if (!pos) pos = JSON.parse(JSON.stringify(p.set.posisi || []));
      el.innerHTML = LEVEL.map(lv => {
        const isi = pos.map((x, i) => [x, i]).filter(([x]) => x.level === lv);
        return '<div class="flex flex-col gap-2"><p class="font-label text-label-lg">' + E(lv) + ' (' + isi.length + ')</p>' + (isi.length ? isi.map(([x, i]) => '<div data-pos="' + E(x.id) + '" class="p-3 rounded border ' + LINE + ' grid grid-cols-1 sm:grid-cols-12 gap-3 items-end min-w-0">' +
          '<div class="sm:col-span-4">' + field('Nama posisi', input('pos_nama_' + i, x.nama, 'text', 'data-f="nama" maxlength="80"')) + '</div><div class="sm:col-span-3">' + field('Level', select('pos_level_' + i, LEVEL, x.level, 'data-f="level"')) + '</div>' +
          '<div class="sm:col-span-3">' + field('Bidang soal', select('pos_bidang_' + i, opsiBidangPos(), x.worker ? Aplikasi.awal.bidangWorker : x.idBidang, 'data-f="bidang"' + (x.worker ? ' disabled' : ''))) + '</div>' +
          '<label class="sm:col-span-1 inline-flex items-center gap-2 min-h-[44px] font-label text-label-md"><input type="checkbox" data-f="worker"' + (x.worker ? ' checked' : '') + ' class="w-5 h-5 rounded text-forest-green">Worker</label>' +
          '<div class="sm:col-span-1">' + btn('', { ic: 'delete', act: 'hapusPos', arg: x.id, label: 'Hapus posisi ' + x.nama, mati: pos.length <= 1 }) + '</div></div>').join('') : '<p class="font-body text-body-md ' + MUTED + '">Belum ada posisi pada level ini.</p>') + '</div>';
      }).join('');
      el.onchange = e => {
        const w = e.target.closest('[data-f=worker]'), lv = e.target.closest('[data-f=level]');
        if (w) { const sel = w.closest('[data-pos]').querySelector('[data-f=bidang]'); sel.disabled = w.checked; if (w.checked) sel.value = Aplikasi.awal.bidangWorker; }
        if (lv) { pos = bacaPos(); gambarPosisi(); }
      };
    }
    /* v1.4: daftar Manager Divisi (bisa ditambah/diubah/dihapus); satu bidang hanya untuk satu divisi */
    let md = null;
    const bacaMd = () => Array.from(document.querySelectorAll('#daftarMd [data-md]')).map(el => ({
      id: el.dataset.md, divisi: el.querySelector('[data-f=divisi]').value.trim(), jabatan: el.querySelector('[data-f=jabatan]').value.trim(), nama: el.querySelector('[data-f=nama]').value.trim(),
      bidang: Array.from(el.querySelectorAll('[data-bidang]:checked')).map(c => c.dataset.bidang)
    }));
    function gambarMd() {
      const el = document.getElementById('daftarMd');
      if (!el) return;
      if (!md) md = JSON.parse(JSON.stringify(p.set.pejabat.managerDivisi));
      el.innerHTML = md.map((m, i) => '<div data-md="' + E(m.id) + '" class="p-3 rounded border ' + LINE + ' flex flex-col gap-3 min-w-0"><div class="flex flex-wrap items-center justify-between gap-2"><span class="font-label text-label-md">Manager Divisi ' + (i + 1) + '</span>' + btn('Hapus', { ic: 'delete', act: 'hapusMd', arg: m.id, mati: md.length <= 1, label: md.length <= 1 ? 'Minimal satu Manager Divisi' : 'Hapus Manager Divisi ' + (i + 1) }) + '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Divisi / departemen', input('md_divisi_' + i, m.divisi, 'text', 'data-f="divisi" maxlength="60"')) + field('Jabatan', input('md_jabatan_' + i, m.jabatan, 'text', 'data-f="jabatan" maxlength="80"')) + field('Nama lengkap pejabat', input('md_nama_' + i, m.nama, 'text', 'data-f="nama" maxlength="100" placeholder="Kosongkan untuk (....................)"')) + '</div>' +
        '<fieldset class="flex flex-col gap-1.5 min-w-0"><legend class="font-label text-label-md">Bidang kandidat yang otomatis memakai pejabat ini</legend><div class="flex flex-wrap gap-x-4 gap-y-1">' + Aplikasi.awal.bidang.map(b => '<label class="inline-flex items-center gap-2 min-h-[44px] font-body text-body-md"><input type="checkbox" data-bidang="' + E(b.id) + '"' + (m.bidang.indexOf(b.id) >= 0 ? ' checked' : '') + ' class="w-5 h-5 rounded text-forest-green">' + E(b.pendek || b.nama) + '</label>').join('') + '</div></fieldset></div>').join('');
    }
    const simpan = (t, tabNama, data) => U.jalan(t, async () => { const r = await api('pengaturan.simpan', data); p.set = r.set; md = null; pos = null; await Aplikasi.segarkanAwal(); tabAktif = tabNama; gambar(); }, 'Pengaturan disimpan.');
    Object.assign(k.aksi, {
      akun: async (t, email) => {
        const u = akun.find(x => x.email === email) || { email: '', nama: '', role: 'HRD Estate', aktif: true };
        const peran = Aplikasi.awal.peranDaftar.filter(x => x !== 'Super Admin' || bolehSistem || u.role === 'Super Admin');
        const r = await U.dialog(email ? 'Ubah Akun' : 'Tambah Akun', field('Email Google', input('email', u.email, 'email', email ? 'readonly' : '')) + field('Nama', input('nama', u.nama)) + field('Peran', select('role', peran, u.role), bolehSistem ? 'Izin tiap peran diatur di tab Hak Akses.' : 'Hanya Super Admin yang dapat memberi atau mengubah peran Super Admin.') + field('Status', select('aktif', [['ya', 'Aktif'], ['tidak', 'Nonaktif']], u.aktif ? 'ya' : 'tidak')), 'Simpan');
        if (r) await U.jalan(t, async () => { await api('user.simpan', { email: r.email, nama: r.nama, role: r.role, aktif: r.aktif === 'ya' }); akun = await api('user.daftar'); tabAktif = 'akun'; gambar(); }, 'Akun disimpan.');
      },
      hapusAkun: async (t, email) => {
        const u = akun.find(x => x.email === email);
        if (!u) return;
        const ya = await U.dialog('Hapus Akun Staf', '<p class="font-body text-body-md break-words">Hapus akun <strong>' + E(u.nama) + '</strong> (<span class="break-all">' + E(u.email) + '</span>)?</p><p class="font-body text-body-md">Akun ini langsung kehilangan akses. Riwayat penilaian, keputusan, tanda tangan, dan log miliknya tetap tersimpan.</p>', 'Hapus');
        if (ya) await U.jalan(t, async () => { await api('user.hapus', { email }); akun = await api('user.daftar'); await Aplikasi.segarkanAwal(); tabAktif = 'akun'; gambar(); }, 'Akun dihapus.');
      },
      simpanNilai: t => { const f = U.form(document.getElementById('fNilai')); simpan(t, 'nilai', { bobot: { k3: Number(f.k3), teknis: Number(f.teknis), sikap: Number(f.sikap) }, batas: { sangat: Number(f.sangat), rekom: Number(f.rekom), timbang: Number(f.timbang), k3: Number(f.batasK3), q1: Number(f.q1) } }); },
      simpanGabung: t => { const f = U.form(document.getElementById('fGabung')); simpan(t, 'nilai', { gabungan: { online: Number(f.online), tertulis: Number(f.tertulis || 0), offline: Number(f.offline) } }); },
      simpanTes: t => { const f = U.form(document.getElementById('fTes')); simpan(t, 'tes', { tes: { snapshotDetik: Number(f.snapshotDetik), rekamMenit: Number(f.rekamMenit), transkripsiAI: f.transkripsiAI === 'ya', retensiTahun: Number(f.retensiTahun) }, tataTertib: f.tataTertib.split('\n').map(x => x.trim()).filter(Boolean) }); },
      simpanKop: t => { const f = U.form(document.getElementById('fKop')); simpan(t, 'kop', { kop: { nama: f.nama, telepon: f.telepon, alamat: f.alamat, logo } }); },
      tambahMd: () => { md = bacaMd(); md.push({ id: 'md-baru-' + Date.now().toString(36), divisi: '', jabatan: 'Manager Divisi', nama: '', bidang: [] }); gambarMd(); const x = document.querySelectorAll('#daftarMd [data-f=divisi]'); if (x.length) x[x.length - 1].focus(); },
      hapusMd: (t, id) => { md = bacaMd().filter(m => m.id !== id); gambarMd(); },
      simpanPejabat: t => {
        const f = U.form(document.getElementById('fPejabat')), daftar = bacaMd();
        const kosong = daftar.findIndex(m => !m.divisi);
        if (!f.estateJabatan.trim() || !f.managerJabatan.trim()) return U.toast('Jabatan pejabat wajib diisi.', true);
        if (kosong >= 0) return U.toast('Isi nama divisi Manager Divisi ' + (kosong + 1) + '.', true);
        const dobel = daftar.flatMap(m => m.bidang).filter((b, i, a) => a.indexOf(b) !== i);
        if (dobel.length) return U.toast('Bidang ' + Aplikasi.namaBidang(dobel[0]) + ' dipilih di lebih dari satu divisi.', true);
        simpan(t, 'ttd', { pejabat: { hrdEstate: { jabatan: f.estateJabatan, nama: f.estateNama }, hrdManager: { jabatan: f.managerJabatan, nama: f.managerNama }, managerDivisi: daftar } });
      },
      simpanHak: t => {
        const hak = {};
        Aplikasi.awal.peranDaftar.slice(1).forEach(x => { hak[x] = []; });
        document.querySelectorAll('#fHak [data-hak]').forEach(c => { if (c.checked) { const [r, kunci] = c.dataset.hak.split('|'); hak[r].push(kunci); } });
        simpan(t, 'hak', { hakAkses: hak });
      },
      tambahPos: () => { pos = bacaPos(); pos.push({ id: 'ps-baru-' + Date.now().toString(36), nama: '', level: 'Operasional', worker: false, idBidang: '' }); gambarPosisi(); const x = document.querySelectorAll('#daftarPos [data-f=nama]'); const kosong = Array.from(x).find(i => !i.value); if (kosong) kosong.focus(); },
      hapusPos: (t, id) => { pos = bacaPos().filter(x => x.id !== id); gambarPosisi(); },
      simpanPos: t => {
        const daftar = bacaPos(), kosong = daftar.findIndex(x => !x.nama);
        if (kosong >= 0) return U.toast('Nama posisi ke-' + (kosong + 1) + ' masih kosong.', true);
        const dobel = daftar.map(x => x.nama.toLowerCase()).find((n, i, a) => a.indexOf(n) !== i);
        if (dobel) return U.toast('Posisi "' + dobel + '" tercantum lebih dari sekali.', true);
        simpan(t, 'posisi', { posisi: daftar.map(x => ({ id: /^ps-[a-z0-9-]{1,40}$/.test(x.id) ? x.id : '', nama: x.nama, level: x.level, worker: x.worker, idBidang: x.worker ? Aplikasi.awal.bidangWorker : x.idBidang })) });
      },
      logoBawaan: () => { logo = ''; document.getElementById('pratinjauLogo').src = 'assets/logo.png'; U.toast('Tekan Simpan untuk menerapkan.'); }
    });
    gambar();
  };
})();
