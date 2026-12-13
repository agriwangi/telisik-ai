/* Interview Kandidat v2.1 — dashboard, peringkat per bidang, ekspor Excel, keputusan manajemen */
(function () {
  const { E, btn, badge, badgeRek, badgeStatus, card, field, input, select, table, bar, pct, icon, CARD, LINE, HEAD, MUTED } = U;
  const STATUS = ['Pending', 'Disetujui', 'Cadangan', 'Ditolak'];
  const REK = ['Sangat Direkomendasikan', 'Direkomendasikan', 'Dipertimbangkan', 'Belum Direkomendasikan', 'Belum Lolos K3'];
  const rata = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const urut = (a, b) => (a.peringkat || 1e9) - (b.peringkat || 1e9) || (a.no < b.no ? -1 : 1);
  const gabT = () => Number((Aplikasi.awal.set.gabungan || {}).tertulis) || 0;   /* v2.1: bobot Wawancara Tertulis (0 = kolom disembunyikan) */
  const urutBidang = rows => { const ids = Aplikasi.awal.bidang.map(b => b.id).concat(''); return rows.slice().sort((a, b) => ids.indexOf(a.idBidang) - ids.indexOf(b.idBidang) || urut(a, b)); };

  function kpi(label, nilai, catatan, ic, jenis) {
    const kotak = jenis === 'ko' ? 'bg-knockout-container dark:bg-dark-error-container border border-knockout-red rounded-md text-on-knockout-container dark:text-dark-on-error-container' : CARD;
    return '<article class="h-full ' + kotak + ' p-4 sm:p-5 flex flex-col gap-2 min-w-0"><div class="flex items-center justify-between gap-2"><span class="font-label text-label-md">' + label + '</span>' + icon(ic, 'shrink-0') + '</div><p class="font-headline text-headline-lg tabular-nums">' + nilai + '</p><span class="font-body text-body-md">' + catatan + '</span></article>';
  }
  window.kpiKartu = kpi;

  function eksporExcel(rows) {
    const kepala = ['Bidang', 'Peringkat', 'Nomor', 'Status Tahap', 'Keterangan Tahap', 'Status Online', 'Status Offline', 'Status Wawancara Tertulis', 'K3 (online)', 'Teknis (online)', 'Sikap (online)', 'Nilai Interview Online', 'Nilai Wawancara Tertulis', 'Nilai Interview Offline', 'Nilai Akhir', 'Rekomendasi', 'Status Keputusan', 'Status Proses'];
    const baris = urutBidang(rows).map(r => [Aplikasi.namaBidang(r.idBidang), r.peringkat || '-', r.no, r.statusTahap || 'Belum Dinilai', r.ketTahap || '-', r.statusOnline || '-', r.statusOffline || '-', r.statusTertulis || 'Belum Dinilai', pct(r.k3, 2), pct(r.teknis, 2), pct(r.sikap, 2), pct(r.online, 2), pct(r.tertulis, 2), pct(r.offline, 2), pct(r.total, 2), r.rekomendasi, r.statusKeputusan, r.statusProses]);
    U.unduh('Rekap_Interview_Kandidat_' + new Date().toISOString().slice(0, 10) + '.xlsx', XLSXKecil.buat([{ nama: 'Rekap & Peringkat', baris: [kepala].concat(baris) }]));
  }
  window.eksporExcel = eksporExcel;

  Halaman.dashboard = async k => {
    const rows = (await api('dashboard.ringkasan')).baris;
    if (!k.hidup()) return;
    k.kepala('Dashboard Rekrutmen & Peringkat', 'Peringkat per bidang berdasarkan nilai akhir. Online: K3 ' + Aplikasi.awal.set.bobot.k3 + '%, Teknis ' + Aplikasi.awal.set.bobot.teknis + '%, Sikap ' + Aplikasi.awal.set.bobot.sikap + '%. Nilai akhir akumulatif ' + (gabT() > 0 ? '3' : '2') + ' tahap = online × ' + Aplikasi.awal.set.gabungan.online + '% + ' + (gabT() > 0 ? 'tertulis × ' + gabT() + '% + ' : '') + 'offline × ' + Aplikasi.awal.set.gabungan.offline + '% (tahap yang belum diikuti = 0).', btn('Ekspor Excel', { ic: 'download', act: 'ekspor' }));
    k.aksi.ekspor = () => eksporExcel(rows);
    if (!rows.length) return k.tampil(U.keadaan('Belum ada kandidat', 'inbox', 'Tambahkan kandidat atau buat undangan massal.', btn('Tambah Kandidat', { jenis: 'accent', ic: 'person_add', href: '#/kandidat' }), true));
    const dinilai = rows.filter(r => r.total !== null || r.gugur), gugur = rows.filter(r => r.gugur).length;
    const lolos = dinilai.filter(r => !r.gugur).length, tunggu = dinilai.filter(r => r.statusKeputusan === 'Pending').length;
    const bidang = Aplikasi.awal.bidang;
    const perBidang = bidang.map(b => { const v = rata(rows.filter(r => r.idBidang === b.id && r.total !== null).map(r => r.total)); return bar(b.pendek, v, pct(v)); }).join('');
    const sebar = REK.map(x => { const n = dinilai.filter(r => r.rekomendasi === x).length; return bar(x, dinilai.length ? n / dinilai.length : 0, String(n), x === 'Belum Lolos K3' ? 'bg-knockout-red' : 'bg-forest-green'); }).join('');
    const aspek = [['K3', 'k3', 'bg-forest-green'], ['Teknis', 'teknis', 'bg-earth-brown dark:bg-dark-secondary'], ['Sikap', 'sikap', 'bg-tangerine-accent']].map(a => { const v = rata(dinilai.map(r => r[a[1]]).filter(x => x !== null)); return bar(a[0], v, pct(v), a[2]); }).join('');
    const bisa = rows.filter(r => r.k3 !== null && r.teknis !== null && r.sikap !== null);
    k.tampil('<section class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">' + kpi('Total Kandidat', rows.length, bidang.filter(b => b.aktif).length + ' bidang aktif', 'groups') + kpi('Lolos K3', lolos, dinilai.length ? pct(lolos / dinilai.length) + ' dari yang dinilai' : 'belum ada penilaian', 'verified') + kpi('Menunggu Keputusan', tunggu, 'sudah dinilai, masih Pending', 'pending_actions') + kpi('Belum Lolos K3', gugur, 'persetujuan terkunci', 'gpp_bad', 'ko') + '</section>' +
      '<section class="grid grid-cols-1 xl:grid-cols-3 gap-4">' + card('<div class="flex flex-col gap-3">' + perBidang + '</div>', 'Rata-Rata Nilai Akhir per Bidang') + card('<div class="flex flex-col gap-3">' + sebar + '</div>', 'Sebaran Rekomendasi') + card('<div class="flex flex-col gap-3">' + aspek + '</div>', 'Rata-Rata 3 Aspek') + '</section>' +
      (bisa.length ? card(select('profil', bisa.map((r, i) => [i, r.no + ' · ' + Aplikasi.pendek(r.idBidang)]), 0, 'id="profil" aria-label="Pilih kandidat"') + '<div id="isiProfil" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>', 'Profil 3 Aspek per Kandidat') : '') +
      '<section class="' + CARD + ' overflow-hidden flex flex-col"><div class="p-4 flex flex-col gap-3"><h2 class="font-headline text-title-lg ' + HEAD + '">Peringkat per Bidang</h2><div id="saring" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">' +
      field('Cari nomor kandidat', input('cari', '', 'search', 'placeholder="AW-"')) + field('Bidang', select('bidang', [['', 'Semua bidang']].concat(bidang.map(b => [b.id, b.nama])))) + field('Status keputusan', select('status', [['', 'Semua status']].concat(STATUS.map(s => [s, s])))) + field('Tanggal tes', input('tanggal', '', 'date')) + '</div></div><div id="tabel"></div></section>');
    const profil = document.getElementById('profil');
    if (profil) {
      const gambar = () => { const r = bisa[Number(profil.value)]; document.getElementById('isiProfil').innerHTML = bar('K3', r.k3, pct(r.k3)) + bar('Teknis', r.teknis, pct(r.teknis)) + bar('Sikap', r.sikap, pct(r.sikap)); };
      profil.addEventListener('change', gambar); gambar();
    }
    let halaman = 1;
    const PER = 20;
    function gambarTabel() {
      const f = U.form(document.getElementById('saring'));
      const cocok = urutBidang(rows.filter(r => (!f.cari || r.no.toLowerCase().includes(f.cari.toLowerCase())) && (!f.bidang || r.idBidang === f.bidang) && (!f.status || r.statusKeputusan === f.status) && (!f.tanggal || (r.jadwal && U.keTanggalInput(r.jadwal).startsWith(f.tanggal)))));
      const jml = Math.max(1, Math.ceil(cocok.length / PER));
      halaman = Math.min(halaman, jml);
      const potong = cocok.slice((halaman - 1) * PER, halaman * PER);
      const grup = [];
      potong.forEach(r => { let g = grup.find(x => x.id === r.idBidang); if (!g) grup.push(g = { id: r.idBidang, isi: [] }); g.isi.push(r); });
      document.getElementById('tabel').innerHTML = (grup.map(g => '<h3 class="px-4 py-3 font-headline text-title-md border-t ' + LINE + '">' + E(Aplikasi.namaBidang(g.id)) + '</h3>' + table(['Peringkat', 'Nomor', 'Status tahap', 'K3', 'Online'].concat(gabT() > 0 ? ['Tertulis'] : [], ['Offline', 'Nilai Akhir', 'Rekomendasi', 'Keputusan', 'Aksi']), g.isi.map(r => ({
        kelas: r.gugur ? 'bg-knockout-container/60 dark:bg-dark-error-container/40' : '',
        sel: ['<strong>' + (r.peringkat ? '#' + r.peringkat : '-') + '</strong>', '<span class="font-mono text-mono-md whitespace-nowrap">' + E(r.no) + '</span>', TahapInterview.badgeKelengkapan(r.statusTahap, r.ketTahap), pct(r.k3, 0), pct(r.online, 2)].concat(gabT() > 0 ? [pct(r.tertulis, 2)] : [], [pct(r.offline, 2), '<strong>' + pct(r.total, 2) + '</strong>', badgeRek(r.rekomendasi), badgeStatus(r.statusKeputusan), btn('Tinjau', { href: (r.statusOnline === 'Selesai' && r.statusOffline !== 'Selesai' ? '#/wawancara/' : '#/penilaian/') + r.no })])
      })))).join('') || '<p class="p-4 font-body text-body-md ' + MUTED + '">Tidak ada yang cocok dengan saringan.</p>') +
        '<div class="p-4 flex flex-wrap items-center justify-between gap-2 border-t ' + LINE + '"><span class="font-body text-body-md ' + MUTED + '">Halaman ' + halaman + ' dari ' + jml + ' · ' + cocok.length + ' kandidat</span><div class="flex gap-2">' + btn('Sebelumnya', { act: 'hal', arg: -1, mati: halaman <= 1 }) + btn('Berikutnya', { act: 'hal', arg: 1, mati: halaman >= jml }) + '</div></div>';
    }
    k.aksi.hal = (t, arg) => { halaman += Number(arg); gambarTabel(); };
    document.getElementById('saring').addEventListener('input', () => { halaman = 1; gambarTabel(); });
    gambarTabel();
  };

  Halaman.keputusan = async k => {
    const rows = (await api('dashboard.ringkasan')).baris.filter(r => r.total !== null || r.gugur);
    if (!k.hidup()) return;
    k.kepala('Keputusan Manajemen', 'Hanya peran dengan izin Persetujuan Keputusan yang dapat mengubah status. Bawaan: Pending.', btn('Berita Acara', { jenis: 'accent', ic: 'description', href: '#/dokumen' }));
    if (!rows.length) return k.tampil(U.keadaan('Belum ada yang perlu diputuskan', 'inbox', 'Kandidat muncul di sini setelah dinilai.', '', true));
    k.tampil('<div id="saring" class="' + CARD + ' p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">' + field('Bidang', select('bidang', [['', 'Semua bidang']].concat(Aplikasi.awal.bidang.map(b => [b.id, b.nama])))) + field('Status', select('status', [['', 'Semua']].concat(STATUS.map(s => [s, s])), 'Pending')) + '</div><div id="kartu" class="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4"></div>');
    const pilihan = {}, alasan = {};
    function kartu(r) {
      const dipilih = pilihan[r.no] || r.statusKeputusan;
      const opsi = [['Pending', 'hourglass_empty'], ['Disetujui', 'check_circle'], ['Cadangan', 'bookmark'], ['Ditolak', 'cancel']].map(([s, ic]) => {
        if (r.gugur && (s === 'Disetujui' || s === 'Cadangan')) return btn(s, { mati: true, ic: 'lock', label: s + ' terkunci' });
        if (!r.lengkap && (s === 'Disetujui' || s === 'Cadangan')) return btn(s, { mati: true, ic: 'lock', label: s + ' terkunci sampai semua tahap lengkap' });
        return '<button type="button" aria-pressed="' + (dipilih === s) + '" data-act="pilih" data-arg="' + E(r.no + '|' + s) + '" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded font-label text-label-md ' + (dipilih === s ? 'bg-forest-green text-light-on-primary' : 'border ' + LINE) + '">' + icon(ic, 'text-title-md') + s + '</button>';
      }).join('');
      return '<article class="' + CARD + (r.gugur ? ' !border-knockout-red' : '') + ' p-4 flex flex-col gap-3 min-w-0"><div class="flex flex-wrap items-center justify-between gap-2"><span class="font-mono text-mono-md">' + E(r.no) + '</span>' + badgeRek(r.rekomendasi) + '</div><p class="font-body text-body-md ' + MUTED + '">' + E(Aplikasi.namaBidang(r.idBidang)) + ' · Peringkat ' + (r.peringkat ? '#' + r.peringkat : '-') + '</p>' +
        '<div class="grid ' + (gabT() > 0 ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-4') + ' gap-2 text-center">' + [['K3', r.k3, 0], ['Online', r.online, 1]].concat(gabT() > 0 ? [['Tertulis', r.tertulis, 1]] : [], [['Offline', r.offline, 1], ['Akhir', r.total, 2]]).map(x => '<div class="p-2 rounded ' + U.LOW + '"><p class="font-label text-label-sm">' + x[0] + '</p><p class="font-mono text-mono-md">' + pct(x[1], x[2]) + '</p></div>').join('') + '</div>' +
        '<div class="flex flex-wrap gap-1">' + TahapInterview.badgeKelengkapan(r.statusTahap, r.ketTahap) + '</div>' +
        (!r.gugur && !r.lengkap ? U.alert(E(r.ketTahap) + (gabT() > 0 ? '. Disetujui dan Cadangan terbuka setelah semua tahap berbobot selesai dinilai.' : '. Disetujui dan Cadangan terbuka setelah Interview Online dan Offline selesai dinilai.'), U.NETRAL, 'info') : '') +
        (r.gugur ? U.alert('Belum Lolos K3: Disetujui dan Cadangan terkunci di server. Tidak ada pengecualian.', 'bg-knockout-container text-on-knockout-container', 'gpp_bad') : '') +
        '<div class="grid grid-cols-2 gap-2">' + opsi + '</div>' + field('Alasan keputusan', input('alasan', alasan[r.no] || '', 'text', 'data-no="' + E(r.no) + '" placeholder="Wajib bila Ditolak atau Cadangan"')) +
        '<div class="flex flex-wrap gap-2">' + btn('Laporan Final', { ic: 'description', href: '#/dokumen/final:' + r.no }) + btn('Simpan Keputusan', { jenis: 'primary', ic: 'save', act: 'simpan', arg: r.no }) + '</div></article>';
    }
    const gambar = () => {
      const f = U.form(document.getElementById('saring'));
      const cocok = urutBidang(rows.filter(r => (!f.bidang || r.idBidang === f.bidang) && (!f.status || r.statusKeputusan === f.status)));
      document.getElementById('kartu').innerHTML = cocok.map(kartu).join('') || '<p class="font-body text-body-md ' + MUTED + '">Tidak ada kandidat pada saringan ini.</p>';
    };
    k.aksi.pilih = (t, arg) => { const [no, s] = arg.split('|'); pilihan[no] = s; gambar(); };
    k.aksi.simpan = async (t, no) => {
      const r = rows.find(x => x.no === no), status = pilihan[no] || r.statusKeputusan;
      await U.jalan(t, async () => {
        await api('keputusan.ubah', { noKandidat: no, status, alasan: alasan[no] || '' });
        r.statusKeputusan = status; gambar();
      }, 'Keputusan ' + no + ' disimpan.');
    };
    k.isi.addEventListener('input', e => { if (e.target.dataset.no) alasan[e.target.dataset.no] = e.target.value; });
    document.getElementById('saring').addEventListener('change', gambar);
    gambar();
  };
})();
