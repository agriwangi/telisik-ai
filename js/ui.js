/* Interview Kandidat v2.0 — komponen tampilan (kelas sama dengan mockup yang disetujui) */
(function () {
  const E = v => String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SURF = 'bg-light-surface-container dark:bg-dark-surface-container';
  const LOW = 'bg-light-surface-container-low dark:bg-dark-surface-container-high';
  const LINE = 'border-light-outline-variant dark:border-dark-outline-variant';
  const CARD = SURF + ' border ' + LINE + ' rounded-md';
  const MUTED = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
  const HEAD = 'text-earth-brown dark:text-dark-secondary';
  const INPUT = 'w-full min-h-[44px] px-3 py-2 rounded ' + LOW + ' border ' + LINE + ' font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-forest-green focus:ring-2 focus:ring-forest-green/20';
  const OK = 'bg-success-container text-on-success-container';
  const WARN = 'bg-warning-container text-on-warning-container';
  const KO = 'bg-knockout-red text-on-knockout-red';
  const NETRAL = LOW + ' text-light-on-surface dark:text-dark-on-surface';
  const BTN = {
    accent: 'bg-tangerine-accent hover:bg-light-tertiary text-on-tangerine-accent hover:text-light-on-tertiary',
    primary: 'bg-forest-green hover:bg-forest-green-dark text-light-on-primary',
    plain: SURF + ' border ' + LINE + ' text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low',
    off: LOW + ' border ' + LINE + ' ' + MUTED + ' cursor-not-allowed opacity-60'
  };
  const icon = (n, c) => '<span class="material-symbols-outlined ' + (c || '') + '" aria-hidden="true">' + n + '</span>';
  /* o: {act, arg, jenis, ic, penuh, href, mati, label (aria), kelas, id} */
  function btn(teks, o) {
    o = o || {};
    const cls = 'inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-4 py-2 rounded font-label text-label-lg transition-colors ' + BTN[o.mati ? 'off' : (o.jenis || 'plain')] + (o.penuh ? ' w-full' : '') + ' ' + (o.kelas || '');
    const isi = (o.ic ? icon(o.ic, 'text-title-md') : '') + (teks ? '<span>' + teks + '</span>' : '');
    if (o.href) return '<a href="' + E(o.href) + '" class="' + cls + '">' + isi + '</a>';
    return '<button type="button"' + (o.id ? ' id="' + o.id + '"' : '') + (o.act ? ' data-act="' + o.act + '"' : '') + (o.arg !== undefined ? ' data-arg="' + E(o.arg) + '"' : '') + (o.label ? ' aria-label="' + E(o.label) + '"' : '') + (o.mati ? ' disabled' : '') + ' class="' + cls + '">' + isi + '</button>';
  }
  const badge = (t, c, ic) => '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ' + (c || OK) + ' font-label text-label-md whitespace-nowrap">' + (ic ? icon(ic, 'text-label-md') : '') + E(t) + '</span>';
  function badgeRek(r) {
    if (r === 'Belum Lolos K3') return badge(r, KO, 'gpp_bad');
    return badge(r, { 'Sangat Direkomendasikan': OK, 'Direkomendasikan': OK, 'Dipertimbangkan': WARN }[r] || NETRAL);
  }
  const badgeStatus = s => badge(s, { Disetujui: OK, Cadangan: WARN }[s] || NETRAL);
  /* v2.0: status alur rekrutmen (merah tidak dipakai — merah khusus Belum Lolos K3) */
  const ALUR_GAYA = { 'Menunggu Verifikasi': [WARN, 'hourglass_top'], 'Tidak Lolos Administrasi': [NETRAL, 'block'], 'Diundang Interview Online': [NETRAL, 'mail'], 'Menunggu Pilih Jadwal Offline': [WARN, 'event'], 'Terjadwal Interview Offline': [OK, 'event_available'], 'Selesai Interview': [OK, 'task_alt'] };
  const badgeAlur = s => { const g = ALUR_GAYA[s] || [NETRAL, 'radio_button_unchecked']; return badge(s || '-', g[0], g[1]); };
  const card = (isi, judul, samping, kelas) => '<section class="' + CARD + ' p-4 sm:p-5 flex flex-col gap-4 min-w-0 ' + (kelas || '') + '">' + (judul ? '<div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-headline text-title-lg ' + HEAD + '">' + judul + '</h2>' + (samping || '') + '</div>' : '') + isi + '</section>';
  const field = (label, kontrol, petunjuk) => '<label class="flex flex-col gap-1.5 min-w-0"><span class="font-label text-label-md">' + label + '</span>' + kontrol + (petunjuk ? '<span class="font-body text-body-md ' + MUTED + '">' + petunjuk + '</span>' : '') + '</label>';
  const input = (name, nilai, tipe, attr) => '<input name="' + name + '" type="' + (tipe || 'text') + '" value="' + E(nilai || '') + '" ' + (attr || '') + ' class="' + INPUT + '">';
  const area = (name, nilai, baris, attr) => '<textarea name="' + name + '" rows="' + (baris || 3) + '" ' + (attr || '') + ' class="' + INPUT + '">' + E(nilai || '') + '</textarea>';
  /* opsi: [[nilai, teks]] atau [teks] */
  const select = (name, opsi, terpilih, attr) => '<select name="' + name + '" ' + (attr || '') + ' class="' + INPUT + ' pr-9">' + opsi.map(o => { const p = Array.isArray(o) ? o : [o, o]; return '<option value="' + E(p[0]) + '"' + (String(p[0]) === String(terpilih) ? ' selected' : '') + '>' + E(p[1]) + '</option>'; }).join('') + '</select>';
  const alert = (t, c, ic) => '<div class="flex items-start gap-2.5 p-3 rounded ' + (c || WARN) + '">' + icon(ic || 'warning', 'text-title-md shrink-0') + '<p class="font-body text-body-md min-w-0">' + t + '</p></div>';
  function table(kolom, baris, kosong) {
    if (!baris.length) return '<p class="font-body text-body-md ' + MUTED + ' p-4">' + (kosong || 'Belum ada data.') + '</p>';
    return '<div class="min-w-0"><table class="tabel w-full border-collapse"><thead class="' + LOW + ' border-b ' + LINE + '"><tr>' + kolom.map(c => '<th scope="col" class="px-3 py-3 font-label text-label-md text-left">' + c + '</th>').join('') + '</tr></thead><tbody class="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">' +
      baris.map(r => { const kelas = Array.isArray(r) ? '' : r.kelas, sel = Array.isArray(r) ? r : r.sel; return '<tr class="' + kelas + '">' + sel.map((x, i) => '<td data-l="' + E(kolom[i]) + '" class="px-3 py-3 font-body text-body-md align-middle">' + x + '</td>').join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function tabs(grup, item, aktif) {
    const a = aktif || item[0][0];
    return '<div class="no-print flex flex-wrap gap-1.5 ' + CARD + ' p-1.5">' + item.map(x => '<button type="button" data-tab="' + grup + ':' + x[0] + '" class="tabbtn min-h-[44px] px-3 py-2 rounded font-label text-label-md ' + (x[0] === a ? 'aktif' : '') + '">' + x[1] + '</button>').join('') + '</div>' +
      item.map(x => '<div data-pane="' + grup + ':' + x[0] + '" class="' + (x[0] === a ? '' : 'hidden') + ' flex flex-col gap-5 min-w-0">' + x[2] + '</div>').join('');
  }
  const bar = (label, v, teks, warna) => '<div class="flex flex-col gap-1"><div class="flex justify-between gap-3 font-label text-label-md"><span>' + E(label) + '</span><span class="font-mono tabular-nums shrink-0">' + teks + '</span></div><div class="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"><div class="h-full ' + (warna || 'bg-forest-green') + ' rounded-full" style="width:' + Math.max(0, Math.min(100, (v || 0) * 100)).toFixed(1) + '%"></div></div></div>';
  const logo = h => '<span class="inline-flex items-center bg-white rounded px-1.5 py-1 shrink-0"><img src="assets/logo.png" alt="Logo Agriwangi" class="' + (h || 'h-9') + ' w-auto"></span>';
  const temaBtn = () => '<button type="button" data-tema aria-label="Ubah tema terang atau gelap" class="no-print w-[44px] h-[44px] shrink-0 rounded ' + LOW + ' border ' + LINE + ' flex items-center justify-center">' + icon('dark_mode', 'text-title-md') + '</button>';
  const memuat = t => '<section class="' + CARD + ' p-5 flex flex-col gap-3" aria-busy="true"><div class="h-4 rounded ' + LOW + ' animate-pulse w-full"></div><div class="h-4 rounded ' + LOW + ' animate-pulse w-4/5"></div><div class="h-4 rounded ' + LOW + ' animate-pulse w-3/5"></div><p class="font-body text-body-md ' + MUTED + '">' + (t || 'Mengambil data…') + '</p></section>';
  const keadaan = (judul, ic, pesan, aksi, netral) => '<section class="' + CARD + ' p-5 flex flex-col items-center text-center gap-3 max-w-md w-full mx-auto"><div class="w-14 h-14 rounded-full ' + (netral ? NETRAL : WARN) + ' flex items-center justify-center">' + icon(ic, 'text-headline-lg') + '</div><h2 class="font-headline text-title-lg ' + HEAD + '">' + judul + '</h2><p class="font-body text-body-md ' + MUTED + '">' + pesan + '</p>' + (aksi || '') + '</section>';

  function toast(pesan, galat) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.className = 'toast' + (galat ? ' galat' : ''); t.textContent = pesan; t.hidden = false;
    clearTimeout(t._x); t._x = setTimeout(() => { t.hidden = true; }, galat ? 6000 : 2800);
  }
  /* dialog konfirmasi -> Promise<boolean>; isi boleh memuat input */
  function dialog(judul, isi, ya, tanpaBatal) {
    return new Promise(res => {
      const d = document.createElement('dialog');
      d.className = 'rounded-lg p-5 w-[92vw] max-w-lg ' + SURF + ' text-light-on-surface dark:text-dark-on-surface';
      d.innerHTML = '<form method="dialog" class="flex flex-col gap-3"><h3 class="font-headline text-title-lg">' + judul + '</h3><div class="flex flex-col gap-3 max-h-[60vh] overflow-y-auto">' + isi + '</div><div class="flex flex-wrap justify-end gap-2">' + (tanpaBatal ? '' : '<button value="batal" class="min-h-[44px] px-4 rounded border ' + LINE + ' font-label text-label-lg">Batal</button>') + '<button value="ya" class="min-h-[44px] px-4 rounded ' + BTN.primary + ' font-label text-label-lg">' + (ya || 'Lanjutkan') + '</button></div></form>';
      document.body.appendChild(d);
      d.addEventListener('close', () => { const ok = d.returnValue === 'ya'; const data = Object.fromEntries(new FormData(d.querySelector('form'))); d.remove(); res(ok ? (Object.keys(data).length ? data : true) : false); });
      d.showModal();
    });
  }
  /* jalankan aksi tombol: kunci tombol, tampilkan galat */
  async function jalan(tombol, fn, sukses) {
    if (tombol && tombol.dataset.sibuk) return;
    const asal = tombol && tombol.innerHTML;
    if (tombol) { tombol.dataset.sibuk = '1'; tombol.disabled = true; tombol.innerHTML = icon('progress_activity', 'putar') + '<span>Memproses…</span>'; }
    try { const h = await fn(); if (sukses) toast(sukses); return h; }
    catch (e) { console.error(e); toast(e.message || 'Gagal.', true); }
    finally { if (tombol && tombol.isConnected) { tombol.innerHTML = asal; tombol.disabled = false; delete tombol.dataset.sibuk; } }
  }
  const pct = (x, d) => x === null || x === undefined || x === '' ? '–' : (x * 100).toFixed(d === undefined ? 1 : d).replace('.', ',') + '%';
  const tgl = s => s ? new Date(s).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
  const tglPendek = s => s ? new Date(s).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '–';
  const ukuran = b => b >= 1073741824 ? (b / 1073741824).toFixed(2).replace('.', ',') + ' GB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
  const keTanggalInput = s => { if (!s) return ''; const d = new Date(s); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const dariTanggalInput = s => s ? new Date(s).toISOString() : '';

  const bacaDataUrl = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  const b64 = async blob => (await bacaDataUrl(blob)).split(',')[1];
  function muatGambar(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak bisa dibaca.')); i.src = src; }); }
  /* kecilkan gambar di perangkat sampai <= maksByte */
  async function kompres(sumber, sisiMaks, maksByte, tipe) {
    const url = sumber instanceof Blob ? URL.createObjectURL(sumber) : null;
    const img = sumber instanceof HTMLCanvasElement ? sumber : await muatGambar(url || sumber);
    let sisi = sisiMaks, mutu = 0.85, hasil;
    for (let i = 0; i < 7; i++) {
      const s = Math.min(1, sisi / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      hasil = c.toDataURL(tipe || 'image/jpeg', mutu);
      if (hasil.length * 0.75 <= maksByte) break;
      mutu -= 0.08; sisi = Math.round(sisi * 0.87);
    }
    if (url) URL.revokeObjectURL(url);
    return hasil;
  }
  function unduh(nama, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  async function salin(teks) { try { await navigator.clipboard.writeText(teks); toast('Disalin.'); } catch (e) { await dialog('Salin manual', area('t', teks, 8), 'Tutup', true); } }
  const form = el => Object.fromEntries(Array.from(el.querySelectorAll('[name]')).map(i => [i.name, i.type === 'checkbox' ? i.checked : i.value]));

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-tema]');
    if (t) { const g = document.documentElement.classList.toggle('dark'); try { localStorage.setItem('tema', g ? 'gelap' : 'terang'); } catch (x) {} return; }
    const tb = e.target.closest('[data-tab]');
    if (tb) {
      const g = tb.dataset.tab.split(':')[0];
      document.querySelectorAll('[data-tab^="' + g + ':"]').forEach(x => x.classList.toggle('aktif', x === tb));
      document.querySelectorAll('[data-pane^="' + g + ':"]').forEach(x => x.classList.toggle('hidden', x.dataset.pane !== tb.dataset.tab));
    }
  });
  /* Hak cipta di tampilan aplikasi saja (kelas no-print: tidak ikut tercetak). Teks tetap di kode, tidak bisa diubah dari Pengaturan. */
  const HAK_CIPTA = '© 2026 A Mustopa F';
  const hakCipta = kelas => '<p data-hakcipta class="no-print font-mono text-mono-sm text-center ' + MUTED + ' ' + (kelas || '') + '">' + HAK_CIPTA + '</p>';
  window.U = { badgeAlur, hakCipta, E, SURF, LOW, LINE, CARD, MUTED, HEAD, INPUT, OK, WARN, KO, NETRAL, BTN, icon, btn, badge, badgeRek, badgeStatus, card, field, input, area, select, alert, table, tabs, bar, logo, temaBtn, memuat, keadaan, toast, dialog, jalan, pct, tgl, tglPendek, ukuran, keTanggalInput, dariTanggalInput, bacaDataUrl, b64, muatGambar, kompres, unduh, salin, form };
})();
