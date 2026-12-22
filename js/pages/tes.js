/* Interview Kandidat v2.3 — ruang tes kandidat (v2.2: Transkripsikan Jawaban Lisan per soal): tata tertib -> izin -> bidang -> 10 soal -> tanda tangan -> terkunci -> tautan pilih jadwal Interview Offline */
(function () {
  const { E, icon, btn, badge, alert, CARD, SURF, LOW, LINE, MUTED, HEAD, OK, WARN } = U;
  const akar = document.getElementById('akar');
  const token = new URLSearchParams(location.search).get('t') || '';
  let perangkat = '';
  try { perangkat = localStorage.getItem('telisik_perangkat') || ''; if (!perangkat) { perangkat = idAcak(); localStorage.setItem('telisik_perangkat', perangkat); } }
  catch (e) { perangkat = idAcak(); }

  let K = null;                 // data dari server
  let soalNo = 1, mik = false, tab = 'tulis';
  let sedangKirim = false, sudahRingkas = false;
  let teks = {}, adaAudio = {}, rekamLokal = {}, antreInfo = { jumlah: 0, keadaan: 'tersimpan' };
  /* v2.2: perekam lisan bersama (jeda/lanjut, indikator suara) + transkripsi langsung ke kolom jawaban */
  let rekLisan = null, lisan = { keadaan: 'siap', detik: 0 }, lisanProses = false, modeLisan = 'tambah', infoLisan = {}, gagalLisan = {};
  const sibukLisan = () => lisanProses || lisan.keadaan === 'rekam' || lisan.keadaan === 'jeda';
  const panggil = (aksi, data, opsi) => api(aksi, Object.assign({ perangkat }, data), Object.assign({ token }, opsi));
  const kunciLokal = () => 'telisik_jwb_' + K.noKandidat;
  const simpanLokal = () => { try { localStorage.setItem(kunciLokal(), JSON.stringify(teks)); } catch (e) {} };

  const kepala = (sub, kanan) => '<header class="sticky top-0 z-30 ' + SURF + ' border-b ' + LINE + ' px-4 py-3 flex items-center justify-between gap-3"><div class="flex items-center gap-2.5 min-w-0">' + U.logo('h-8') + '<div class="min-w-0"><p class="font-headline text-title-md ' + HEAD + ' leading-tight">Interview Kandidat</p><p class="font-mono text-mono-sm ' + MUTED + '">' + E(sub || '') + '</p></div></div><div class="flex items-center gap-2">' + (kanan || '') + U.temaBtn() + '</div></header>';
  const bingkai = isi => { akar.innerHTML = '<div class="min-h-screen flex flex-col max-w-2xl mx-auto">' + isi + (isi.includes('data-hakcipta') ? '' : U.hakCipta('px-4 py-3')) + '</div>'; window.scrollTo(0, 0); };
  const pesanPenuh = (judul, ic, pesan, aksi) => bingkai(kepala('') + '<main class="flex-1 p-4 flex items-center">' + U.keadaan(judul, ic, pesan, aksi) + '</main>');

  const GALAT = {
    TAUTAN_TIDAK_VALID: ['Tautan tidak dikenal', 'link_off'], DIBATALKAN: ['Tautan dibatalkan', 'link_off'], BELUM_SETUJU: ['Persetujuan belum tercatat', 'lock'], KEDALUWARSA: ['Tautan sudah kedaluwarsa', 'link_off'],
    BELUM_WAKTUNYA: ['Tes belum dibuka', 'schedule'], TERKUNCI: ['Sesi terkunci', 'lock'], JARINGAN: ['Menunggu sinyal', 'wifi_off'], SIBUK: ['Server sedang ramai', 'cloud_upload']
  };
  function tampilGalat(e) {
    if (e.code === 'PERANGKAT_LAIN') {
      return pesanPenuh('Tautan aktif di perangkat lain', 'devices', 'Satu tautan hanya untuk satu perangkat pada satu waktu. Pemindahan dicatat.', btn('Pindahkan ke Perangkat Ini', { jenis: 'accent', act: 'pindah', ic: 'swap_horiz' }));
    }
    const g = GALAT[e.code] || ['Terjadi kendala', 'error'];
    let pesan = e.message;
    if (e.code === 'BELUM_WAKTUNYA') pesan = 'Tes baru dibuka pada ' + U.tgl(e.message.split(' pada ')[1]) + '.';
    pesanPenuh(g[0], g[1], E(pesan), btn('Coba Lagi', { jenis: 'accent', act: 'muat', ic: 'refresh' }));
  }

  async function muat(pindah) {
    if (!token) return pesanPenuh('Tautan tidak lengkap', 'link_off', 'Buka tautan dari pesan WhatsApp HRD.', btn('Ke Beranda', { href: 'index.html' }));
    if (/FBAN|FBAV|Instagram|Line\/|WhatsApp|; wv\)/i.test(navigator.userAgent)) return pesanPenuh('Buka di Chrome atau Safari', 'open_in_browser', 'Peramban di dalam aplikasi pesan dapat menghalangi kamera.', btn('Salin Tautan', { jenis: 'accent', act: 'salinTautan', ic: 'content_copy' }));
    bingkai(kepala('') + '<main class="p-4">' + U.memuat('Menyiapkan sesi Anda…') + '</main>');
    try {
      await tunda(Math.random() * 4500);                       // jitter agar 30-50 kandidat tidak serentak
      K = await panggil('tes.buka', { pindah: !!pindah }, { ulang: 4 });
    } catch (e) { return tampilGalat(e); }
    if (K.selesai) return terimaKasih();
    teks = {}; adaAudio = {};
    Object.keys(K.jawaban).forEach(n => { teks[n] = K.jawaban[n].teks; adaAudio[n] = K.jawaban[n].audio; });
    try { const l = JSON.parse(localStorage.getItem(kunciLokal()) || '{}'); Object.keys(l).forEach(n => { if (l[n]) teks[n] = l[n]; }); } catch (e) {}
    await Antrean.mulai(K.noKandidat, kirimAntrean, i => { antreInfo = i; gambarAntrean(); }, tampilGalat);
    (await Antrean.semua()).forEach(x => { if (x.jenis === 'audio') adaAudio[x.data.nomor] = true; });
    gerbang();
  }

  function kirimAntrean(item) {
    const o = { requestId: item.rid, ulang: 0 }, d = item.data;
    if (item.jenis === 'jawaban') return panggil('tes.sinkron', { jawaban: { [d.nomor]: d.teks } }, o);
    if (item.jenis === 'kejadian') return panggil('tes.sinkron', { kejadian: [d] }, o);
    if (item.jenis === 'audio') return panggil('tes.unggahAudio', d, o);
    return panggil('tes.snapshot', d, o);
  }
  function gambarAntrean() {
    const el = document.getElementById('statusSimpan'), kotak = document.getElementById('kotakAntre');
    if (el) el.textContent = antreInfo.jumlah ? 'Menunggu (' + antreInfo.jumlah + ')' : 'Tersimpan';
    if (!kotak) return;
    const t = { sinyal: 'Menunggu sinyal', sibuk: 'Menunggu giliran unggah', menunggu: 'Menunggu antrean unggah', mengirim: 'Mengirim' }[antreInfo.keadaan];
    kotak.innerHTML = antreInfo.jumlah && (antreInfo.keadaan === 'sinyal' || antreInfo.keadaan === 'sibuk') ? alert('<strong>' + t + ' (' + antreInfo.jumlah + ')</strong> — jawaban aman di perangkat dan dikirim bergiliran. Anda boleh lanjut.', WARN, 'cloud_upload') : '';
  }

  /* ---------- 1. Gerbang tata tertib, izin perangkat, bidang ---------- */
  function gerbang() {
    const langkah = ['Tata Tertib', 'Uji Perangkat', 'Pilih Bidang', 'Ruang Tes'].map((t, i) => '<li class="flex flex-col items-center gap-1"><span class="w-7 h-7 rounded-full ' + (i === 0 ? 'bg-forest-green text-light-on-primary' : LOW) + ' font-label text-label-md flex items-center justify-center">' + (i + 1) + '</span><span class="font-label text-label-md leading-tight">' + t + '</span></li>').join('');
    const butir = K.tataTertib.butir.map((t, i) => '<li class="flex items-start gap-2.5"><span class="w-6 h-6 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md flex items-center justify-center shrink-0">' + (i + 1) + '</span><span>' + E(t) + '</span></li>').join('');
    const terkunci = K.bidangDikunci || K.soalDimulai;
    bingkai(kepala('No. ' + K.noKandidat) +
      '<nav aria-label="Tahapan" class="' + SURF + ' border-b ' + LINE + ' px-4 py-3"><ol class="grid grid-cols-4 gap-2 text-center">' + langkah + '</ol></nav>' +
      '<main class="flex-1 p-4 flex flex-col gap-5 pb-48">' +
      '<section class="' + CARD + ' p-4 flex flex-col gap-3.5"><div class="flex items-center justify-between gap-2"><h1 class="font-headline text-headline-sm ' + HEAD + '">Tata Tertib Pelaksanaan Tes</h1>' + badge('Wajib Dibaca', WARN) + '</div>' +
      '<div id="kotakTertib" tabindex="0" class="max-h-64 overflow-y-auto rounded border ' + LINE + ' p-3"><ol class="flex flex-col gap-2.5 text-body-md">' + butir + '</ol></div>' +
      '<p id="petunjukGulir" class="font-body text-body-md ' + MUTED + '">Gulir sampai butir terakhir untuk dapat mencentang.</p>' +
      '<label class="flex items-start gap-3 p-3 rounded ' + LOW + ' border ' + LINE + ' cursor-pointer min-h-[48px]"><input id="setuju" type="checkbox" disabled class="mt-0.5 w-5 h-5 rounded text-forest-green focus:ring-forest-green"><span class="font-label text-label-lg">Saya telah membaca, memahami, dan menyetujui seluruh tata tertib pelaksanaan tes</span></label></section>' +
      '<section class="' + CARD + ' p-4 flex flex-col gap-4"><div class="flex items-center justify-between gap-2"><h2 class="font-headline text-title-md ' + HEAD + '">2. Izin &amp; Uji Kamera dan Mikrofon</h2><span id="statusAlat">' + badge('Menunggu izin', WARN) + '</span></div>' +
      '<p class="font-body text-body-md ' + MUTED + '">Kamera wajib: foto diambil berkala selama tes. Mikrofon dipakai bila Anda menjawab lisan. Peramban akan meminta izin Anda.</p>' +
      btn('Izinkan Kamera &amp; Mikrofon', { jenis: 'accent', ic: 'videocam', act: 'izin', penuh: true, id: 'tombolIzin', mati: true }) +
      '<p id="petunjukIzin" class="font-body text-body-md ' + MUTED + '">Centang persetujuan tata tertib di atas untuk mengaktifkan tombol ini. Kamera dan mikrofon tidak aktif sebelum Anda setuju.</p>' +
      '<div class="relative rounded-md overflow-hidden border ' + LINE + ' bg-dark-background h-48 flex items-center justify-center"><video id="pratinjau" class="w-full h-full object-cover hidden"></video><span id="labelKamera" class="px-2 py-0.5 rounded bg-dark-surface-container text-dark-primary font-label text-label-md absolute bottom-2">Kamera belum aktif</span></div><div id="bantuanIzin"></div></section>' +
      '<section class="' + CARD + ' p-4 flex flex-col gap-3"><label for="bidang" class="font-headline text-title-md ' + HEAD + '">3. Pemilihan Bidang Posisi</label>' +
      U.select('bidang', [['', 'Pilih bidang yang dilamar']].concat(K.bidang.map(b => [b.id, b.nama])), K.idBidang, 'id="bidang"' + (terkunci ? ' disabled' : '')) +
      '<p class="font-body text-body-md ' + MUTED + '">' + (terkunci ? 'Bidang sudah ditetapkan.' : 'Pilihan dikunci setelah soal pertama tampil.') + '</p></section>' + U.hakCipta() + '</main>' +
      '<div class="fixed bottom-0 inset-x-0 z-30 ' + SURF + ' border-t ' + LINE + ' p-4"><div class="max-w-2xl mx-auto flex flex-col gap-2"><p id="alasanMulai" aria-live="polite" class="font-body text-body-md text-center ' + MUTED + '"></p>' + btn(K.soalDimulai ? 'Lanjutkan Tes' : 'Mulai Sesi Interview Sekarang', { jenis: 'primary', ic: 'play_arrow', act: 'mulai', penuh: true, id: 'mulai', mati: true }) + '</div></div>');
    const kotak = document.getElementById('kotakTertib'), cek = document.getElementById('setuju');
    const gulir = () => { if (kotak.scrollTop + kotak.clientHeight >= kotak.scrollHeight - 6) { cek.disabled = false; document.getElementById('petunjukGulir').textContent = 'Silakan centang persetujuan.'; } };
    kotak.addEventListener('scroll', gulir); gulir();
    cek.addEventListener('change', segarMulai);
    document.getElementById('bidang').addEventListener('change', segarMulai);
    Proctor.pasangVideo(document.getElementById('pratinjau'));
    segarMulai();
  }
  const aturTombol = (b, hidup, jenis) => {
    b.disabled = !hidup;
    b.className = 'inline-flex items-center justify-center gap-2 min-h-[48px] w-full px-4 py-2 rounded font-label text-label-lg ' + U.BTN[hidup ? jenis : 'off'];
  };
  function matikanKamera() {
    Proctor.matikan(); mik = false;
    document.getElementById('pratinjau').classList.add('hidden');
    document.getElementById('labelKamera').textContent = 'Kamera belum aktif';
    document.getElementById('statusAlat').innerHTML = badge('Menunggu izin', WARN);
    document.getElementById('bantuanIzin').innerHTML = '';
  }
  /* Tanpa centang: kamera & mikrofon mati, tombol izin dan mulai terkunci. */
  function segarMulai() {
    const b = document.getElementById('mulai');
    if (!b) return;
    const setuju = document.getElementById('setuju').checked;
    if (!setuju && Proctor.aliran) matikanKamera();
    const izin = document.getElementById('tombolIzin');
    if (!izin.dataset.sibuk) aturTombol(izin, setuju, 'accent');
    document.getElementById('petunjukIzin').classList.toggle('hidden', setuju);
    const kurang = [];
    if (!setuju) kurang.push('centang persetujuan tata tertib');
    if (!Proctor.aliran) kurang.push('aktifkan kamera');
    if (document.getElementById('bidang').value === '') kurang.push('pilih bidang');
    document.getElementById('alasanMulai').textContent = kurang.length ? 'Untuk memulai: ' + kurang.join(', ') + '.' : 'Siap dimulai.';
    if (!b.dataset.sibuk) aturTombol(b, !kurang.length, 'primary');
  }
  async function mintaIzin(tombol) {
    if (!document.getElementById('setuju').checked) return segarMulai();
    await U.jalan(tombol, async () => {
      const h = await Proctor.izin();
      const status = document.getElementById('statusAlat'), bantu = document.getElementById('bantuanIzin');
      if (!h.kamera) {
        status.innerHTML = badge('Kamera ditolak', WARN);
        bantu.innerHTML = alert('Ketuk ikon gembok di bilah alamat, izinkan Kamera, lalu muat ulang. Bila tidak bisa, hubungi HRD untuk tes kertas.', WARN, 'videocam_off');
        return;
      }
      mik = h.mikrofon;
      const v = document.getElementById('pratinjau');
      v.classList.remove('hidden'); Proctor.pasangVideo(v);
      document.getElementById('labelKamera').textContent = 'Kamera aktif';
      status.innerHTML = badge('Perangkat siap', OK);
      bantu.innerHTML = mik ? '' : alert('Mikrofon tidak diizinkan. Tes tetap bisa dikerjakan dengan mengetik.', WARN, 'mic_off');
    });
    segarMulai();
  }
  async function mulaiTes(tombol) {
    if (!document.getElementById('setuju').checked || !Proctor.aliran) return segarMulai();
    Proctor.layarPenuh();
    const idBidang = document.getElementById('bidang').value;
    await U.jalan(tombol, async () => {
      await tunda(Math.random() * 4500);
      if (!K.setuju) await panggil('tes.setuju', { versi: K.tataTertib.versi, infoPerangkat: navigator.userAgent }, { ulang: 4 });
      K.setuju = true;
      const r = await panggil('tes.pilihBidang', { idBidang }, { ulang: 4 });
      K.idBidang = r.idBidang; K.soal = r.soal; K.soalDimulai = true;
      document.body.classList.add('select-none');
      tab = mik ? 'lisan' : 'tulis';
      const belum = K.soal.findIndex(s => !teks[s.nomor] && !adaAudio[s.nomor]);
      soalNo = belum < 0 ? 1 : belum + 1;
      ruang();
      Proctor.mulai({
        interval: K.snapshotDetik, soal: () => soalNo,
        catat: k => Antrean.tambah('kejadian', k),
        foto: f => { if (!sedangKirim) Antrean.tambah('snapshot', { data: f, soal: soalNo }); },
        ingatkan: async (n, pesan) => {
          const el = document.getElementById('hitungLanggar'); if (el) el.textContent = 'Peringatan layar: ' + n;
          if (document.querySelector('dialog[open]')) return;
          Proctor.abaikan(600000);
          await U.dialog('Anda keluar dari layar tes', '<p class="font-body text-body-md">' + E(pesan) + ' Kejadian ini dicatat dan ditinjau HRD. Tes tidak otomatis gugur.</p>', 'Kembali ke Tes', true);
          Proctor.abaikan(800); Proctor.layarPenuh();
        }
      });
    });
  }

  /* ---------- 2. Ruang interview ---------- */
  function ruang() {
    const s = K.soal[soalNo - 1], no = s.nomor, namaB = (K.bidang.find(b => b.id === K.idBidang) || {}).nama || '';
    const k3 = no <= 2;
    const tabBtn = (id, ic, t) => '<button type="button" role="tab" aria-selected="' + (tab === id) + '" data-act="tabJawab" data-arg="' + id + '" class="min-h-[48px] px-4 py-2.5 flex items-center justify-center gap-2 font-label text-label-lg border-b-2 ' + (tab === id ? 'border-forest-green text-forest-green dark:text-dark-primary ' + SURF : 'border-transparent ' + MUTED) + '">' + icon(ic, 'text-title-md') + '<span>' + t + '</span></button>';
    let panelLisan;
    if (!mik) panelLisan = PerekamLisan.panduanIzin(null) + '<p class="font-body text-body-md ' + MUTED + '">Tes tetap bisa dikerjakan dengan mengetik jawaban.</p>';
    else {
      const k = lisanProses ? 'proses' : lisan.keadaan, aktif = k === 'rekam' || k === 'jeda', langsung = !!K.transkripsiLangsung;
      panelLisan = '<p class="font-body text-body-md text-center ' + MUTED + '">Tekan tombol untuk merekam (maksimal ' + K.rekamMenit + ' menit). Jangan menyebut nama atau nomor telepon.</p>' +
        '<div id="statusLisan" aria-live="polite">' + PerekamLisan.badgeStatus(k, lisan.detik) + '</div>' +
        '<button type="button" data-act="rekam"' + (lisanProses ? ' disabled' : '') + ' aria-label="' + (aktif ? 'Selesai merekam' : 'Mulai rekam jawaban suara') + '" class="w-24 h-24 rounded-full ' + (lisanProses ? U.BTN.off : 'bg-tangerine-accent text-on-tangerine-accent') + ' flex flex-col items-center justify-center gap-1 shadow-md">' +
        icon(lisanProses ? 'progress_activity' : aktif ? 'stop' : 'mic', 'text-headline-lg' + (lisanProses ? ' putar' : '')) + '<span class="font-label text-label-md">' + (lisanProses ? 'Memproses' : aktif ? 'Selesai' : 'Mulai Rekam') + '</span></button>' +
        (aktif ? '<div class="flex flex-wrap justify-center gap-2">' + (rekLisan && rekLisan.bisaJeda() ? btn(k === 'jeda' ? 'Lanjutkan' : 'Jeda', { ic: k === 'jeda' ? 'play_arrow' : 'pause', act: 'jedaRekam' }) : '') + btn('Batal', { ic: 'close', act: 'batalRekam' }) + '</div>' : '') +
        '<div id="batangLisan" class="w-full flex items-end justify-center gap-1.5 h-10" aria-hidden="true">' + PerekamLisan.batangHtml(14) + '</div><p id="waktuRekam" class="font-mono text-mono-sm ' + MUTED + '" aria-live="polite">' + (aktif ? PerekamLisan.waktu(lisan.detik) + ' / ' + PerekamLisan.waktu(K.rekamMenit * 60) : '') + '</p>' +
        (langsung && (teks[no] || '').trim() ? '<div class="w-full flex flex-col gap-1.5"><p class="font-label text-label-md">Hasil transkripsi dipakai untuk:</p>' + PerekamLisan.pilihMode('modeLisan', modeLisan, aktif || lisanProses) + '</div>' : '') +
        (rekamLokal[no] ? '<audio controls controlsList="nodownload" src="' + rekamLokal[no] + '" class="w-full"></audio>' : (adaAudio[no] ? alert('Rekaman soal ini sudah tersimpan.', OK, 'check_circle') : '')) +
        (gagalLisan[no] ? alert(E(gagalLisan[no]), WARN, 'info') : '') +
        '<p class="font-body text-body-md ' + MUTED + '">' + (langsung ? 'Setelah selesai, rekaman langsung diubah menjadi teks di kolom jawaban. Anda bisa mengoreksi ejaan sebelum lanjut.' : 'Rekaman diubah menjadi teks setelah tes selesai.') + '</p>';
    }
    bingkai('<header class="sticky top-0 z-30 ' + SURF + ' border-b ' + LINE + ' px-4 py-3 flex flex-col gap-2.5"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2 flex-wrap min-w-0"><span class="font-mono text-mono-md px-2.5 py-1 rounded ' + LOW + ' border ' + LINE + '">' + E(K.noKandidat) + '</span><span class="px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md">' + E(namaB) + '</span></div>' + U.temaBtn() + '</div>' +
      '<div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded ' + LOW + '"><div class="flex items-center gap-2"><video id="kamera" class="w-10 h-8 rounded object-cover bg-dark-background"></video><span class="font-label text-label-md text-forest-green dark:text-dark-primary">Kamera aktif</span></div><span id="statusSimpan" class="font-mono text-mono-sm ' + MUTED + '">Tersimpan</span></div></header>' +
      '<main class="flex-1 p-4 flex flex-col gap-4 pb-32"><div class="flex flex-col gap-1.5"><div class="flex items-center justify-between"><span class="font-headline text-label-lg ' + HEAD + '">Soal ' + soalNo + ' dari 10</span><span class="font-mono text-mono-sm ' + MUTED + '">' + K.soal.filter(x => teks[x.nomor] || adaAudio[x.nomor]).length + '/10 terjawab</span></div><div class="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"><div class="h-full bg-forest-green rounded-full" style="width:' + soalNo * 10 + '%"></div></div></div>' +
      '<section class="' + CARD + ' p-5 flex flex-col gap-3">' + (k3 ? '<div>' + badge('Soal Keselamatan Kerja', WARN, 'health_and_safety') + '</div>' : '') + '<h1 class="font-headline text-headline-sm text-balance">' + E(s.pertanyaan) + '</h1></section>' +
      '<section class="' + CARD + ' overflow-hidden flex flex-col"><div role="tablist" class="grid grid-cols-2 border-b ' + LINE + ' ' + LOW + '">' + tabBtn('lisan', 'mic', 'Jawab Lisan') + tabBtn('tulis', 'edit_note', 'Ketik Jawaban') + '</div>' +
      (tab === 'lisan' ? '<div class="p-5 flex flex-col items-center gap-4">' + panelLisan + '</div>' :
        '<div class="p-5 flex flex-col gap-3">' + U.field('Ketik Jawaban Anda', U.area('jawaban', teks[no], 6, 'id="jawaban" maxlength="4000" placeholder="Tulis jawaban Anda secara berurutan dan jelas..."')) + '<div class="flex items-center justify-between gap-2"><span class="font-body text-body-md ' + MUTED + '">Tersimpan otomatis</span><span id="hitungKar" class="font-mono text-mono-sm ' + MUTED + '">' + (teks[no] || '').length + ' / 4000</span></div>' +
          (infoLisan[no] ? alert(E(infoLisan[no]), OK, 'record_voice_over') : '') +
          (mik ? btn(K.transkripsiLangsung ? 'Transkripsikan Jawaban Lisan' : 'Rekam Jawaban Lisan', { ic: 'mic', act: 'keLisan', penuh: true }) : '') + '</div>') +
      '</section><div id="kotakAntre"></div><div class="self-start inline-flex items-center gap-2 px-3.5 py-2 rounded-full ' + SURF + ' border ' + LINE + '">' + icon('visibility', 'text-forest-green text-title-md') + '<span id="hitungLanggar" class="font-label text-label-md">Peringatan layar: ' + Proctor.jumlah + '</span></div>' + U.hakCipta() + '</main>' +
      '<footer class="fixed bottom-0 inset-x-0 z-30 ' + SURF + ' border-t ' + LINE + ' p-4"><div class="max-w-2xl mx-auto grid grid-cols-2 gap-3">' + btn('Sebelumnya', { ic: 'arrow_back', act: 'sebelum', mati: soalNo === 1 }) + btn(soalNo === 10 ? 'Selesai' : 'Simpan &amp; Lanjut', { jenis: 'primary', ic: 'arrow_forward', act: 'lanjut' }) + '</div></footer>');
    const ta = document.getElementById('jawaban');
    if (ta) {
      let jeda = null;
      ta.addEventListener('input', () => {
        teks[no] = ta.value; simpanLokal(); document.getElementById('hitungKar').textContent = ta.value.length + ' / 4000';
        clearTimeout(jeda); jeda = setTimeout(() => antreJawaban(no), 2500);
      });
      ta.addEventListener('blur', () => { clearTimeout(jeda); antreJawaban(no); });
    }
    Proctor.pasangVideo(document.getElementById('kamera'));
    gambarAntrean();
    const pm = document.querySelectorAll('[name=modeLisan]');
    pm.forEach(x => x.addEventListener('change', () => { if (x.checked) modeLisan = x.value; }));
  }
  const terantre = {};
  function antreJawaban(no) {
    const t = teks[no] || '';
    if (terantre[no] === t || (terantre[no] === undefined && !t && !(K.jawaban[no] && K.jawaban[no].teks))) return;
    terantre[no] = t;
    Antrean.tambah('jawaban', { nomor: no, teks: t }, 'jawaban|' + no);
  }
  /* v2.2: rekam -> (jeda/lanjut) -> selesai -> transkripsi langsung -> teks masuk kolom jawaban (bisa dikoreksi kandidat) */
  function statusLisan(st) {
    const ganti = st.keadaan !== lisan.keadaan;
    lisan = st;
    if (ganti) return ruang();
    const el = document.getElementById('statusLisan'), w = document.getElementById('waktuRekam');
    if (el) el.innerHTML = PerekamLisan.badgeStatus(lisanProses ? 'proses' : st.keadaan, st.detik);
    if (w && (st.keadaan === 'rekam' || st.keadaan === 'jeda')) w.textContent = PerekamLisan.waktu(st.detik) + ' / ' + PerekamLisan.waktu(K.rekamMenit * 60);
  }
  async function rekam() {
    if (lisanProses) return;
    if (rekLisan && (rekLisan.keadaan === 'rekam' || rekLisan.keadaan === 'jeda')) return rekLisan.selesai();
    const no = K.soal[soalNo - 1].nomor;
    rekLisan = PerekamLisan.Perekam({
      aliran: () => Proctor.aliran, maksDetik: K.rekamMenit * 60, batang: () => document.getElementById('batangLisan'),
      onStatus: statusLisan, onBatas: () => U.toast('Batas ' + K.rekamMenit + ' menit tercapai. Rekaman dihentikan otomatis.'),
      onSelesai: (blob, mime, durasi) => prosesLisan(no, blob, mime, durasi)
    });
    try { await rekLisan.mulai(); delete gagalLisan[no]; }
    catch (e) {
      rekLisan = null;
      if (e.name === 'NotAllowedError' || e.name === 'NotFoundError' || e.name === 'TidakDidukung') { mik = false; tab = 'tulis'; U.toast('Mikrofon tidak bisa dipakai. Silakan ketik jawaban.', true); }
      else U.toast('Rekaman tidak bisa dimulai: ' + e.message, true);
      ruang();
    }
  }
  async function prosesLisan(no, blob, mime, durasi) {
    rekamLokal[no] = URL.createObjectURL(blob); adaAudio[no] = true;
    const data = await U.b64(blob);
    if (!K.transkripsiLangsung) {                           // AI dimatikan Admin: audio dikirim lewat antrean seperti v2.1
      await Antrean.tambah('audio', { nomor: no, mime, data }, 'audio|' + no);
      infoLisan[no] = ''; if (K.soal[soalNo - 1].nomor === no) ruang();
      return;
    }
    lisanProses = true; ruang();
    const mode = (teks[no] || '').trim() ? modeLisan : 'timpa';
    try {
      const r = await panggil('tes.transkripsi', { nomor: no, mime, data, durasi: Math.round(durasi) }, { requestId: idAcak(), ulang: 2 });
      if (r.teks) {
        teks[no] = PerekamLisan.gabung(teks[no], r.teks, mode).slice(0, 4000); simpanLokal(); antreJawaban(no);
        infoLisan[no] = 'Hasil transkripsi AI sudah ' + (mode === 'tambah' ? 'ditambahkan ke' : 'dimasukkan ke') + ' kolom jawaban. Periksa dan koreksi ejaan bila perlu.';
        delete gagalLisan[no];
        if (K.soal[soalNo - 1].nomor === no) tab = 'tulis';
      } else gagalLisan[no] = r.pesan || 'Teks belum bisa dibuat. Rekaman Anda tersimpan; silakan ketik jawaban.';
    } catch (e) {
      if (e.code === 'JARINGAN' || e.code === 'SIBUK') {
        await Antrean.tambah('audio', { nomor: no, mime, data }, 'audio|' + no);   // tidak hilang: dikirim saat sinyal pulih, teks dibuat HRD
        gagalLisan[no] = 'Sinyal lemah: rekaman disimpan di perangkat dan dikirim otomatis. Teksnya dibuat HRD; Anda boleh mengetik jawaban.';
      } else gagalLisan[no] = e.message;
    } finally {
      lisanProses = false;
      if (K.soal[soalNo - 1].nomor === no) ruang();
    }
  }
  function pindahSoal(delta) {
    if (sibukLisan()) { U.toast(lisanProses ? 'Tunggu transkripsi selesai.' : 'Selesaikan atau batalkan rekaman terlebih dahulu.', true); return; }
    antreJawaban(K.soal[soalNo - 1].nomor);
    if (soalNo + delta > 10) return ringkasan();
    soalNo = Math.max(1, soalNo + delta);
    ruang();
  }

  /* ---------- 3. Ringkasan, tanda tangan, terkunci ---------- */
  function ringkasan() {
    if (!sudahRingkas) { sudahRingkas = true; Antrean.tambah('kejadian', { jenis: 'sampai_ringkasan', waktu: new Date().toISOString() }); }
    const kosong = K.soal.filter(s => !teks[s.nomor] && !adaAudio[s.nomor]).map(s => s.nomor);
    const grid = K.soal.map(s => { const ada = !kosong.includes(s.nomor); return '<li><button type="button" data-act="keSoal" data-arg="' + s.nomor + '" class="w-full min-h-[44px] rounded font-mono text-mono-md ' + (ada ? OK : WARN) + '">' + s.nomor + (ada ? '' : ' !') + '</button></li>'; }).join('');
    bingkai(kepala('No. ' + K.noKandidat) + '<main class="flex-1 p-4 flex flex-col gap-4"><section class="' + SURF + ' border ' + LINE + ' rounded-lg p-5 flex flex-col gap-4">' +
      '<div>' + badge((10 - kosong.length) + '/10 Soal Terjawab', kosong.length ? WARN : OK) + '</div><h1 class="font-headline text-headline-sm ' + HEAD + '">Ringkasan Kelengkapan Jawaban</h1><ol class="grid grid-cols-5 gap-2">' + grid + '</ol>' +
      (kosong.length ? alert('Soal nomor ' + kosong.join(', ') + ' belum dijawab. Sebaiknya lengkapi dulu.') + btn('Kembali ke Soal ' + kosong[0], { jenis: 'accent', ic: 'edit', act: 'keSoal', arg: kosong[0], penuh: true }) : btn('Periksa Lagi Soal 1', { ic: 'edit', act: 'keSoal', arg: 1, penuh: true })) +
      btn('Lanjut ke Tanda Tangan', { jenis: 'primary', ic: 'draw', act: 'ttd', penuh: true }) + '</section></main>');
    if (!kosong.length) tandaTangan();
  }
  let ttdFoto = null, goresan = 0;
  function tandaTangan() {
    const d = document.createElement('dialog');
    d.id = 'modalTtd'; d.setAttribute('aria-labelledby', 'judulTtd');
    d.className = 'rounded-lg p-5 w-[94vw] max-w-lg ' + SURF + ' text-light-on-surface dark:text-dark-on-surface';
    d.innerHTML = '<div class="flex flex-col gap-4"><h1 id="judulTtd" class="font-headline text-headline-sm ' + HEAD + '">Verifikasi Akhir &amp; Tanda Tangan Lembar Jawaban</h1><p class="font-body text-body-md ' + MUTED + '">Tanda tangan ditempelkan pada arsip lembar jawaban sebelum sesi dikunci permanen.</p>' +
      '<p class="font-label text-label-md">Opsi 1: Goresan di layar sentuh atau mouse</p><canvas id="kanvasTtd" width="600" height="220" class="w-full rounded-md border-2 border-dashed ' + LINE + ' bg-white" style="touch-action:none" aria-label="Area tanda tangan"></canvas>' +
      '<div class="grid grid-cols-2 gap-3">' + btn('Ulangi', { ic: 'ink_eraser', act: 'hapusTtd' }) + '<label class="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded border ' + LINE + ' font-label text-label-md cursor-pointer text-center">' + icon('add_a_photo', 'text-title-md') + 'Unggah Foto<input id="fotoTtd" type="file" accept="image/*" class="sr-only"></label></div>' +
      btn('Selesaikan &amp; Kirim Seluruh Jawaban', { jenis: 'primary', ic: 'send', act: 'kirim', penuh: true }) + btn('Kembali', { act: 'tutupTtd', penuh: true }) + '<p id="statusKirim" class="font-body text-body-md ' + MUTED + '" aria-live="polite"></p></div>';
    akar.appendChild(d); Proctor.abaikan(1500); d.showModal();
    ttdFoto = null; goresan = 0;
    const c = document.getElementById('kanvasTtd'), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.lineWidth = 3.5; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#451A03';
    let turun = false, lalu = null;
    const titik = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    c.addEventListener('pointerdown', e => { if (ttdFoto) return; turun = true; lalu = titik(e); c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!turun) return; const p = titik(e); x.beginPath(); x.moveTo(lalu[0], lalu[1]); x.lineTo(p[0], p[1]); x.stroke(); goresan += Math.hypot(p[0] - lalu[0], p[1] - lalu[1]); lalu = p; });
    ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, () => { turun = false; }));
    const f = document.getElementById('fotoTtd');
    f.addEventListener('click', () => Proctor.abaikan(120000));
    f.addEventListener('change', async () => {
      if (!f.files[0]) return;
      ttdFoto = await U.kompres(f.files[0], 900, 600 * 1024);
      const i = await U.muatGambar(ttdFoto), s = Math.min(c.width / i.width, c.height / i.height);
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, (c.width - i.width * s) / 2, (c.height - i.height * s) / 2, i.width * s, i.height * s);
      Proctor.abaikan(1500);
    });
  }
  async function kirim(tombol) {
    if (!ttdFoto && goresan < 120) { U.toast('Tanda tangan masih kosong.', true); return; }
    const c = document.getElementById('kanvasTtd'), ttd = c.toDataURL('image/png').split(',')[1];
    const status = document.getElementById('statusKirim');
    await U.jalan(tombol, async () => {
      sedangKirim = true;
      status.textContent = 'Mengirim sisa jawaban. Jangan tutup halaman ini…';
      await tunda(Math.random() * 4500);
      if (!await Antrean.kosongkan(120000)) { sedangKirim = false; status.textContent = 'Belum terkirim. Tunggu sinyal lalu tekan kirim lagi; jawaban Anda aman di perangkat.'; throw new Error('Masih ada data yang belum terkirim.'); }
      let hasil;
      try { hasil = await panggil('tes.kirim', { ttd, ttdMime: 'image/png' }, { ulang: 5, requestId: 'kirim-' + K.noKandidat }); }
      catch (e) { sedangKirim = false; status.textContent = 'Belum terkirim. Tekan kirim lagi saat sinyal baik.'; throw e; }
      await Antrean.bersihkan();
      try { localStorage.removeItem(kunciLokal()); } catch (e) {}
      terimaKasih((hasil && hasil.jadwal) || '');
    });
  }
  /* v2.0: setelah Interview Online terkirim, kandidat langsung memilih jadwal Interview Offline lewat tautan pribadi (berlaku 7 hari) */
  const kotakJadwal = url => url ? '<div class="w-full p-4 rounded-md border-2 border-forest-green flex flex-col gap-3 text-left"><p class="font-label text-label-lg">Langkah berikutnya: pilih jadwal Interview Offline (tatap muka)</p><p class="font-body text-body-md ' + MUTED + '">Tautan pribadi ini berlaku 7 hari. Simpan atau buka sekarang untuk memilih tanggal & jam yang tersedia.</p><div class="flex flex-wrap gap-2">' + btn('Pilih Jadwal Sekarang', { jenis: 'accent', ic: 'event', href: url }) + btn('Salin Tautan Jadwal', { ic: 'content_copy', act: 'salinJadwal', arg: url }) + '</div></div>'
    : '<div class="w-full flex flex-col gap-2">' + btn('Pilih / Lihat Jadwal Interview Offline', { ic: 'event', act: 'mintaJadwal', penuh: true }) + '</div>';
  async function mintaJadwal(tombol) {
    await U.jalan(tombol, async () => {
      const r = await panggil('tes.kirim', {}, { ulang: 2 });
      if (r && r.jadwal) location.href = r.jadwal;
      else U.toast('Jadwal Anda sudah dipilih atau belum dibuka HRD. Gunakan tautan jadwal yang sudah Anda terima, atau hubungi HRD.', true);
    });
  }
  function terimaKasih(jadwal) {
    Proctor.selesai(); document.body.classList.remove('select-none');
    bingkai('<main class="flex-1 p-4 flex items-center"><section class="' + SURF + ' border ' + LINE + ' rounded-lg p-6 sm:p-8 shadow-md flex flex-col items-center text-center gap-5 w-full"><div class="flex w-full items-center justify-between">' + U.logo('h-9') + U.temaBtn() + '</div><div class="w-16 h-16 rounded-full ' + OK + ' flex items-center justify-center">' + icon('task_alt', 'text-headline-lg') + '</div>' +
      '<h1 class="font-headline text-headline-md ' + HEAD + ' text-balance">Terima Kasih Telah Mengikuti Interview</h1><p class="font-body text-body-lg">Data dan jawaban Anda telah berhasil terkirim ke Tim HRD PT. Agri Wangi Sentosa.</p>' +
      '<div class="w-full p-4 rounded-md ' + LOW + ' border ' + LINE + ' flex flex-col gap-2 text-left"><div class="flex justify-between gap-2"><span class="font-label text-label-md ' + MUTED + '">Nomor Kandidat</span><span class="font-mono text-mono-md">' + E(K.noKandidat) + '</span></div><div class="flex justify-between gap-2"><span class="font-label text-label-md ' + MUTED + '">Status Sesi</span><span class="font-label text-label-md text-forest-green dark:text-dark-primary">Terkunci</span></div></div>' +
      kotakJadwal(jadwal) + '<p class="font-body text-body-md ' + MUTED + '">' + (jadwal ? 'Bila slot belum cocok atau habis, Tim HRD akan menghubungi Anda.' : 'Anda dapat menutup halaman ini. Tim HRD akan menghubungi Anda untuk tahap selanjutnya.') + '</p></section></main>');
  }

  const AKSI = {
    muat: () => muat(false), pindah: () => muat(true), salinTautan: () => U.salin(location.href),
    izin: mintaIzin, mulai: mulaiTes,
    tabJawab: (t, arg) => { if (sibukLisan()) return U.toast(lisanProses ? 'Tunggu transkripsi selesai.' : 'Selesaikan atau batalkan rekaman terlebih dahulu.', true); antreJawaban(K.soal[soalNo - 1].nomor); tab = arg; ruang(); },
    rekam, keLisan: () => { antreJawaban(K.soal[soalNo - 1].nomor); tab = 'lisan'; ruang(); },
    jedaRekam: () => { if (!rekLisan) return; rekLisan.keadaan === 'jeda' ? rekLisan.lanjut() : rekLisan.jeda(); },
    batalRekam: () => { if (rekLisan) rekLisan.batal(); }, sebelum: () => pindahSoal(-1), lanjut: () => pindahSoal(1),
    keSoal: (t, arg) => { if (sibukLisan()) return U.toast('Selesaikan rekaman terlebih dahulu.', true); soalNo = K.soal.findIndex(s => s.nomor === Number(arg)) + 1; ruang(); },
    ttd: tandaTangan, tutupTtd: () => document.getElementById('modalTtd').remove(),
    hapusTtd: () => { const c = document.getElementById('kanvasTtd'), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); ttdFoto = null; goresan = 0; },
    kirim, mintaJadwal, salinJadwal: (t, url) => U.salin(url)
  };
  akar.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (t && AKSI[t.dataset.act]) AKSI[t.dataset.act](t, t.dataset.arg);
  });
  muat(false);
})();
