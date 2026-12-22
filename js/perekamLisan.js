/* Interview Kandidat v2.3 — perekam jawaban lisan bersama (Interview Online sisi kandidat & Interview Offline sisi pewawancara).
   MediaRecorder hemat (opus/aac ±32 kbps: 3 menit ≈ 0,7 MB), jeda/lanjutkan, indikator suara, batas durasi, panduan izin mikrofon,
   serta penyiapan berkas unggahan (mp3/m4a/wav/ogg/webm; WAV besar diperkecil menjadi 16 kHz mono di perangkat). Tanpa pustaka luar. */
(function () {
  const { E, icon, btn, badge, OK, WARN, NETRAL, LOW, LINE, MUTED } = U;
  const TIPE = ['audio/webm;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
  const BITRATE = 32000;                                   // 32 kbps mono: ringan untuk sinyal lapangan
  const MAKS_UNGGAH = 10 * 1024 * 1024;                     // sama dengan batas server (RK_MAKS_OFFLINE)
  const EKS = { mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', webm: 'audio/webm' };
  const waktu = d => String(Math.floor(d / 60)).padStart(2, '0') + ':' + String(Math.floor(d % 60)).padStart(2, '0');
  const tipeDukung = () => window.MediaRecorder ? (TIPE.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '') : null;
  const didukung = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  /* Panduan ramah bila izin mikrofon ditolak / perangkat tidak ada */
  function panduanIzin(e) {
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent), android = /Android/i.test(navigator.userAgent);
    const nama = e && e.name;
    let judul = 'Mikrofon belum diizinkan', isi;
    if (nama === 'NotFoundError' || nama === 'OverconstrainedError') { judul = 'Mikrofon tidak ditemukan'; isi = 'Pastikan mikrofon/headset terpasang dan tidak dipakai aplikasi lain, lalu coba lagi.'; }
    else if (nama === 'NotReadableError') { judul = 'Mikrofon sedang dipakai aplikasi lain'; isi = 'Tutup aplikasi telepon, WhatsApp call, Zoom, atau perekam suara lain, lalu coba lagi.'; }
    else if (!window.isSecureContext) { judul = 'Halaman tidak aman'; isi = 'Mikrofon hanya bisa dipakai lewat alamat https. Buka aplikasi dari tautan resmi.'; }
    else if (!didukung()) { judul = 'Peramban belum mendukung perekaman'; isi = 'Gunakan Chrome terbaru (Android/PC) atau Safari terbaru (iPhone). Anda tetap bisa mengetik jawaban.'; }
    else isi = ios ? 'iPhone: buka <b>Pengaturan → Safari → Mikrofon → Izinkan</b>, atau ketuk <b>aA</b> di bilah alamat → <b>Pengaturan Situs Web</b> → Mikrofon → Izinkan. Lalu muat ulang halaman.'
      : android ? 'Android (Chrome): ketuk ikon <b>gembok/pengaturan</b> di kiri bilah alamat → <b>Izin</b> → <b>Mikrofon</b> → <b>Izinkan</b>. Lalu muat ulang halaman. Bila dibuka dari WhatsApp/Instagram, buka di Chrome.'
        : 'Laptop/PC: klik ikon <b>gembok</b> di kiri bilah alamat → <b>Mikrofon</b> → <b>Izinkan</b>, lalu muat ulang halaman. Periksa juga izin mikrofon di pengaturan privasi Windows/macOS.';
    return U.alert('<strong>' + judul + '.</strong> ' + isi, WARN, 'mic_off');
  }

  /* Perekam: satu rekaman per pemanggilan mulai(). aliran = MediaStream yang sudah ada (mis. kamera+mik ruang tes) atau null (minta izin sendiri). */
  function Perekam(o) {
    const st = { rec: null, aliran: null, milikSendiri: false, potong: [], mulai: 0, jedaMulai: 0, jedaTotal: 0, tik: null, ctx: null, anal: null, raf: 0, keadaan: 'siap' };
    const detik = () => st.mulai ? ((st.keadaan === 'jeda' ? st.jedaMulai : Date.now()) - st.mulai - st.jedaTotal) / 1000 : 0;
    const lapor = () => o.onStatus && o.onStatus({ keadaan: st.keadaan, detik: detik() });
    function meter() {
      if (!st.anal || !o.batang) return;
      const data = new Uint8Array(st.anal.fftSize);
      const putar = () => {
        if (!st.anal) return;
        st.anal.getByteTimeDomainData(data);
        let jml = 0; for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; jml += v * v; }
        const db = 20 * Math.log10(Math.sqrt(jml / data.length) + 1e-6), rms = Math.max(0, Math.min(1, (db + 60) / 50));   // skala desibel: -60 dB = diam, -10 dB = keras
        const el = o.batang(); if (el) Array.from(el.children).forEach((b, i) => { const t = st.keadaan === 'rekam' ? Math.max(0.12, Math.min(1, rms * (0.55 + 0.45 * Math.abs(Math.sin(Date.now() / 140 + i))))) : 0.12; b.style.transform = 'scaleY(' + t.toFixed(2) + ')'; });
        st.raf = requestAnimationFrame(putar);
      };
      putar();
    }
    function bersih() {
      clearInterval(st.tik); st.tik = null; cancelAnimationFrame(st.raf); st.anal = null;
      if (st.ctx) { try { st.ctx.close(); } catch (e) {} st.ctx = null; }
      if (st.milikSendiri && st.aliran) st.aliran.getTracks().forEach(t => t.stop());
      st.aliran = null;
    }
    const obj = {
      get keadaan() { return st.keadaan; }, detik,
      async mulai() {
        if (st.keadaan === 'rekam' || st.keadaan === 'jeda') return;
        if (!didukung()) throw Object.assign(new Error('Peramban belum mendukung perekaman.'), { name: 'TidakDidukung' });
        let trek = o.aliran && o.aliran() ? o.aliran().getAudioTracks().filter(t => t.readyState === 'live') : [];
        if (trek.length) { st.aliran = new MediaStream(trek); st.milikSendiri = false; }
        else { st.aliran = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); st.milikSendiri = true; }
        const tipe = tipeDukung();
        st.potong = []; st.jedaTotal = 0; st.mulai = Date.now();
        st.rec = new MediaRecorder(st.aliran, Object.assign({ audioBitsPerSecond: BITRATE }, tipe ? { mimeType: tipe } : {}));
        st.rec.ondataavailable = e => { if (e.data && e.data.size) st.potong.push(e.data); };
        st.rec.onstop = () => {
          const d = detik(), mime = (st.rec.mimeType || tipe || 'audio/webm').split(';')[0], blob = new Blob(st.potong, { type: mime }), batal = st.batal;
          bersih(); st.keadaan = 'siap'; st.mulai = 0; st.batal = false; lapor();
          if (!batal && blob.size && o.onSelesai) o.onSelesai(blob, mime, d);
        };
        try { st.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (st.ctx.state === 'suspended' && st.ctx.resume) st.ctx.resume(); st.anal = st.ctx.createAnalyser(); st.anal.fftSize = 512; st.ctx.createMediaStreamSource(st.aliran).connect(st.anal); } catch (e) { st.anal = null; }
        st.rec.start(1000);
        st.keadaan = 'rekam'; lapor(); meter();
        st.tik = setInterval(() => { lapor(); if (detik() >= o.maksDetik && st.rec && st.rec.state !== 'inactive') { if (o.onBatas) o.onBatas(); obj.selesai(); } }, 250);
      },
      jeda() { if (st.rec && st.rec.state === 'recording' && st.rec.pause) { st.rec.pause(); st.keadaan = 'jeda'; st.jedaMulai = Date.now(); lapor(); } },
      lanjut() { if (st.rec && st.rec.state === 'paused') { st.rec.resume(); st.jedaTotal += Date.now() - st.jedaMulai; st.keadaan = 'rekam'; lapor(); } },
      selesai() { if (st.rec && st.rec.state !== 'inactive') { if (st.keadaan === 'jeda') { st.jedaTotal += Date.now() - st.jedaMulai; st.keadaan = 'rekam'; } st.rec.stop(); } },
      batal() { if (st.rec && st.rec.state !== 'inactive') { st.batal = true; st.rec.stop(); } else bersih(); },
      bisaJeda: () => !!(window.MediaRecorder && MediaRecorder.prototype.pause)
    };
    return obj;
  }

  /* ---------- berkas unggahan (mode offline) ---------- */
  function mimeBerkas(file) {
    const eks = (file.name.split('.').pop() || '').toLowerCase(), t = String(file.type || '').toLowerCase();
    if (EKS[eks]) return eks === 'wav' ? 'audio/wav' : EKS[eks];
    if (/^audio\//.test(t)) return t.split(';')[0];
    return '';
  }
  function durasiBerkas(url) {
    return new Promise(res => { const a = document.createElement('audio'); let s = false; const sel = v => { if (!s) { s = true; res(v); } };
      a.preload = 'metadata'; a.onloadedmetadata = () => sel(isFinite(a.duration) ? a.duration : 0); a.onerror = () => sel(0); setTimeout(() => sel(0), 6000); a.src = url; });
  }
  /* WAV/berkas besar -> mono PCM WAV 16 kHz (≈1,9 MB/menit, ±5 menit dalam 10 MB); bila masih terlalu besar 8 kHz (kualitas telepon, ±10 menit) */
  async function kecilkanKeWav(buf, hz) {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext, sementara = new (window.AudioContext || window.webkitAudioContext)();
    const asli = await new Promise((res, rej) => sementara.decodeAudioData(buf.slice(0), res, rej)); try { sementara.close(); } catch (e) {}
    hz = hz || (asli.duration * 32000 + 44 <= MAKS_UNGGAH ? 16000 : 8000);
    const n = Math.ceil(asli.duration * hz), off = new AC(1, n, hz), src = off.createBufferSource();
    src.buffer = asli; src.connect(off.destination); src.start();
    const hasil = await off.startRendering(), data = hasil.getChannelData(0), out = new DataView(new ArrayBuffer(44 + data.length * 2));
    const tulis = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
    tulis(0, 'RIFF'); out.setUint32(4, 36 + data.length * 2, true); tulis(8, 'WAVE'); tulis(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, hz, true); out.setUint32(28, hz * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); tulis(36, 'data'); out.setUint32(40, data.length * 2, true);
    for (let i = 0; i < data.length; i++) { const v = Math.max(-1, Math.min(1, data[i])); out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7FFF, true); }
    return { blob: new Blob([out.buffer], { type: 'audio/wav' }), durasi: asli.duration };
  }
  async function siapkanBerkas(file, maksDetik) {
    const mime = mimeBerkas(file);
    if (!mime) throw new Error('Format harus MP3, M4A, WAV, OGG, atau WEBM.');
    if (file.size > 200 * 1024 * 1024) throw new Error('Berkas terlalu besar. Potong rekaman per soal (maks ±15 menit).');
    const url = URL.createObjectURL(file);
    let durasi = await durasiBerkas(url), blob = file, akhirMime = mime;
    URL.revokeObjectURL(url);
    if (durasi && durasi > maksDetik) throw new Error('Rekaman ' + waktu(durasi) + ' melebihi batas ' + waktu(maksDetik) + '. Potong per soal lalu unggah ulang.');
    if (file.size > MAKS_UNGGAH) {
      let k;
      try { k = await kecilkanKeWav(await file.arrayBuffer()); } catch (e) { throw new Error('Berkas lebih dari 10 MB dan tidak bisa diperkecil di perangkat ini. Simpan ulang sebagai MP3/M4A atau potong per soal.'); }
      if (k.durasi > maksDetik) throw new Error('Rekaman melebihi batas ' + waktu(maksDetik) + '. Potong per soal lalu unggah ulang.');
      if (k.blob.size > MAKS_UNGGAH) throw new Error('Rekaman WAV terlalu panjang untuk dikirim (setelah diperkecil masih lebih dari 10 MB, ±10 menit). Ekspor sebagai MP3/M4A atau potong per soal lalu unggah ulang.');
      blob = k.blob; akhirMime = 'audio/wav'; durasi = k.durasi;
    }
    return { blob, mime: akhirMime, durasi: Math.round(durasi || 0), ukuran: blob.size, diperkecil: blob !== file };
  }

  /* ---------- tampilan bersama ---------- */
  const STATUS = { siap: [NETRAL, 'mic', 'Siap Rekam'], rekam: [WARN, 'radio_button_checked', 'Sedang Merekam'], jeda: [NETRAL, 'pause_circle', 'Dijeda'], proses: [WARN, 'progress_activity', 'Memproses Transkripsi AI…'], selesai: [OK, 'check_circle', 'Selesai'], galat: [WARN, 'error', 'Gagal'] };
  const badgeStatus = (k, d) => { const s = STATUS[k] || STATUS.siap; return badge(s[2] + (k === 'rekam' || k === 'jeda' ? ' [' + waktu(d || 0) + ']' : ''), s[0], s[1]); };
  const batangHtml = n => Array.from({ length: n || 14 }, (_, i) => '<span class="inline-block w-1.5 h-9 rounded-full origin-bottom transition-transform duration-100 ' + (i % 3 === 2 ? 'bg-tangerine-accent' : 'bg-forest-green') + '" style="transform:scaleY(0.12)"></span>').join('');
  /* Pilihan penerapan hasil: Timpa jawaban / Tambahkan ke jawaban sebelumnya */
  const pilihMode = (nama, mode, mati) => '<fieldset class="flex flex-wrap gap-2" ' + (mati ? 'disabled' : '') + '><legend class="sr-only">Cara memakai hasil transkripsi</legend>' +
    [['tambah', 'Tambahkan ke jawaban sebelumnya', 'playlist_add'], ['timpa', 'Timpa jawaban', 'swap_horiz']].map(m => '<label class="inline-flex items-center gap-2 min-h-[44px] px-3 rounded border ' + LINE + ' ' + LOW + ' cursor-pointer font-label text-label-md"><input type="radio" name="' + nama + '" value="' + m[0] + '"' + (mode === m[0] ? ' checked' : '') + ' class="w-5 h-5">' + icon(m[2], 'text-title-md') + m[1] + '</label>').join('') + '</fieldset>';
  const gabung = (lama, baru, mode) => { lama = String(lama || '').trim(); baru = String(baru || '').trim(); return mode === 'tambah' && lama ? (baru ? lama + (/[.!?]$/.test(lama) ? ' ' : '. ') + baru : lama) : baru; };

  window.PerekamLisan = { Perekam, tipeDukung, didukung, panduanIzin, siapkanBerkas, mimeBerkas, waktu, badgeStatus, batangHtml, pilihMode, gabung, BITRATE, MAKS_UNGGAH, STATUS };
})();
