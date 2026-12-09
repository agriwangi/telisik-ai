/* Interview Kandidat v2.0 — formulir lamaran publik per lowongan: data diri, lampiran PDF/JPG/PNG (maks 2 MB, maks 5), persetujuan data, nomor registrasi otomatis */
(function () {
  const { E, icon, btn, field, input, area, select, alert, SURF, LOW, LINE, MUTED, HEAD, OK, NETRAL } = U;
  const akar = document.getElementById('akar');
  const id = new URLSearchParams(location.search).get('id') || '';
  const MAKS = 2 * 1048576, JUMLAH = 5;
  const rid = idAcak();                           /* satu formulir = satu requestId: kirim ganda tidak membuat lamaran ganda */
  let L = null, info = null, lampiran = {}, sedang = false;

  const kepala = () => '<header class="sticky top-0 z-30 ' + SURF + ' border-b ' + LINE + ' px-4 py-3 flex items-center justify-between gap-3"><a href="index.html#karir" class="flex items-center gap-2.5 min-w-0">' + U.logo('h-8') + '<div class="min-w-0"><p class="font-headline text-title-md ' + HEAD + ' leading-tight">Lowongan Kerja</p><p class="font-label text-label-md ' + MUTED + '">' + E((info && info.perusahaan) || 'PT. Agri Wangi Sentosa') + '</p></div></a>' + U.temaBtn() + '</header>';
  const bingkai = isi => { akar.innerHTML = '<div class="min-h-screen flex flex-col max-w-3xl mx-auto">' + kepala() + '<main class="flex-1 p-4 flex flex-col gap-5">' + isi + '</main>' + U.hakCipta('px-4 py-3') + '</div>'; window.scrollTo(0, 0); };
  const tglID = s => s ? new Date(s + 'T00:00:00+07:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '–';
  const paragraf = t => E(t || '').split(/\n+/).filter(Boolean).map(x => '<p class="font-body text-body-md">' + x + '</p>').join('');
  const labelDok = j => ((info.jenisDokumen || []).find(x => x.jenis === j) || {}).label || j;

  async function muat() {
    bingkai(U.memuat('Membuka lowongan…'));
    try { info = await api('karir.daftar', {}, { ulang: 2 }); }
    catch (e) { return bingkai(U.keadaan('Lowongan belum bisa dimuat', 'cloud_off', E(e.message), btn('Coba Lagi', { jenis: 'accent', ic: 'refresh', id: 'ulang' }))), document.getElementById('ulang').addEventListener('click', muat); }
    L = (info.lowongan || []).find(x => x.id === id);
    if (!L) return bingkai(U.keadaan('Lowongan tidak ditemukan', 'work_off', 'Lowongan ini sudah ditutup atau tautannya salah. Lihat lowongan lain yang masih dibuka.', btn('Lihat Lowongan', { jenis: 'accent', ic: 'arrow_back', href: 'index.html#karir' })));
    document.title = 'Lamar: ' + L.judul + ' — Interview Kandidat';
    gambar();
  }
  function gambar() {
    const detail = '<section class="' + SURF + ' border ' + LINE + ' rounded-lg p-5 flex flex-col gap-4"><div class="flex flex-col gap-1"><span class="font-label text-label-md ' + MUTED + '">' + E(L.level) + ' · ' + E(L.divisi) + '</span><h1 class="font-headline text-headline-md ' + HEAD + ' text-balance">' + E(L.judul) + '</h1></div>' +
      '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' + [['Posisi', L.posisi], ['Lokasi', L.lokasi], ['Kebutuhan', L.kebutuhan + ' orang'], ['Batas akhir', tglID(L.batasAkhir)]].map(x => '<div class="p-2 rounded ' + LOW + ' min-w-0"><p class="font-label text-label-sm ' + MUTED + '">' + x[0] + '</p><p class="font-body text-body-md break-words">' + E(x[1]) + '</p></div>').join('') + '</div>' +
      '<details open class="flex flex-col gap-2"><summary class="cursor-pointer font-label text-label-lg min-h-[44px] flex items-center">Deskripsi pekerjaan</summary>' + paragraf(L.deskripsi) + '</details>' +
      '<details open><summary class="cursor-pointer font-label text-label-lg min-h-[44px] flex items-center">Persyaratan</summary>' + paragraf(L.persyaratan) + '</details>' +
      (L.benefit ? '<details><summary class="cursor-pointer font-label text-label-lg min-h-[44px] flex items-center">Benefit</summary>' + paragraf(L.benefit) + '</details>' : '') + '</section>';
    const dok = (L.dokumen || []).map(d => '<div class="p-3 rounded border ' + LINE + ' flex flex-col gap-2 min-w-0"><label class="flex flex-col gap-1.5"><span class="font-label text-label-md">' + E(labelDok(d.jenis)) + (d.wajib ? ' <span class="text-on-warning-container">(wajib)</span>' : ' (opsional)') + '</span>' +
      '<input type="file" data-lampiran="' + d.jenis + '" accept="' + (d.jenis === 'foto' ? 'image/jpeg,image/png' : 'application/pdf,image/jpeg,image/png') + '" class="' + U.INPUT + '"></label><p data-status="' + d.jenis + '" class="font-body text-body-md ' + MUTED + '">' + (lampiran[d.jenis] ? 'Siap: ' + E(lampiran[d.jenis].nama) + ' · ' + U.ukuran(lampiran[d.jenis].ukuran) : (d.jenis === 'foto' ? 'JPG/PNG, maks 2 MB' : 'PDF/JPG/PNG, maks 2 MB')) + '</p></div>').join('');
    const formHtml = '<section class="' + SURF + ' border ' + LINE + ' rounded-lg p-5 flex flex-col gap-4"><h2 class="font-headline text-title-lg ' + HEAD + '">Formulir Lamaran</h2>' +
      '<form id="fLamar" novalidate class="flex flex-col gap-4"><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      field('Nama lengkap (sesuai KTP)', input('nama', '', 'text', 'autocomplete="name" maxlength="100" required')) + field('NIK (16 angka)', input('nik', '', 'text', 'inputmode="numeric" maxlength="16" pattern="\\d{16}" autocomplete="off" required')) +
      field('No. WhatsApp / HP', input('hp', '', 'tel', 'inputmode="tel" autocomplete="tel" placeholder="08xxxxxxxxxx" required')) + field('Email (opsional)', input('email', '', 'email', 'autocomplete="email"'), 'Konfirmasi & undangan juga dikirim ke email ini.') +
      field('Pendidikan terakhir', select('pendidikan', [['', 'Pilih pendidikan']].concat((info.pendidikan || []).map(x => [x, x])), '', 'required')) + field('Domisili', input('domisili', '', 'text', 'maxlength="120" placeholder="Kecamatan / kota" required')) + '</div>' +
      field('Pengalaman kerja (opsional)', area('pengalaman', '', 3, 'maxlength="1000" placeholder="Contoh: 2 tahun pemetik teh di kebun X; pernah ikut pelatihan K3"')) +
      '<div aria-hidden="true" class="absolute -left-[9999px] w-px h-px overflow-hidden"><label>Situs web<input type="text" name="situs" tabindex="-1" autocomplete="off"></label></div>' +
      (dok ? '<fieldset class="flex flex-col gap-2 min-w-0"><legend class="font-label text-label-lg mb-1">Lampiran berkas</legend>' + dok + '</fieldset>' : '') +
      '<label class="flex items-start gap-3 min-h-[44px] font-body text-body-md"><input type="checkbox" name="setuju" class="mt-1 w-5 h-5 rounded text-forest-green shrink-0"><span>Saya menyatakan data ini benar dan menyetujui ' + E(info.perusahaan) + ' memproses data & berkas saya untuk keperluan rekrutmen. Data tidak dibagikan ke pihak lain dan nama, HP, serta email tidak dikirim ke AI.</span></label>' +
      '<div id="pesanLamar"></div>' + btn('Kirim Lamaran', { jenis: 'accent', ic: 'send', penuh: true, id: 'tombolKirim' }) +
      '<p class="font-body text-body-md ' + MUTED + ' text-center">Rekrutmen tidak dipungut biaya apa pun. Waspadai penipuan yang mengatasnamakan perusahaan.</p></form></section>';
    bingkai('<a href="index.html#karir" class="self-start inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg underline">' + icon('arrow_back', 'text-title-md') + 'Semua lowongan</a>' + detail + formHtml);
    akar.querySelectorAll('[data-lampiran]').forEach(inp => inp.addEventListener('change', () => pilihBerkas(inp)));
    document.getElementById('tombolKirim').addEventListener('click', e => kirim(e.currentTarget));
  }
  const status = (jenis, teks, galat) => { const el = akar.querySelector('[data-status="' + jenis + '"]'); if (el) { el.textContent = teks; el.className = 'font-body text-body-md ' + (galat ? 'text-on-warning-container font-label' : MUTED); } };
  async function pilihBerkas(inp) {
    const jenis = inp.dataset.lampiran, f = inp.files[0];
    delete lampiran[jenis];
    if (!f) return status(jenis, 'Belum dipilih.');
    const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name), gambar = /^image\/(jpeg|png)$/.test(f.type);
    if (!pdf && !gambar) { inp.value = ''; return status(jenis, 'Format tidak didukung. Pilih PDF, JPG, atau PNG.', true); }
    if (jenis === 'foto' && pdf) { inp.value = ''; return status(jenis, 'Pas foto harus JPG atau PNG.', true); }
    try {
      let data, ukuran = f.size, nama = f.name.replace(/[^\w.\- ]/g, '_').slice(0, 80);
      if (pdf) {
        if (f.size > MAKS) { inp.value = ''; return status(jenis, 'PDF lebih dari 2 MB (' + U.ukuran(f.size) + '). Perkecil berkas lalu pilih lagi.', true); }
        data = await U.b64(f);
      } else if (f.size > MAKS) {                 /* foto besar dari kamera HP diperkecil otomatis di perangkat */
        status(jenis, 'Memperkecil foto…');
        const url = await U.kompres(f, 2000, MAKS * 0.95, 'image/jpeg');
        data = url.split(',')[1]; ukuran = Math.round(data.length * 0.75); nama = nama.replace(/\.\w+$/, '') + '.jpg';
      } else data = await U.b64(f);
      lampiran[jenis] = { jenis, nama, data, ukuran };
      status(jenis, 'Siap: ' + nama + ' · ' + U.ukuran(ukuran));
    } catch (e) { inp.value = ''; status(jenis, 'Berkas tidak bisa dibaca. Coba berkas lain.', true); }
  }
  function periksa(f) {
    if (!/^[A-Za-z .,'\-]{3,100}$/.test(f.nama.trim())) return 'Nama lengkap hanya huruf (3–100 karakter).';
    if (!/^\d{16}$/.test(f.nik.trim())) return 'NIK harus 16 angka sesuai KTP.';
    const hp = f.hp.replace(/[^\d+]/g, '').replace(/^\+?62/, '0').replace(/^8/, '08');
    if (!/^0\d{8,13}$/.test(hp)) return 'Nomor WhatsApp/HP tidak valid (contoh 081234567890).';
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) return 'Email tidak valid.';
    if (!f.pendidikan) return 'Pilih pendidikan terakhir.';
    if (!f.domisili.trim()) return 'Isi domisili.';
    const kurang = (L.dokumen || []).filter(d => d.wajib && !lampiran[d.jenis]);
    if (kurang.length) return 'Lampiran wajib belum dipilih: ' + kurang.map(d => labelDok(d.jenis)).join(', ') + '.';
    if (Object.keys(lampiran).length > JUMLAH) return 'Maksimal ' + JUMLAH + ' lampiran.';
    if (!f.setuju) return 'Centang persetujuan pemrosesan data terlebih dahulu.';
    return '';
  }
  async function kirim(tombol) {
    if (sedang) return;
    const f = U.form(document.getElementById('fLamar')), pesan = document.getElementById('pesanLamar'), salah = periksa(f);
    if (salah) { pesan.innerHTML = alert(E(salah)); pesan.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    pesan.innerHTML = '';
    sedang = true;
    const hasil = await U.jalan(tombol, () => api('karir.lamar', { idLowongan: L.id, nama: f.nama.trim(), nik: f.nik.trim(), hp: f.hp.trim(), email: f.email.trim(), pendidikan: f.pendidikan, pengalaman: f.pengalaman.trim(), domisili: f.domisili.trim(), setuju: f.setuju === true, situs: f.situs,
      lampiran: Object.values(lampiran).map(x => ({ jenis: x.jenis, nama: x.nama, data: x.data })) }, { requestId: rid, ulang: 3, batas: 180000 }));
    sedang = false;
    if (hasil) sukses(hasil);
  }
  function sukses(r) {
    bingkai('<section class="' + SURF + ' border ' + LINE + ' rounded-lg p-6 sm:p-8 shadow-md flex flex-col items-center text-center gap-5"><div class="w-16 h-16 rounded-full ' + OK + ' flex items-center justify-center">' + icon('task_alt', 'text-headline-lg') + '</div>' +
      '<h1 class="font-headline text-headline-md ' + HEAD + ' text-balance">Lamaran Terkirim</h1><p class="font-body text-body-lg">Terima kasih telah melamar <strong>' + E(r.judul) + '</strong> di ' + E(r.perusahaan) + '.</p>' +
      '<div class="w-full p-5 rounded-md ' + LOW + ' border-2 border-forest-green flex flex-col items-center gap-2"><span class="font-label text-label-md ' + MUTED + '">Nomor Registrasi Anda</span><span id="noReg" class="font-mono text-headline-md tracking-wider">' + E(r.noRegistrasi) + '</span>' + btn('Salin Nomor', { ic: 'content_copy', id: 'salinNo' }) + '</div>' +
      alert('Simpan nomor ini (tangkap layar). Status awal: <strong>Menunggu Verifikasi</strong>. Bila lolos administrasi, undangan Interview Online dikirim melalui WhatsApp' + (r.emailTerkirim ? ' dan email' : '') + '.', NETRAL, 'info') +
      '<a href="index.html#karir" class="min-h-[44px] inline-flex items-center gap-1.5 font-label text-label-lg underline">' + icon('arrow_back', 'text-title-md') + 'Kembali ke daftar lowongan</a></section>');
    document.getElementById('salinNo').addEventListener('click', () => U.salin(r.noRegistrasi));
  }
  if (!id) bingkai(U.keadaan('Lowongan tidak dipilih', 'work_off', 'Buka daftar lowongan lalu tekan Lamar.', btn('Lihat Lowongan', { jenis: 'accent', href: 'index.html#karir' })));
  else muat();
})();
