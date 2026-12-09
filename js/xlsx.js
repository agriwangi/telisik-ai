/* Interview Kandidat v1.3 — penulis .xlsx kecil (tanpa pustaka luar). lembar: [{nama, baris:[[...]]}] */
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
  window.XLSXKecil = { buat };
})();
