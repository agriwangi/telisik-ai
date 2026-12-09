/* Interview Kandidat v1.3 — kandidat, jadwal, undangan massal, WhatsApp, bank soal, bidang baru AI */
(function () {
  const { E, btn, badge, card, field, input, area, select, table, alert, CARD, LINE, MUTED, OK, WARN, NETRAL } = U;
  const PROSES = ['Terdaftar', 'Diundang', 'Sedang Tes', 'Menunggu Tanda Tangan', 'Lembar Diunggah', 'Terkirim', 'Dinilai', 'Diputuskan'];
  const opsiBidang = kosong => [['', kosong]].concat(Aplikasi.awal.bidang.filter(b => b.aktif).map(b => [b.id, b.nama]));

  const pesanWa = u => 'Halo ' + u.nama + ', ini tautan tes interview PT. Agri Wangi Sentosa. Berlaku ' + U.tgl(u.berlakuMulai) + ' sampai ' + U.tgl(u.berlakuSampai) + '. Buka di Chrome atau Safari, jangan diteruskan ke orang lain: ' + u.tautan;
  const urlWa = u => 'https://wa.me/' + u.hp.replace(/^0/, '62') + '?text=' + encodeURIComponent(pesanWa(u));
  const tombolWa = u => '<a href="' + E(urlWa(u)) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-lg ' + U.BTN.primary + '">' + U.icon('chat', 'text-title-md') + '<span>WhatsApp</span></a>';
  const tabelTautan = daftar => card(table(['Nomor', 'Nama', 'Tautan', 'Berlaku sampai', 'Kirim'], daftar.map(u => [E(u.noKandidat), E(u.nama), '<span class="font-mono text-mono-sm break-all">' + E(u.tautan) + '</span>', U.tgl(u.berlakuSampai), tombolWa(u)])) +
    '<div class="flex flex-wrap gap-2">' + btn('Salin Semua Tautan', { ic: 'content_copy', act: 'salinSemua' }) + btn('Unduh Daftar', { ic: 'download', act: 'unduhTautan' }) + '</div><p class="font-body text-body-md ' + MUTED + '">Tautan lengkap hanya tampil sekarang; server menyimpan sidiknya saja. Satu kali kirim jawaban, satu perangkat aktif.</p>', 'Tautan yang Dibuat');

  Halaman.kandidat = async (k, argTab) => {
    let daftar = await api('kandidat.daftar');
    if (!k.hidup()) return;
    const ubah = Aplikasi.bisaUbah();
    let tautan = [], halaman = 1, sedangUbah = null;
    k.kepala('Kandidat & Undangan', 'Kelola kandidat, jadwal, dan tautan tes. Data identitas tidak dikirim ke AI.', btn('Muat Ulang', { ic: 'refresh', act: 'segar' }));

    const formKandidat = p => '<div id="formK" class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      field('Nama', input('nama', p.nama, 'text', 'maxlength="100"')) + field('Nomor HP (WhatsApp)', input('hp', p.hp, 'tel', 'placeholder="08..."')) + field('Email (opsional)', input('email', p.email, 'email')) +
      field('Jenis', select('jenis', ['Pelamar baru', 'Promosi', 'Mutasi'], p.jenis)) + field('Bidang', select('idBidang', opsiBidang('Dipilih kandidat'), p.idBidang), 'Bila ditetapkan di sini, kandidat tidak bisa mengubahnya.') + field('Posisi', input('posisi', p.posisi)) +
      field('Jadwal tes', input('jadwal', U.keTanggalInput(p.jadwal), 'datetime-local')) + field('Pewawancara', select('pewawancara', [''].concat(Aplikasi.awal.hrd), p.pewawancara)) + field('Metode interview', select('metodeInterview', MetodeInterview.METODE, p.metodeInterview || 'Online'), 'Online = tes 10 soal; Offline = tatap muka; Hybrid = keduanya.') + field('Cara tes tahap online', select('metode', [['Online', 'Online (tautan)'], ['Kertas', 'Kertas (dipindai)']], p.metode)) +
      field('CV (PDF/JPG/PNG, maks 5 MB, opsional)', input('cv', '', 'file', 'accept=".pdf,image/jpeg,image/png,image/webp"')) + field('Pas foto (opsional)', input('foto', '', 'file', 'accept="image/*"')) + '</div>' +
      '<p class="font-body text-body-md ' + MUTED + '">Nomor kandidat dibuat otomatis.</p><div class="flex flex-wrap justify-end gap-2">' + (p.noKandidat ? btn('Batal Ubah', { act: 'batalUbah' }) : '') + btn('Simpan Kandidat', { jenis: 'primary', ic: 'save', act: 'simpanK' }) + '</div>';

    function kerangka(tabAktif) {
      const daftarPane = card('<div id="saring" class="grid grid-cols-1 sm:grid-cols-3 gap-3">' + field('Cari nama / nomor', input('cari', '', 'search')) + field('Bidang', select('bidang', [['', 'Semua bidang']].concat(Aplikasi.awal.bidang.map(b => [b.id, b.nama])))) + field('Status proses', select('status', [['', 'Semua']].concat(PROSES.map(s => [s, s])))) + '</div><div id="tabelK"></div>');
      const item = [['daftar', 'Daftar Kandidat', daftarPane + '<div id="hasilSatu"></div>']];
      if (ubah) {
        item.push(['tambah', sedangUbah ? 'Ubah Kandidat' : 'Tambah Kandidat', card(formKandidat(sedangUbah || {}), sedangUbah ? 'Ubah ' + E(sedangUbah.noKandidat) : 'Tambah Kandidat')]);
        item.push(['massal', 'Undangan Massal', card('<div id="formM" class="flex flex-col gap-3"><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Jadwal tes', input('jadwal', '', 'datetime-local')) + field('Bidang', select('idBidang', opsiBidang('Dipilih kandidat'))) + field('Metode interview', select('metodeInterview', MetodeInterview.METODE.filter(m => m[0] !== 'Offline'), 'Online'), 'Tautan tes hanya untuk Online/Hybrid. Kandidat Offline ditambahkan lewat Tambah Kandidat.') + '</div>' +
          field('Tempel nama dan nomor HP dari spreadsheet', area('teks', '', 6, 'placeholder="Nama[TAB]Nomor HP — satu orang per baris (maks 60)"')) + field('Atau tautan Google Sheets (kolom Nama dan HP)', input('url', '', 'url')) + '</div>' +
          '<div class="flex flex-wrap gap-2">' + btn('Impor dari Google Sheets', { ic: 'table', act: 'impor' }) + btn('Pratinjau', { ic: 'preview', act: 'pratinjau' }) + '</div><div id="pratinjau"></div>', 'Generate Link Undangan Massal') + '<div id="hasilMassal"></div>']);
      }
      k.tampil(U.tabs('kd', item, tabAktif));
      document.getElementById('saring').addEventListener('input', () => { halaman = 1; gambarTabel(); });
      const m = document.getElementById('formM');
      if (m) m.querySelector('[name=teks]').addEventListener('input', () => { document.getElementById('pratinjau').innerHTML = ''; });
      gambarTabel();
    }
    function gambarTabel() {
      const f = U.form(document.getElementById('saring')), q = f.cari.toLowerCase();
      const cocok = daftar.filter(p => (!q || (p.nama + ' ' + p.noKandidat).toLowerCase().includes(q)) && (!f.bidang || p.idBidang === f.bidang) && (!f.status || p.statusProses === f.status));
      const jml = Math.max(1, Math.ceil(cocok.length / 20)); halaman = Math.min(halaman, jml);
      document.getElementById('tabelK').innerHTML = table(['Nomor', 'Nama', 'Bidang', 'Jadwal tes', 'Metode & tahap', 'Status', 'Aksi'], cocok.slice((halaman - 1) * 20, halaman * 20).map(p => ['<span class="font-mono text-mono-md whitespace-nowrap">' + E(p.noKandidat) + '</span>', E(p.nama), E(Aplikasi.pendek(p.idBidang)), U.tgl(p.jadwal),
        '<div class="flex flex-wrap gap-1">' + badge(p.metodeInterview, NETRAL) + (p.metodeInterview !== 'Offline' ? MetodeInterview.badgeTahap('Online', p.statusOnline) : '') + (p.metodeInterview !== 'Online' ? MetodeInterview.badgeTahap('Offline', p.statusOffline) : '') + '</div>',
        badge(p.dibatalkan ? 'Tautan dibatalkan' : p.statusProses, p.terkirim ? OK : (p.dibatalkan ? WARN : NETRAL)),
        '<div class="flex flex-wrap gap-1.5">' + (p.metodeInterview !== 'Offline' ? btn('Penilaian', { ic: 'fact_check', href: '#/penilaian/' + p.noKandidat }) : '') + (p.metodeInterview !== 'Online' ? btn('Interview Offline', { ic: 'record_voice_over', href: '#/wawancara/' + p.noKandidat }) : '') + (ubah ? btn('Ubah', { ic: 'edit', act: 'ubahK', arg: p.noKandidat }) + (p.terkirim || p.metodeInterview === 'Offline' ? '' : btn(p.berlakuSampai ? 'Terbitkan ulang' : 'Buat Tautan', { ic: 'add_link', act: 'terbit', arg: p.noKandidat }) + (p.berlakuSampai && !p.dibatalkan ? btn('Batalkan', { ic: 'link_off', act: 'batalkan', arg: p.noKandidat }) : '')) : '') + '</div>']), 'Belum ada kandidat.') +
        (jml > 1 ? '<div class="flex flex-wrap items-center justify-between gap-2"><span class="font-body text-body-md ' + MUTED + '">Halaman ' + halaman + ' dari ' + jml + '</span><div class="flex gap-2">' + btn('Sebelumnya', { act: 'hal', arg: -1, mati: halaman <= 1 }) + btn('Berikutnya', { act: 'hal', arg: 1, mati: halaman >= jml }) + '</div></div>' : '');
    }
    const segarkan = async () => { daftar = await api('kandidat.daftar'); if (k.hidup()) gambarTabel(); };
    const barisTempel = () => U.form(document.getElementById('formM')).teks.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(s => { const p = s.split(/\t|;|,/); return { nama: (p[0] || '').trim(), hp: (p.slice(1).find(x => x.trim()) || '').trim() }; });
    const periksa = rows => {
      const lihat = {};
      return rows.map((r, i) => {
        const hp = r.hp.replace(/[^\d+]/g, '').replace(/^\+?62/, '0').replace(/^8/, '08');
        let a = !r.nama ? 'Nama kosong' : !/^0\d{8,13}$/.test(hp) ? 'Nomor HP tidak valid' : lihat[hp] ? 'Duplikat baris ' + lihat[hp] : daftar.some(p => p.hp === hp && !p.terkirim && !p.dibatalkan) ? 'Nomor HP sudah terdaftar' : '';
        if (!a) lihat[hp] = i + 1;
        return Object.assign({ alasan: a }, r);
      });
    };
    Object.assign(k.aksi, {
      segar: t => U.jalan(t, segarkan),
      hal: (t, a) => { halaman += Number(a); gambarTabel(); },
      batalUbah: () => { sedangUbah = null; kerangka('daftar'); },
      ubahK: async (t, no) => { sedangUbah = daftar.find(p => p.noKandidat === no); kerangka('tambah'); },
      simpanK: t => U.jalan(t, async () => {
        const el = document.getElementById('formK'), f = U.form(el);
        const berkas = [];
        for (const jenis of ['cv', 'foto']) {
          const file = el.querySelector('[name=' + jenis + ']').files[0];
          if (!file) continue;
          if (file.type === 'application/pdf') { if (file.size > 5 * 1048576) throw new Error('PDF maksimal 5 MB.'); berkas.push({ jenis, mime: file.type, data: await U.b64(file) }); }
          else berkas.push({ jenis, mime: 'image/jpeg', data: (await U.kompres(file, 1600, 1.8 * 1048576)).split(',')[1] });
        }
        f.jadwal = U.dariTanggalInput(f.jadwal); delete f.cv; delete f.foto;
        if (sedangUbah) f.noKandidat = sedangUbah.noKandidat;
        const r = await api('kandidat.simpan', f);
        for (const b of berkas) await api('berkas.unggah', Object.assign({ noKandidat: r.noKandidat }, b));
        sedangUbah = null; daftar = await api('kandidat.daftar'); kerangka('daftar');
        U.toast('Tersimpan: ' + r.noKandidat);
      }),
      terbit: async (t, no) => {
        const p = daftar.find(x => x.noKandidat === no);
        if (p.berlakuSampai && !await U.dialog('Terbitkan tautan baru?', '<p class="font-body text-body-md">Tautan lama ' + E(no) + ' tidak berlaku lagi.</p>', 'Terbitkan')) return;
        await U.jalan(t, async () => {
          const u = await api('undangan.buat', { noKandidat: no });
          tautan = [u]; await segarkan();
          document.getElementById('hasilSatu').innerHTML = tabelTautan(tautan);
          document.getElementById('hasilSatu').scrollIntoView({ behavior: 'smooth' });
        });
      },
      batalkan: async (t, no) => {
        if (!await U.dialog('Batalkan tautan?', '<p class="font-body text-body-md">Kandidat ' + E(no) + ' tidak bisa membuka tautan itu lagi.</p>', 'Batalkan Tautan')) return;
        await U.jalan(t, async () => { await api('undangan.batalkan', { noKandidat: no }); await segarkan(); }, 'Tautan dibatalkan.');
      },
      impor: t => U.jalan(t, async () => {
        const r = await api('kandidat.imporSheet', { url: U.form(document.getElementById('formM')).url });
        document.querySelector('#formM [name=teks]').value = r.baris.map(b => b.nama + '\t' + b.hp).join('\n');
        k.aksi.pratinjau();
      }),
      pratinjau: () => {
        const rows = periksa(barisTempel()), siap = rows.filter(r => !r.alasan).length;
        document.getElementById('pratinjau').innerHTML = !rows.length ? alert('Belum ada baris.') :
          table(['Baris', 'Nama', 'Nomor HP', 'Pemeriksaan'], rows.map((r, i) => ({ kelas: r.alasan ? 'bg-warning-container/30' : '', sel: [i + 1, E(r.nama), E(r.hp), badge(r.alasan || 'Siap', r.alasan ? WARN : OK)] }))) +
          alert(rows.length + ' baris terbaca: ' + siap + ' siap, ' + (rows.length - siap) + ' perlu diperbaiki. Tidak ada baris yang dibuang diam-diam.' + (rows.length > 60 ? ' Maksimal 60 baris sekali buat.' : '')) +
          '<div class="flex justify-end">' + btn('Buat ' + siap + ' Tautan Undangan', { jenis: 'accent', ic: 'add_link', act: 'buatMassal', mati: !siap || rows.length > 60 }) + '</div>';
      },
      buatMassal: t => U.jalan(t, async () => {
        const f = U.form(document.getElementById('formM'));
        const r = await api('undangan.massal', { jadwal: U.dariTanggalInput(f.jadwal), idBidang: f.idBidang, metodeInterview: f.metodeInterview, baris: barisTempel() });
        tautan = r.dibuat;
        document.querySelector('#formM [name=teks]').value = r.ditolak.map(x => x.nama + '\t' + x.hp).join('\n');
        document.getElementById('pratinjau').innerHTML = r.ditolak.length ? alert(r.ditolak.length + ' baris belum dibuat: ' + r.ditolak.map(x => E(x.nama || '(tanpa nama)') + ' — ' + E(x.alasan)).join('; ') + '. Baris itu tetap ada di kotak untuk diperbaiki.') : '';
        document.getElementById('hasilMassal').innerHTML = tabelTautan(tautan);
        await segarkan();
      }),
      salinSemua: () => U.salin(tautan.map(u => u.nama + '\t' + u.hp + '\t' + u.tautan).join('\n')),
      unduhTautan: () => U.unduh('Undangan_Interview_Kandidat.xlsx', XLSXKecil.buat([{ nama: 'Undangan', baris: [['Nomor', 'Nama', 'HP', 'Tautan', 'Berlaku mulai', 'Berlaku sampai']].concat(tautan.map(u => [u.noKandidat, u.nama, u.hp, u.tautan, U.tgl(u.berlakuMulai), U.tgl(u.berlakuSampai)])) }]))
    });
    kerangka(argTab && ubah ? argTab : 'daftar');
  };

  /* ---------- Bank soal ---------- */
  const aspek = n => n <= 2 ? 'K3' : n >= 9 ? 'Sikap' : 'Teknis';
  Halaman.bank = async k => {
    let idAktif = Aplikasi.awal.bidang[0] && Aplikasi.awal.bidang[0].id, data, draf = null, tambah = false, dataW = null, galatW = '', bidangW = '*';
    k.kepala('Bank Soal & Rubrik', 'Soal, kunci ideal, dan tanda lemah per bidang. Kunci tidak pernah dikirim ke kandidat.');
    async function muatW() { try { dataW = await api('wawancara.soalDaftar'); galatW = ''; } catch (e) { dataW = null; galatW = e.message; } }
    async function muat(tab) { data = await api('soal.daftar', { idBidang: idAktif }); if (!dataW && !galatW) await muatW(); if (k.hidup()) gambar(tab || 'soal'); }
    /* ---------- soal interview offline ---------- */
    function formW(s, id) {
      const opsiB = (dataW ? dataW.bidang : []).map(b => [b.id, b.nama]);
      return '<form class="flex flex-col gap-3" data-w="' + E(id) + '"><div class="grid grid-cols-1 md:grid-cols-3 gap-3">' + field('Berlaku untuk', select('idBidang', opsiB, s.idBidang || bidangW)) + field('Kompetensi', input('kompetensi', s.kompetensi, 'text', 'maxlength="60" placeholder="Contoh: K3 & Keselamatan" list="daftarKomp"')) + field('Nomor urut', input('nomor', s.nomor || '', 'number', 'min="1" max="999" placeholder="Otomatis"')) + '</div>' +
        field('Pertanyaan wawancara', area('pertanyaan', s.pertanyaan, 2, 'maxlength="600"')) + field('Kunci jawaban ideal / indikator penilaian', area('indikator', s.indikator, 4, 'maxlength="1500" placeholder="Ideal (5): ... Cukup (3): ... Rendah (1-2): ..."')) +
        '<div class="grid grid-cols-2 md:grid-cols-4 gap-3 items-end">' + field('Skala skor maks', input('skalaMaks', s.skalaMaks || 5, 'number', 'min="3" max="10"')) + field('Bobot soal', input('bobot', s.bobot || 10, 'number', 'min="1" max="100"')) +
        '<label class="inline-flex items-center gap-2 min-h-[44px] font-label text-label-md"><input type="checkbox" name="wajib"' + (s.wajib === false ? '' : ' checked') + ' class="w-5 h-5 rounded text-forest-green">Wajib dinilai</label><label class="inline-flex items-center gap-2 min-h-[44px] font-label text-label-md"><input type="checkbox" name="kritis"' + (s.kritis ? ' checked' : '') + ' class="w-5 h-5 rounded text-forest-green">Kritis K3</label></div>' +
        '<div class="flex flex-wrap items-center justify-between gap-2"><span class="font-mono text-mono-sm ' + MUTED + '">' + (s.versi ? 'Versi ' + s.versi : 'Soal baru') + '</span><div class="flex flex-wrap gap-2">' + (id !== 'baru' ? btn('Nonaktifkan', { ic: 'visibility_off', act: 'wNonaktif', arg: id }) : '') + btn(id === 'baru' ? 'Tambah Soal' : 'Simpan Perubahan', { jenis: 'primary', ic: 'save', act: 'wSimpan', arg: id }) + '</div></div></form>';
    }
    function paneW() {
      if (!dataW) return U.alert(E(galatW || 'Data soal interview offline belum dimuat.')) + '<div>' + btn('Coba Lagi', { ic: 'refresh', act: 'wMuat' }) + '</div>';
      const tampil = dataW.soal.filter(s => s.idBidang === bidangW);
      const berlaku = bidangW === '*' ? tampil : dataW.soal.filter(s => s.idBidang === '*' || s.idBidang === bidangW);
      const total = berlaku.reduce((a, s) => a + s.bobot, 0);
      const komp = Array.from(new Set(dataW.soal.map(s => s.kompetensi)));
      return card(field('Tampilkan soal untuk', select('bidangW', dataW.bidang.map(b => [b.id, b.nama + ' (' + dataW.soal.filter(s => s.idBidang === b.id).length + ')']), bidangW, 'id="pilihBidangW"')) +
        U.alert('Kandidat Offline/Hybrid mendapat soal <strong>umum</strong> ditambah soal khusus bidangnya. Skor butir = skor ÷ skala maks; total = rata-rata berbobot. Soal kritis K3 bernilai ' + Aplikasi.awal.set.batas.q1 + '/5 ke bawah (atau setara) menggugurkan. Soal kandidat dibekukan saat pertama dinilai, jadi mengubah soal di sini tidak mengubah hasil lama.', NETRAL, 'info'), 'Soal Interview Offline') +
        '<datalist id="daftarKomp">' + komp.map(x => '<option value="' + E(x) + '">').join('') + '</datalist>' +
        card(formW({}, 'baru'), 'Tambah Soal') +
        (tampil.length ? tampil.map((s, i) => '<details class="' + CARD + ' p-4"><summary class="cursor-pointer flex items-start gap-3 min-h-[44px]"><strong class="font-mono">' + s.nomor + '</strong><span class="flex-1 min-w-0 font-body text-body-lg">' + E(s.pertanyaan) + '</span><span class="flex flex-wrap gap-1.5 justify-end">' + badge(s.kompetensi, s.kritis ? WARN : NETRAL) + badge('Bobot ' + s.bobot + (total ? ' · ' + String(Math.round(s.bobot / total * 10000) / 100).replace('.', ',') + '%' : ''), NETRAL) + badge('Skala 1–' + s.skalaMaks, NETRAL) + (s.kritis ? badge('Kritis', WARN) : '') + '</span></summary><div class="mt-3">' + formW(s, s.idSoal) + '</div></details>').join('') : U.alert('Belum ada soal untuk pilihan ini.', NETRAL, 'info'));
    }
    function gambar(tabAktif) {
      const chips = data.bidang.map(b => '<button type="button" data-act="bidang" data-arg="' + E(b.id) + '" class="min-h-[44px] px-3 py-2 rounded border text-left font-label text-label-md ' + (b.id === idAktif ? 'bg-forest-green text-light-on-primary border-forest-green' : LINE) + '">' + E(b.nama) + '<span class="block font-mono text-mono-sm">' + b.jumlah + ' soal · ' + (b.aktif ? 'aktif' : 'nonaktif') + '</span></button>').join('');
      const b = data.bidang.find(x => x.id === idAktif);
      const soal = data.soal.map(s => '<details class="' + CARD + ' p-4"><summary class="cursor-pointer flex items-start gap-3 min-h-[44px]"><strong class="font-mono">' + s.nomor + '</strong><span class="flex-1 min-w-0 font-body text-body-lg">' + E(s.pertanyaan) + '</span>' + badge(aspek(s.nomor) + (s.nomor === 1 ? ' Kritis' : ''), s.nomor <= 2 ? WARN : NETRAL) + '</summary><form class="mt-3 flex flex-col gap-3" data-soal="' + s.nomor + '">' +
        field('Pertanyaan', area('pertanyaan', s.pertanyaan, 2)) + '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + field('Kunci ideal', area('kunci', s.kunci, 4)) + field('Tanda jawaban lemah', area('lemah', s.lemah, 4)) + '</div>' + field('Parameter SOP pabrik', input('sop', s.sop, 'text', 'placeholder="Diisi sesuai SOP"')) +
        '<div class="flex flex-wrap items-center justify-between gap-2"><span class="font-mono text-mono-sm ' + MUTED + '">Versi ' + s.versi + '</span>' + btn('Simpan sebagai Versi Baru', { jenis: 'primary', ic: 'save', act: 'simpanSoal', arg: s.nomor }) + '</div></form></details>').join('');
      const paneSoal = card('<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">' + chips + '</div>', 'Bidang') + U.alert('Bidang aktif harus tepat 10 soal dengan komposisi 2 K3, 6 Teknis, 2 Sikap. Soal yang sudah dipakai tidak ditimpa.', NETRAL, 'info') +
        '<div class="flex flex-wrap justify-end gap-2">' + btn('Tambah Bidang', { ic: 'add', act: 'tambahBidang' }) + (b ? btn('Ubah Bidang', { ic: 'edit', act: 'ubahBidang' }) + btn(b.aktif ? 'Nonaktifkan Bidang' : 'Aktifkan Bidang', { ic: b.aktif ? 'visibility_off' : 'visibility', act: 'aktifBidang' }) : '') + btn('Panduan Penilai (RAHASIA)', { ic: 'lock', href: '#/dokumen' }) + '</div>' + soal;
      const paneAi = card('<div id="formAi" class="grid grid-cols-1 md:grid-cols-2 gap-3">' + field('Nama bidang baru', input('nama', draf ? draf.nama : '', 'text', 'placeholder="Contoh: Gudang Bahan Jadi"')) + field('Uraian tugas', area('uraian', draf ? draf.uraian : '', 3)) + '</div><div class="flex flex-wrap justify-end gap-2">' + btn('Tulis Manual', { ic: 'edit_note', act: 'manual' }) + btn('Buat Soal Bidang Baru (AI)', { jenis: 'accent', ic: 'auto_awesome', act: 'aiBuat' }) + '</div>' + U.alert('AI dilarang menanyakan agama, suku, status nikah, kehamilan, usia, kesehatan pribadi, atau politik. Periksa tiap soal sebelum menyetujui.'), 'Bidang Baru') +
        (draf && draf.soal ? card('<div id="formDraf" class="flex flex-col gap-3">' + draf.soal.map((s, i) => '<fieldset class="border ' + LINE + ' rounded p-3 flex flex-col gap-2 min-w-0"><legend class="font-label text-label-md px-1">' + (i + 1) + ' · ' + aspek(i + 1) + '</legend>' + field('Pertanyaan', area('q' + i, s.pertanyaan, 2)) + field('Kunci ideal', area('k' + i, s.kunci, 3)) + field('Tanda lemah', area('l' + i, s.lemah, 2)) + '</fieldset>').join('') + '</div><div class="flex flex-wrap justify-end gap-2">' + btn('Buang Draf', { ic: 'delete', act: 'buang' }) + btn('Setujui &amp; Aktifkan', { jenis: 'primary', ic: 'check', act: 'setujui' }) + '</div>', 'Pratinjau (belum aktif)', badge('Draf', WARN)) : '');
      k.tampil(U.tabs('bs', [['soal', 'Soal per Bidang', paneSoal], ['offline', 'Soal Interview Offline', paneW()], ['ai', 'Bidang Baru (AI)', paneAi]], tabAktif));
      const pw = document.getElementById('pilihBidangW'); if (pw) pw.addEventListener('change', () => { bidangW = pw.value; gambar('offline'); });
    }
    const simpanDrafLayar = () => {
      if (!draf) draf = {};
      Object.assign(draf, U.form(document.getElementById('formAi')));
      const f = document.getElementById('formDraf');
      if (f) { const v = U.form(f); draf.soal = draf.soal.map((_, i) => ({ pertanyaan: v['q' + i], kunci: v['k' + i], lemah: v['l' + i] })); }
    };
    Object.assign(k.aksi, {
      bidang: (t, id) => { idAktif = id; U.jalan(t, muat); },
      simpanSoal: (t, no) => U.jalan(t, async () => { const f = U.form(k.isi.querySelector('form[data-soal="' + no + '"]')); await api('soal.simpan', Object.assign({ idBidang: idAktif, nomor: Number(no) }, f)); await muat(); }, 'Soal ' + no + ' disimpan sebagai versi baru.'),
      tambahBidang: () => { document.querySelector('[data-tab="bs:ai"]').click(); },
      ubahBidang: async () => {
        const b = data.bidang.find(x => x.id === idAktif);
        const r = await U.dialog('Ubah Bidang', field('Nama bidang', input('nama', b.nama)) + field('Nama pendek', input('pendek', b.pendek)), 'Simpan');
        if (r) await U.jalan(null, async () => { await api('bidang.simpan', Object.assign({ id: idAktif }, r)); await Aplikasi.segarkanAwal(); await muat(); }, 'Bidang disimpan.');
      },
      aktifBidang: t => U.jalan(t, async () => { const b = data.bidang.find(x => x.id === idAktif); await api('bidang.simpan', { id: idAktif, aktif: !b.aktif }); await Aplikasi.segarkanAwal(); await muat(); }, 'Status bidang diubah.'),
      manual: () => { simpanDrafLayar(); draf.soal = Array.from({ length: 10 }, () => ({ pertanyaan: '', kunci: '', lemah: '' })); gambar('ai'); },
      aiBuat: t => U.jalan(t, async () => { simpanDrafLayar(); const r = await api('bidang.aiBuat', { nama: draf.nama, uraian: draf.uraian }); draf.soal = r.soal; gambar('ai'); }),
      buang: () => { draf = null; gambar('ai'); },
      wMuat: t => U.jalan(t, async () => { await muatW(); gambar('offline'); }),
      wSimpan: (t, id) => U.jalan(t, async () => {
        const el = k.isi.querySelector('form[data-w="' + id + '"]'), f = U.form(el);
        await api('wawancara.soalSimpan', { idSoal: id === 'baru' ? '' : id, idBidang: f.idBidang, kompetensi: f.kompetensi, pertanyaan: f.pertanyaan, indikator: f.indikator, nomor: f.nomor ? Number(f.nomor) : '', skalaMaks: Number(f.skalaMaks), bobot: Number(f.bobot), wajib: f.wajib, kritis: f.kritis });
        bidangW = f.idBidang; await muatW(); gambar('offline');
      }, id === 'baru' ? 'Soal ditambahkan.' : 'Soal disimpan sebagai versi baru.'),
      wNonaktif: async (t, id) => {
        const s = dataW.soal.find(x => x.idSoal === id);
        if (!await U.dialog('Nonaktifkan soal?', '<p class="font-body text-body-md">' + E(s.pertanyaan) + '</p><p class="font-body text-body-md">Soal tidak dipakai untuk kandidat baru. Hasil kandidat yang sudah dinilai tetap utuh.</p>', 'Nonaktifkan')) return;
        await U.jalan(t, async () => { await api('wawancara.soalSimpan', { idSoal: id, nonaktif: true }); await muatW(); gambar('offline'); }, 'Soal dinonaktifkan.');
      },
      setujui: t => U.jalan(t, async () => { simpanDrafLayar(); const r = await api('bidang.setujui', { nama: draf.nama, soal: draf.soal }); draf = null; idAktif = r.id; await Aplikasi.segarkanAwal(); await muat(); }, 'Bidang baru aktif.')
    });
    await muat();
  };
})();
