/* Interview Kandidat v2.2 — pengolah lembar Wawancara Tertulis di perangkat (tanpa server):
   cek mutu (terang & tajam), cari 4 penanda sudut hitam, luruskan perspektif (homografi) ke bingkai A4 baku,
   baca QR (BarcodeDetector bila ada, cadangan jsQR), lalu potong AREA JAWABAN saja (tanpa identitas & tanda tangan) untuk AI.
   Geometri lembar (mm) HARUS sama dengan tata letak cetak di js/pages/tertulis.js dan css/cetak.css. */
(function () {
  const GEO = {
    W: 182, H: 262, M: 7,                         // ukuran bingkai lembar & sisi penanda sudut (mm)
    QR: { x: 140, y: 9, s: 28 },                   // posisi QR (pojok kanan atas, di dalam bingkai)
    KEPALA: [64, 42],                              // batas bawah kepala: halaman 1 (identitas + tanda tangan), halaman berikutnya
    BAWAH: 250,                                    // batas bawah area jawaban
    VERIF: 28                                      // lebar kolom verifikator di kanan (tidak dikirim ke AI)
  };
  const SKALA = 6;                                 // px per mm pada hasil lurus (182 mm -> 1092 px)
  const MAKS_SUMBER = 2600;                        // sisi terpanjang gambar sumber yang diolah
  const AMBANG = { gelap: 80, buram: 450 };          // dikalibrasi: foto tajam ±2.000+, buram (QR tak terbaca) ±400, hasil scanner ±9.000

  /* ---------- dasar gambar ---------- */
  function kanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function kecilkan(sumber, maks) {
    const w = sumber.videoWidth || sumber.naturalWidth || sumber.width, h = sumber.videoHeight || sumber.naturalHeight || sumber.height;
    const s = Math.min(1, maks / Math.max(w, h)), c = kanvas(w * s, h * s);
    c.getContext('2d', { willReadFrequently: true }).drawImage(sumber, 0, 0, c.width, c.height);
    return c;
  }
  function abu(c) {
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height);
    for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
    return g;
  }

  /* ---------- mutu: kecerahan rata-rata & variansi Laplacian (ketajaman) ---------- */
  function mutu(sumber) {
    const c = kecilkan(sumber, 640), w = c.width, h = c.height, g = abu(c);
    let jml = 0; for (let i = 0; i < g.length; i++) jml += g[i];
    let n = 0, s1 = 0, s2 = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, l = g[i - 1] + g[i + 1] + g[i - w] + g[i + w] - 4 * g[i];
      s1 += l; s2 += l * l; n++;
    }
    const terang = Math.round(jml / g.length), tajam = Math.round(n ? s2 / n - (s1 / n) * (s1 / n) : 0);
    const peringatan = [];
    if (terang < AMBANG.gelap) peringatan.push('Cahaya kurang: tambah lampu atau pindah ke tempat terang.');
    if (tajam < AMBANG.buram) peringatan.push('Gambar buram: tahan HP diam, ketuk layar untuk fokus.');
    return { terang, tajam, peringatan, baik: !peringatan.length };
  }

  /* ---------- penanda sudut: komponen gelap padat, hampir persegi, dikelilingi kertas terang ---------- */
  function cariPenanda(sumber) {
    const c = kecilkan(sumber, 1000), w = c.width, h = c.height, g = abu(c), n = w * h;
    const fx = (sumber.videoWidth || sumber.naturalWidth || sumber.width) / w;
    // ambang adaptif: rata-rata lokal jendela besar (integral image), tahan bayangan
    const r = Math.max(15, Math.round(Math.max(w, h) / 16)), ii = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let baris = 0; for (let x = 0; x < w; x++) { baris += g[y * w + x]; ii[(y + 1) * (w + 1) + x + 1] = ii[y * (w + 1) + x + 1] + baris; } }
    const rata = (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); const a = (x1 - x0) * (y1 - y0); return a > 0 ? (ii[y1 * (w + 1) + x1] - ii[y0 * (w + 1) + x1] - ii[y1 * (w + 1) + x0] + ii[y0 * (w + 1) + x0]) / a : 255; };
    const gelap = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = rata(x - r, y - r, x + r + 1, y + r + 1), v = g[y * w + x]; gelap[y * w + x] = v < m - Math.max(28, m * 0.28) ? 1 : 0; }
    // komponen terhubung (4-tetangga)
    const label = new Int32Array(n), tumpuk = new Int32Array(n), kandidat = [], maksD = Math.max(w, h);
    let id = 0;
    for (let s = 0; s < n; s++) {
      if (!gelap[s] || label[s]) continue;
      id++; let atas = 0, luas = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, sx = 0, sy = 0;
      tumpuk[atas++] = s; label[s] = id;
      while (atas) {
        const p = tumpuk[--atas], px = p % w, py = (p - px) / w;
        luas++; sx += px; sy += py; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        if (px > 0 && gelap[p - 1] && !label[p - 1]) { label[p - 1] = id; tumpuk[atas++] = p - 1; }
        if (px < w - 1 && gelap[p + 1] && !label[p + 1]) { label[p + 1] = id; tumpuk[atas++] = p + 1; }
        if (py > 0 && gelap[p - w] && !label[p - w]) { label[p - w] = id; tumpuk[atas++] = p - w; }
        if (py < h - 1 && gelap[p + w] && !label[p + w]) { label[p + w] = id; tumpuk[atas++] = p + w; }
      }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, sisi = Math.max(bw, bh), rasio = bw / bh, isi = luas / (bw * bh);
      if (sisi < maksD * 0.012 || sisi > maksD * 0.08 || rasio < 0.6 || rasio > 1.67 || isi < 0.75) continue;
      // cincin di sekeliling harus terang (kertas), bagian dalam gelap
      const pad = Math.round(sisi * 0.45), dalam = rata(x0, y0, x1 + 1, y1 + 1);
      const luar = (rata(x0 - pad, y0 - pad, x1 + 1 + pad, y1 + 1 + pad) * (bw + 2 * pad) * (bh + 2 * pad) - dalam * bw * bh) / ((bw + 2 * pad) * (bh + 2 * pad) - bw * bh);
      if (luar - dalam < 60) continue;
      kandidat.push({ x: sx / luas, y: sy / luas, sisi });
    }
    const hasil = { jumlah: Math.min(4, kandidat.length), titik: null };
    if (kandidat.length < 4) return hasil;
    // pilih titik ekstrem tiap sudut lalu urutkan searah jarum jam mulai kiri-atas citra
    const pilih = f => kandidat.reduce((a, b) => f(b) > f(a) ? b : a);
    const empat = [pilih(k => -(k.x + k.y)), pilih(k => k.x - k.y), pilih(k => k.x + k.y), pilih(k => k.y - k.x)];
    if (new Set(empat).size < 4) return hasil;
    const sisiT = empat.map(k => k.sisi).sort((a, b) => a - b);
    if (sisiT[3] > sisiT[0] * 2.6) return hasil;
    const luasQ = Math.abs(empat.reduce((a, p, i) => { const q = empat[(i + 1) % 4]; return a + p.x * q.y - q.x * p.y; }, 0)) / 2;
    if (luasQ < w * h * 0.12) return hasil;
    const cx = empat.reduce((a, p) => a + p.x, 0) / 4, cy = empat.reduce((a, p) => a + p.y, 0) / 4;
    empat.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    let mulai = 0; empat.forEach((p, i) => { if (p.x + p.y < empat[mulai].x + empat[mulai].y) mulai = i; });
    hasil.jumlah = 4;
    hasil.titik = [0, 1, 2, 3].map(i => { const p = empat[(mulai + i) % 4]; return { x: (p.x + 0.5) * fx, y: (p.y + 0.5) * fx }; });
    return hasil;
  }

  /* ---------- homografi 4 titik ---------- */
  function homografi(dari, ke) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const { x, y } = dari[i], u = ke[i].x, v = ke[i].y;
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    for (let k = 0; k < 8; k++) {                  // eliminasi Gauss dengan pivot
      let p = k; for (let i = k + 1; i < 8; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
      [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
      if (Math.abs(A[k][k]) < 1e-12) throw new Error('Penanda sudut segaris; foto ulang lembar.');
      for (let i = k + 1; i < 8; i++) { const f = A[i][k] / A[k][k]; for (let j = k; j < 8; j++) A[i][j] -= f * A[k][j]; b[i] -= f * b[k]; }
    }
    const h = new Array(8);
    for (let i = 7; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < 8; j++) s -= A[i][j] * h[j]; h[i] = s / A[i][i]; }
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }
  // pusat penanda di bingkai lembar (mm)
  const pusatMm = () => { const m = GEO.M / 2; return [{ x: m, y: m }, { x: GEO.W - m, y: m }, { x: GEO.W - m, y: GEO.H - m }, { x: m, y: GEO.H - m }]; };
  /* luruskan: bagian lembar [x0,y0,x1,y1] mm -> kanvas pada skala s px/mm. Hp = homografi mm -> piksel sumber */
  function luruskan(dataSumber, ws, hs, Hp, x0, y0, x1, y1, s) {
    const out = kanvas((x1 - x0) * s, (y1 - y0) * s), ctx = out.getContext('2d'), img = ctx.createImageData(out.width, out.height), o = img.data, src = dataSumber;
    for (let j = 0; j < out.height; j++) {
      const my = y0 + (j + 0.5) / s;
      for (let i = 0; i < out.width; i++) {
        const mx = x0 + (i + 0.5) / s, z = Hp[6] * mx + Hp[7] * my + 1, sx = (Hp[0] * mx + Hp[1] * my + Hp[2]) / z - 0.5, sy = (Hp[3] * mx + Hp[4] * my + Hp[5]) / z - 0.5;
        const k = (j * out.width + i) * 4;
        if (sx < 0 || sy < 0 || sx >= ws - 1 || sy >= hs - 1) { o[k] = o[k + 1] = o[k + 2] = 255; o[k + 3] = 255; continue; }
        const xi = sx | 0, yi = sy | 0, fx = sx - xi, fy = sy - yi, a = (yi * ws + xi) * 4, b2 = a + ws * 4;
        for (let c = 0; c < 3; c++) o[k + c] = (src[a + c] * (1 - fx) + src[a + 4 + c] * fx) * (1 - fy) + (src[b2 + c] * (1 - fx) + src[b2 + 4 + c] * fx) * fy;
        o[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return out;
  }

  /* ---------- QR ---------- */
  let detektor;
  async function bacaQR(c) {
    try {
      if (detektor === undefined) detektor = ('BarcodeDetector' in window) && (await BarcodeDetector.getSupportedFormats()).includes('qr_code') ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
      if (detektor) { const r = await detektor.detect(c); const t = r.find(x => /^TL1\./.test(x.rawValue)); if (t) return t.rawValue; }
    } catch (e) { detektor = null; }
    if (window.jsQR) {
      const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
      const r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
      if (r && /^TL1\./.test(r.data)) return r.data;
    }
    return null;
  }
  /* isi QR untuk tampilan saja (tanda tangan diperiksa server) */
  function isiQR(teks) {
    try {
      let b = String(teks).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
      const o = JSON.parse(decodeURIComponent(escape(atob(b))));
      return { noKandidat: String(o.c), idSesi: String(o.s), idBidang: String(o.d || ''), hal: Number(o.p), n: Number(o.n) };
    } catch (e) { return null; }
  }

  /* ---------- alur utama ---------- */
  function sumberData(sumber) {
    const c = kecilkan(sumber, MAKS_SUMBER);
    return { c, data: c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data };
  }
  /* titik = 4 pusat penanda (koordinat kanvas sumber c) searah jarum jam. Coba 4 putaran, pakai yang QR-nya terbaca. */
  async function dariTitik(src, titik, putarPaksa) {
    const mm = pusatMm(), q = GEO.QR, tepi = 3;
    let pilihan = null;
    const urutan = putarPaksa === undefined ? [0, 2, 1, 3] : [putarPaksa];
    for (const r of urutan) {
      const tt = [0, 1, 2, 3].map(i => titik[(i + r) % 4]), Hp = homografi(mm, tt);
      const area = luruskan(src.data, src.c.width, src.c.height, Hp, q.x - tepi, q.y - tepi, q.x + q.s + tepi, q.y + q.s + tepi, 12);
      const teks = await bacaQR(area);
      if (teks) { pilihan = { r, Hp, qr: teks }; break; }
      if (!pilihan) pilihan = { r, Hp, qr: null };
    }
    const info = pilihan.qr ? isiQR(pilihan.qr) : null;
    const halaman = luruskan(src.data, src.c.width, src.c.height, pilihan.Hp, 0, 0, GEO.W, GEO.H, SKALA);
    return { qr: pilihan.qr, info, putar: pilihan.r, halaman, titik };
  }
  /* potong area jawaban (tanpa kepala identitas, tanpa kolom verifikator) dari halaman yang sudah lurus */
  function areaJawaban(halaman, hal) {
    const y0 = GEO.KEPALA[hal > 1 ? 1 : 0], c = kanvas((GEO.W - GEO.VERIF) * SKALA, (GEO.BAWAH - y0) * SKALA);
    c.getContext('2d').drawImage(halaman, 0, y0 * SKALA, c.width, c.height, 0, 0, c.width, c.height);
    return c;
  }
  async function proses(sumber) {
    const m = mutu(sumber), src = sumberData(sumber), cari = cariPenanda(src.c);
    if (!cari.titik) return { penanda: false, jumlahPenanda: cari.jumlah, mutu: m, src };
    const h = await dariTitik(src, cari.titik);
    if (!h.qr) {                                   // QR kecil/buram: coba juga seluruh gambar (lokasi bebas)
      const t = await bacaQR(kecilkan(src.c, 1600));
      if (t) { h.qr = t; h.info = isiQR(t); }
    }
    return Object.assign({ penanda: true, jumlahPenanda: 4, mutu: m, src }, h);
  }
  /* penanda tidak terbaca: pengguna menggeser 4 titik sudut sendiri (koordinat kanvas sumber) */
  async function prosesManual(src, titik, putar) { return Object.assign({ penanda: false, manual: true, mutu: null, src }, await dariTitik(src, titik, putar)); }

  window.PindaiLembar = { GEO, SKALA, AMBANG, mutu, cariPenanda, proses, prosesManual, dariTitik, areaJawaban, isiQR, bacaQR, kecilkan, sumberData };
})();
