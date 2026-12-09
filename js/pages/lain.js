/* Interview Kandidat v1.4 — arsip & riwayat, pengaturan */
(function () {
  const { E, btn, badge, badgeRek, badgeStatus, card, field, input, area, select, table, alert, bar, pct, ukuran, tgl, MUTED, LINE, OK, WARN, NETRAL } = U;

  const barDrive = j => j.drive ? bar('Pemakaian Drive akun pemilik', j.drive.terpakai / j.drive.batas, ukuran(j.drive.terpakai) + ' dari ' + ukuran(j.drive.batas), j.drive.terpakai / j.drive.batas > .85 ? 'bg-tangerine-accent' : 'bg-forest-green') + (j.drive.terpakai / j.drive.batas > .85 ? alert('Ruang Drive hampir penuh.') : '') : '';

  Halaman.arsip = async k => {
    const [dash, jt, log] = await Promise.all([api('dashboard.ringkasan'), api('berkas.jatuhTempo'), api('riwayat.daftar')]);
    if (!k.hidup()) return;
    const admin = Aplikasi.awal.user.role === 'Admin';
    k.kepala('Arsip & Riwayat', 'Hasil, berkas, dan catatan aktivitas.', btn('Ekspor Excel', { ic: 'download', act: 'excel' }));
    const hasil = card(field('Cari nomor kandidat', input('cari', '', 'search', 'id="cariArsip"')) + '<div id="tabelArsip"></div>', 'Arsip Hasil Kandidat');
    const berkas = card((jt.daftar.length ? alert(jt.daftar.length + ' kandidat memiliki berkas yang melewati masa simpan. Tinjau, lalu Admin menghapus dengan konfirmasi. Tidak ada penghapusan otomatis.') : alert('Tidak ada berkas yang jatuh tempo.', OK, 'check_circle')) +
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
    let [p, akun, jt] = await Promise.all([api('pengaturan.ambil'), api('user.daftar'), api('berkas.jatuhTempo')]);
    if (!k.hidup()) return;
    k.kepala('Pengaturan Sistem', 'Hanya Admin. Setiap perubahan dicatat.');
    let logo = p.set.kop.logo || '', tabAktif = tabAwal || 'akun';
    const saya = ((Sesi.baca() || {}).user || {}).email || '';   // akun sendiri: tombol Hapus nonaktif (server juga menolak)
    const simpanBtn = a => '<div class="flex justify-end">' + btn('Simpan Pengaturan', { jenis: 'primary', ic: 'save', act: a }) + '</div>';
    function gambar() {
      const s = p.set;
      const paneAkun = card(table(['Email Google', 'Nama', 'Peran', 'Status', 'Terakhir masuk', 'Aksi'], akun.map(u => ['<span class="break-all">' + E(u.email) + '</span>', E(u.nama), E(u.role), badge(u.aktif ? 'Aktif' : 'Nonaktif', u.aktif ? OK : NETRAL), tgl(u.terakhirMasuk), '<div class="flex flex-wrap gap-2">' + btn('Ubah', { ic: 'edit', act: 'akun', arg: u.email }) + btn('Hapus', { ic: 'delete', act: 'hapusAkun', arg: u.email, mati: u.email.toLowerCase() === saya, label: u.email.toLowerCase() === saya ? 'Akun Anda sendiri tidak bisa dihapus' : 'Hapus akun ' + u.nama }) + '</div>'])) + '<div class="flex justify-end">' + btn('Tambah Akun', { jenis: 'accent', ic: 'person_add', act: 'akun', arg: '' }) + '</div>', 'Akun Staf');
      const n = (name, v) => input(name, String(v), 'number');
      const paneNilai = card('<div id="fNilai" class="flex flex-col gap-3"><div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Bobot K3 (%)', n('k3', s.bobot.k3)) + field('Bobot Teknis (%)', n('teknis', s.bobot.teknis)) + field('Bobot Sikap (%)', n('sikap', s.bobot.sikap)) + '</div><p id="jumlah" class="font-label text-label-lg" aria-live="polite"></p><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Sangat Direkomendasikan, mulai (%)', n('sangat', s.batas.sangat)) + field('Direkomendasikan, mulai (%)', n('rekom', s.batas.rekom)) + field('Dipertimbangkan, mulai (%)', n('timbang', s.batas.timbang)) + field('Batas minimum aspek K3 (%), paling rendah 60', n('batasK3', s.batas.k3)) + field('Soal no. 1 menggugurkan bila nilai paling tinggi', select('q1', [[2, '2'], [3, '3'], [4, '4']], s.batas.q1)) + '</div></div>' + alert('Standar K3 tidak bisa diperlonggar. Perubahan tidak mengubah kandidat yang sudah diputuskan; kandidat lain dihitung ulang.', NETRAL, 'info') + simpanBtn('simpanNilai'), 'Bobot & Batas') +
        card('<div id="fGabung" class="flex flex-col gap-3"><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Bobot Interview Online (%)', n('online', s.gabungan.online)) + field('Bobot Interview Offline (%)', n('offline', s.gabungan.offline)) + '</div><p id="jumlahGabung" class="font-label text-label-lg" aria-live="polite"></p></div>' + alert('Nilai Akhir = (Nilai Online × Bobot Online) + (Nilai Offline × Bobot Offline). Setiap kandidat menempuh 2 tahap; tahap yang belum diikuti bernilai 0 (tidak dinormalisasi menjadi 100%). Contoh 50/50: Online 80% saja = 40,00% (Belum Lengkap); setelah Offline 90% = 85,00% (Lengkap 2 Tahap). Rentang rekomendasi memakai batas di atas. Nilai akhir kandidat yang sudah diputuskan dibekukan.', NETRAL, 'info') + simpanBtn('simpanGabung'), 'Bobot Nilai Akhir Akumulatif 2 Tahap');
      const paneTes = card('<div id="fTes" class="flex flex-col gap-3"><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Interval snapshot (detik)', n('snapshotDetik', s.tes.snapshotDetik)) + field('Maks rekaman per soal (menit)', n('rekamMenit', s.tes.rekamMenit)) + field('Transkripsi suara oleh AI', select('transkripsiAI', [['ya', 'Aktif'], ['tidak', 'Mati (HRD mendengar dan mengetik)']], s.tes.transkripsiAI ? 'ya' : 'tidak')) + field('Masa simpan berkas (tahun)', n('retensiTahun', s.tes.retensiTahun)) + '</div>' + field('Tata tertib (versi ' + s.tataTertib.versi + '), satu butir per baris', area('tataTertib', s.tataTertib.butir.join('\n'), 10), 'Menyimpan perubahan membuat versi baru.') + '</div>' + simpanBtn('simpanTes'), 'Tes & Tata Tertib');
      const paneKop = card('<div id="fKop" class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Nama perusahaan', input('nama', s.kop.nama)) + field('Telepon', input('telepon', s.kop.telepon, 'tel')) + field('Alamat', input('alamat', s.kop.alamat)) + field('Logo kop (opsional, diperkecil otomatis)', input('logo', '', 'file', 'accept="image/png,image/jpeg" id="fLogo"')) + '</div><img id="pratinjauLogo" src="' + E(logo || 'assets/logo.png') + '" alt="Logo kop" class="h-16 w-auto self-start bg-white p-1 rounded">' + (logo ? '<div>' + btn('Pakai Logo Bawaan', { ic: 'restart_alt', act: 'logoBawaan' }) + '</div>' : '') + simpanBtn('simpanKop'), 'Kop Surat');
      const pj = p.set.pejabat;
      const panePejabat = card('<div id="fPejabat" class="flex flex-col gap-4">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><p class="sm:col-span-2 font-label text-label-lg">Dibuat oleh</p>' + field('Jabatan', input('estateJabatan', pj.hrdEstate.jabatan, 'text', 'maxlength="80"')) + field('Nama lengkap pejabat', input('estateNama', pj.hrdEstate.nama, 'text', 'maxlength="100" placeholder="Kosongkan untuk (....................)"')) + '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><p class="sm:col-span-2 font-label text-label-lg">Diperiksa oleh</p>' + field('Jabatan', input('managerJabatan', pj.hrdManager.jabatan, 'text', 'maxlength="80"')) + field('Nama lengkap pejabat', input('managerNama', pj.hrdManager.nama, 'text', 'maxlength="100" placeholder="Kosongkan untuk (....................)"')) + '</div>' +
        '<div class="flex flex-col gap-3"><p class="font-label text-label-lg">Disetujui oleh — daftar Manager Divisi</p><div id="daftarMd" class="flex flex-col gap-3"></div><div>' + btn('Tambah Manager Divisi', { ic: 'person_add', act: 'tambahMd' }) + '</div></div></div>' +
        alert('Blok 3 kolom Laporan Final: Dibuat oleh (jabatan di atas) · Diperiksa oleh · Disetujui oleh (Manager Divisi). Blok 2 kolom Berita Acara: HRD Estate · HRD Manager. Nama yang diisi tercetak di bawah ruang tanda tangan sebagai ( Nama ); nama kosong tercetak (....................). Manager Divisi dipilih otomatis sesuai bidang kandidat dan bisa diganti saat mencetak.', NETRAL, 'info') + simpanBtn('simpanPejabat'), 'Pejabat Penanda Tangan');
      const st = p.status;
      const paneSys = card(table(['Komponen', 'Status'], [['Kunci Gemini (Script Properties)', badge(st.gemini ? 'Tersimpan' : 'Belum diisi', st.gemini ? OK : WARN)], ['Google Client ID (Script Properties)', badge(st.clientId ? 'Tersimpan' : 'Belum diisi', st.clientId ? OK : WARN)], ['Alamat frontend (FRONTEND_URL)', '<span class="break-all">' + E(st.frontendUrl || 'Belum diisi') + '</span>'], ['Model AI (GEMINI_MODEL)', '<span class="break-all">' + E(st.model) + '</span>']]) + alert('Data kandidat asli hanya boleh diproses dengan Gemini berbayar (penagihan aktif).', WARN) + barDrive(jt) + '<p class="font-body text-body-md ' + MUTED + '">Kunci rahasia tidak diisi dan tidak ditampilkan di aplikasi ini.</p>', 'Status Sistem & Penyimpanan');
      k.tampil(U.tabs('set', [['akun', 'Akun', paneAkun], ['nilai', 'Bobot & Batas', paneNilai], ['tes', 'Tes & Tata Tertib', paneTes], ['kop', 'Kop Surat', paneKop], ['ttd', 'Penanda Tangan', panePejabat], ['sys', 'Sistem', paneSys]], tabAktif));
      gambarMd();
      const jumlah = () => { const f = U.form(document.getElementById('fNilai')), t = Number(f.k3) + Number(f.teknis) + Number(f.sikap); document.getElementById('jumlah').textContent = 'Total bobot: ' + t + '%' + (t === 100 ? '' : ' — harus tepat 100% sebelum disimpan'); };
      document.getElementById('fNilai').addEventListener('input', jumlah); jumlah();
      const jumlahG = () => { const f = U.form(document.getElementById('fGabung')), t = Number(f.online) + Number(f.offline); document.getElementById('jumlahGabung').textContent = 'Total: ' + t + '%' + (t === 100 ? '' : ' — harus tepat 100% sebelum disimpan'); };
      document.getElementById('fGabung').addEventListener('input', jumlahG); jumlahG();
      document.getElementById('fLogo').addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        try { logo = await U.kompres(f, 360, 30000, 'image/png'); if (logo.length >= 45000) logo = await U.kompres(f, 240, 30000, 'image/jpeg'); document.getElementById('pratinjauLogo').src = logo; } catch (x) { U.toast(x.message, true); }
      });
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
    const simpan = (t, tabNama, data) => U.jalan(t, async () => { const r = await api('pengaturan.simpan', data); p.set = r.set; md = null; await Aplikasi.segarkanAwal(); tabAktif = tabNama; gambar(); }, 'Pengaturan disimpan.');
    Object.assign(k.aksi, {
      akun: async (t, email) => {
        const u = akun.find(x => x.email === email) || { email: '', nama: '', role: 'HRD', aktif: true };
        const r = await U.dialog(email ? 'Ubah Akun' : 'Tambah Akun', field('Email Google', input('email', u.email, 'email', email ? 'readonly' : '')) + field('Nama', input('nama', u.nama)) + field('Peran', select('role', ['Admin', 'HRD', 'Manajemen'], u.role)) + field('Status', select('aktif', [['ya', 'Aktif'], ['tidak', 'Nonaktif']], u.aktif ? 'ya' : 'tidak')), 'Simpan');
        if (r) await U.jalan(t, async () => { await api('user.simpan', { email: r.email, nama: r.nama, role: r.role, aktif: r.aktif === 'ya' }); akun = await api('user.daftar'); tabAktif = 'akun'; gambar(); }, 'Akun disimpan.');
      },
      hapusAkun: async (t, email) => {
        const u = akun.find(x => x.email === email);
        if (!u) return;
        const ya = await U.dialog('Hapus Akun Staf', '<p class="font-body text-body-md break-words">Hapus akun <strong>' + E(u.nama) + '</strong> (<span class="break-all">' + E(u.email) + '</span>)?</p><p class="font-body text-body-md">Akun ini langsung kehilangan akses. Riwayat penilaian, keputusan, tanda tangan, dan log miliknya tetap tersimpan.</p>', 'Hapus');
        if (ya) await U.jalan(t, async () => { await api('user.hapus', { email }); akun = await api('user.daftar'); await Aplikasi.segarkanAwal(); tabAktif = 'akun'; gambar(); }, 'Akun dihapus.');
      },
      simpanNilai: t => { const f = U.form(document.getElementById('fNilai')); simpan(t, 'nilai', { bobot: { k3: Number(f.k3), teknis: Number(f.teknis), sikap: Number(f.sikap) }, batas: { sangat: Number(f.sangat), rekom: Number(f.rekom), timbang: Number(f.timbang), k3: Number(f.batasK3), q1: Number(f.q1) } }); },
      simpanGabung: t => { const f = U.form(document.getElementById('fGabung')); simpan(t, 'nilai', { gabungan: { online: Number(f.online), offline: Number(f.offline) } }); },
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
      logoBawaan: () => { logo = ''; document.getElementById('pratinjauLogo').src = 'assets/logo.png'; U.toast('Tekan Simpan untuk menerapkan.'); }
    });
    gambar();
  };
})();
