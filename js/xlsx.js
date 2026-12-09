/* Interview Kandidat v2.0 — penulis & pembaca .xlsx kecil (tanpa pustaka luar). buat(lembar: [{nama, baris:[[...]]}]) · baca(ArrayBuffer) -> baris lembar pertama · bacaCsv(teks) */
(function () {
  const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (~c) >>> 0; };
  const enc = new TextEncoder();
  const X = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kolom = i => (i >= 26 ? kolom(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
  function zip(berkas) {
    const bagian = [], pusat = []; let pos = 0;
    const u16 = v => [v & 255, v >> 8 & 255], u32 = v => [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255];
    for (const [nama, isi] of berkas) {
      const n = enc.encode(nama), d = enc.encode(isi), c = crc(d);
      const kepala = [...u32(0x04034b50), ...u16(20), ...u16(0x800), ...u16(0), ...u32(0x00210000), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(n.length), ...u16(0)];
      bagian.push(new Uint8Array(kepala), n, d);
      pusat.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x800), ...u16(0), ...u32(0x00210000), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(n.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(pos)]), n);
      pos += kepala.length + n.length + d.length;
    }
    const besar = pusat.reduce((a, b) => a + b.length, 0);
    const akhir = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(berkas.length), ...u16(berkas.length), ...u32(besar), ...u32(pos), ...u16(0)]);
    return new Blob([...bagian, ...pusat, akhir], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  /* teks selalu ditulis sebagai teks (inlineStr), sehingga awalan = + - @ tidak menjadi rumus */
  function buat(lembar) {
    const sheet = l => '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      l.baris.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((v, j) => {
        const ref = kolom(j) + (i + 1);
        if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"><v>' + v + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + X(v === null || v === undefined ? '' : v) + '</t></is></c>';
      }).join('') + '</row>').join('') + '</sheetData></worksheet>';
    const nama = l => X(l.nama.replace(/[\\\/?*\[\]:]/g, '-').slice(0, 31));
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    return zip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + lembar.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + R + '"><sheets>' + lembar.map((l, i) => '<sheet name="' + nama(l) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + lembar.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '</Relationships>'],
      ...lembar.map((l, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', sheet(l)])
    ]);
  }
  /* ---------- pembaca (v2.0): unzip dengan DecompressionStream, lembar pertama, sharedStrings & inlineStr ---------- */
  const dec = new TextDecoder();
  async function inflate(data) {
    if (!window.DecompressionStream) throw new Error('Peramban ini belum bisa membaca .xlsx. Simpan berkas sebagai CSV lalu unggah lagi.');
    return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  function arsip(buf) {
    const b = new Uint8Array(buf), dv = new DataView(buf);
    let e = b.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Berkas bukan .xlsx yang sah. Simpan ulang dari Excel sebagai "Excel Workbook (.xlsx)" atau CSV.');
    const n = dv.getUint16(e + 10, true), daftar = {};
    let p = dv.getUint32(e + 16, true), total = 0;
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('Struktur .xlsx rusak.');
      const metode = dv.getUint16(p + 10, true), ukK = dv.getUint32(p + 20, true), ukA = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      total += ukA;
      daftar[dec.decode(b.subarray(p + 46, p + 46 + nl))] = { metode, ukK, off };
      p += 46 + nl + xl + cl;
    }
    if (total > 40 * 1048576) throw new Error('Isi .xlsx terlalu besar (maks 40 MB setelah dibuka).');
    return async nama => {
      const x = daftar[nama.replace(/^\//, '')];
      if (!x) return null;
      const awal = x.off + 30 + dv.getUint16(x.off + 26, true) + dv.getUint16(x.off + 28, true), data = b.subarray(awal, awal + x.ukK);
      if (x.metode === 0) return dec.decode(data);
      if (x.metode === 8) return dec.decode(await inflate(data));
      throw new Error('Kompresi .xlsx tidak didukung. Simpan sebagai CSV.');
    };
  }
  const xml = t => new DOMParser().parseFromString(t, 'application/xml');
  const tag = (el, n) => Array.from(el.getElementsByTagNameNS('*', n));
  const teksSemua = el => tag(el, 't').map(t => t.textContent).join('');
  const angkaPenuh = v => /e/i.test(v) && isFinite(Number(v)) ? Number(v).toLocaleString('fullwide', { useGrouping: false, maximumFractionDigits: 10 }) : v;
  const indeksKolom = ref => { const h = String(ref || '').replace(/\d+/g, ''); let n = 0; for (const c of h) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  async function baca(buf) {
    const ambil = arsip(buf);
    const wb = await ambil('xl/workbook.xml');
    if (!wb) throw new Error('Berkas bukan buku kerja Excel (.xlsx).');
    const lembar1 = tag(xml(wb), 'sheet')[0];
    if (!lembar1) throw new Error('Buku kerja tidak memiliki lembar.');
    const rid = lembar1.getAttribute('r:id') || lembar1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rels = await ambil('xl/_rels/workbook.xml.rels');
    let target = 'worksheets/sheet1.xml';
    if (rels) { const r = tag(xml(rels), 'Relationship').find(x => x.getAttribute('Id') === rid); if (r) target = r.getAttribute('Target'); }
    const jalur = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
    const ss = await ambil('xl/sharedStrings.xml'), bersama = ss ? tag(xml(ss), 'si').map(teksSemua) : [];
    const sh = await ambil(jalur);
    if (!sh) throw new Error('Lembar pertama tidak ditemukan.');
    const hasil = [];
    tag(xml(sh), 'row').forEach(row => {
      const r = Number(row.getAttribute('r')) - 1, isi = [];
      let urut = 0;
      tag(row, 'c').forEach(c => {
        const ref = c.getAttribute('r'), j = ref ? indeksKolom(ref) : urut, t = c.getAttribute('t') || 'n', v = tag(c, 'v')[0];
        urut = j + 1;
        let nilai = '';
        if (t === 's') nilai = bersama[Number(v && v.textContent)] || '';
        else if (t === 'inlineStr') nilai = teksSemua(c);
        else if (t === 'b') nilai = v && v.textContent === '1' ? 'TRUE' : 'FALSE';
        else nilai = v ? angkaPenuh(v.textContent) : '';
        isi[j] = String(nilai).trim();
      });
      hasil[isNaN(r) ? hasil.length : r] = Array.from(isi, x => x || '');
    });
    return Array.from(hasil, x => x || []).filter((x, i, a) => a.slice(i).some(y => y.some(Boolean)));
  }
  /* CSV: pemisah koma, titik koma, atau tab (deteksi otomatis); tanda kutip ganda sesuai RFC 4180 */
  function bacaCsv(teks) {
    teks = String(teks || '').replace(/^\uFEFF/, '');
    const pertama = teks.split(/\r?\n/)[0] || '', hitung = c => pertama.split(c).length;
    const pisah = [';', '\t', ','].sort((a, b) => hitung(b) - hitung(a))[0];
    const baris = []; let r = [], sel = '', kutip = false;
    for (let i = 0; i < teks.length; i++) {
      const c = teks[i];
      if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += c; continue; }
      if (c === '"') kutip = true;
      else if (c === pisah) { r.push(sel.trim()); sel = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; r.push(sel.trim()); baris.push(r); r = []; sel = ''; }
      else sel += c;
    }
    if (sel || r.length) { r.push(sel.trim()); baris.push(r); }
    return baris.filter(x => x.some(Boolean));
  }
  /* tulis CSV (UTF-8 + BOM agar Excel membaca huruf dengan benar) */
  function csv(baris) {
    const q = v => { const t = v === null || v === undefined ? '' : String(v); return /[",;\r\n]/.test(t) || /^[=+\-@]/.test(t) ? '"' + (/^[=+\-@]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"' : t; };
    return new Blob(['\uFEFF' + baris.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }
  window.XLSXKecil = { buat, baca, bacaCsv, csv };
})();
