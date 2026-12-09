/* Interview Kandidat v2.0 — pengaman ruang tes: menghambat dan mencatat, bukan jaminan bebas curang. */
(function () {
  let aktif = false, catat = () => {}, ingatkan = () => {}, video = null, stream = null, jam = null, abaikanSampai = 0, pergiSejak = 0, pelanggaran = 0, soal = () => 0, foto = () => {};
  const kejadian = (jenis, detik) => catat({ jenis, detik: detik || 0, soal: soal(), waktu: new Date().toISOString() });
  const abaikan = ms => { abaikanSampai = Date.now() + (ms || 3000); };

  async function izin() {
    abaikan(120000);
    try {
      if (!navigator.mediaDevices) throw Object.assign(new Error('Peramban ini tidak mendukung kamera.'), { name: 'NotSupportedError' });
      let mik = true;
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: true }); }
      catch (e) { mik = false; stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } } }); }
      return { kamera: true, mikrofon: mik };
    } catch (e) { return { kamera: false, mikrofon: false }; }
    finally { abaikan(2500); }
  }
  /* dipakai bila persetujuan dibatalkan sebelum tes dimulai */
  function matikan() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    if (video) video.srcObject = null;
  }
  function pasangVideo(el) { video = el; if (stream && el) { el.srcObject = stream; el.muted = true; el.playsInline = true; el.play().catch(() => {}); } }
  function jepret() {
    if (!video || !video.videoWidth) return null;
    const s = Math.min(1, 480 / video.videoWidth), c = document.createElement('canvas');
    c.width = video.videoWidth * s; c.height = video.videoHeight * s;
    c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.6).split(',')[1];
  }
  function pergi() { if (!aktif || pergiSejak || Date.now() < abaikanSampai) return; pergiSejak = Date.now(); }
  function kembali() {
    if (!aktif || !pergiSejak) return;
    const d = Math.max(1, Math.round((Date.now() - pergiSejak) / 1000)); pergiSejak = 0; pelanggaran++;
    kejadian('pindah_aplikasi', d); ingatkan(pelanggaran, 'Anda berpindah tab atau aplikasi selama ' + d + ' detik.');
    setTimeout(() => { const f = jepret(); if (f) foto(f); }, 1200);
  }
  const dukungPenuh = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled;
  function layarPenuh() {
    if (!dukungPenuh()) return;
    abaikan(1500);
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  }
  const cegah = e => { if (aktif) { e.preventDefault(); U.toast('Salin, tempel, dan klik kanan dimatikan selama tes.', true); } };
  const cegahPilih = e => { const el = e.target.nodeType === 1 ? e.target : e.target.parentElement; if (aktif && el && !el.closest('textarea,input')) e.preventDefault(); };
  const tombol = e => { if (aktif && (e.ctrlKey || e.metaKey) && ['c', 'x', 'v', 'a', 'p', 's'].includes(e.key.toLowerCase())) cegah(e); };

  function mulai(o) {
    catat = o.catat; ingatkan = o.ingatkan; foto = o.foto; soal = o.soal;
    if (aktif) return;
    aktif = true;
    document.addEventListener('visibilitychange', () => document.hidden ? pergi() : kembali());
    window.addEventListener('blur', pergi); window.addEventListener('focus', kembali);
    document.addEventListener('fullscreenchange', () => {
      if (aktif && !document.fullscreenElement && Date.now() >= abaikanSampai) { pelanggaran++; kejadian('keluar_layar_penuh'); ingatkan(pelanggaran, 'Anda keluar dari layar penuh.'); }
    });
    ['contextmenu', 'copy', 'cut', 'paste', 'drop'].forEach(n => document.addEventListener(n, cegah));
    document.addEventListener('selectstart', cegahPilih); document.addEventListener('keydown', tombol);
    if (!dukungPenuh()) kejadian('layar_penuh_tidak_didukung');
    jam = setInterval(() => { const f = jepret(); if (f && !document.hidden) foto(f); }, Math.max(30, o.interval) * 1000 + Math.random() * 4500);
    setTimeout(() => { const f = jepret(); if (f) foto(f); }, 3000 + Math.random() * 4500);
  }
  function selesai() {
    aktif = false; clearInterval(jam);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  window.Proctor = { izin, matikan, pasangVideo, mulai, selesai, layarPenuh, abaikan, get aliran() { return stream; }, get jumlah() { return pelanggaran; } };
})();
