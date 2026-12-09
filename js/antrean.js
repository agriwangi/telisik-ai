/* Interview Kandidat v1.3 — antrean unggah kandidat: tersimpan di perangkat (IndexedDB), satu permintaan berjalan,
   prioritas jawaban > kejadian > audio > snapshot, jeda acak 0-4,5 detik, coba ulang 2/4/8/16/30 detik. */
(function () {
  const PRIO = { jawaban: 1, kejadian: 2, audio: 3, snapshot: 4 };
  const JITTER_MS = 4500, JEDA = [2000, 4000, 8000, 16000, 30000];
  let db = null, kirimFn = null, statusFn = () => {}, berjalan = false, gagal = 0, timer = null, kunci = '', memori = new Map(), fatalFn = () => {};

  function buka() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('telisik_antrean', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('item', { keyPath: 'id' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  const tx = (mode, fn) => new Promise(res => {
    if (!db) return res(null);
    const t = db.transaction('item', mode), r = fn(t.objectStore('item'));
    t.oncomplete = () => res(r ? r.result : null); t.onerror = () => res(null); t.onabort = () => res(null);
  });
  async function semua() {
    const d = db ? ((await tx('readonly', s => s.getAll())) || []) : [];
    const gabung = new Map(d.map(x => [x.id, x]));
    memori.forEach((v, k) => gabung.set(k, v));
    return Array.from(gabung.values()).filter(x => x.kunci === kunci).sort((a, b) => PRIO[a.jenis] - PRIO[b.jenis] || a.dibuat - b.dibuat);
  }
  async function taruh(item) { const ok = db && await tx('readwrite', s => s.put(item)); if (!ok) memori.set(item.id, item); else memori.delete(item.id); }
  async function buang(id) { memori.delete(id); await tx('readwrite', s => s.delete(id)); }
  async function lapor(keadaan) { statusFn({ jumlah: (await semua()).length, keadaan }); }

  async function tambah(jenis, data, slot) {
    /* slot: item dengan slot sama ditimpa (jawaban per nomor, audio per nomor) */
    const id = kunci + '|' + (slot || jenis + '|' + idAcak());
    await taruh({ id, kunci, jenis, data, dibuat: Date.now(), rid: idAcak() });
    if (jenis === 'snapshot') { const s = (await semua()).filter(x => x.jenis === 'snapshot'); for (const x of s.slice(0, -3)) await buang(x.id); }
    await lapor('menunggu');
    jadwalkan(Math.random() * (jenis === 'jawaban' ? 1500 : JITTER_MS));
  }
  function jadwalkan(ms) { if (timer || berjalan) return; timer = setTimeout(() => { timer = null; proses(); }, ms); }
  async function proses() {
    if (berjalan) return;
    const item = (await semua())[0];
    if (!item) { await lapor('tersimpan'); return; }
    berjalan = true; await lapor('mengirim');
    try {
      await kirimFn(item);
      const kini = (await semua()).find(x => x.id === item.id);
      if (kini && kini.rid === item.rid) await buang(item.id);
      gagal = 0; berjalan = false;
      if ((await semua()).length) jadwalkan(300); else await lapor('tersimpan');
    } catch (e) {
      berjalan = false;
      if (['JARINGAN', 'SIBUK', 'SERVER', undefined].includes(e.code)) {
        const ms = JEDA[Math.min(gagal++, JEDA.length - 1)] + Math.random() * JITTER_MS;
        await lapor(e.code === 'JARINGAN' ? 'sinyal' : 'sibuk'); jadwalkan(ms);
      } else if (e.code === 'VALIDASI') { await buang(item.id); U.toast(e.message, true); jadwalkan(500); }
      else { await lapor('berhenti'); fatalFn(e); }
    }
  }
  /* kirim semua sekarang; dipakai sebelum penutupan sesi */
  async function kosongkan(batasMs) {
    const akhir = Date.now() + (batasMs || 90000);
    while (Date.now() < akhir) {
      if (!(await semua()).length && !berjalan) return true;
      if (!berjalan) { clearTimeout(timer); timer = null; await proses(); }
      await tunda(700);
    }
    return false;
  }
  window.Antrean = {
    async mulai(k, kirim, status, fatal) { kunci = k; kirimFn = kirim; statusFn = status || statusFn; fatalFn = fatal || fatalFn; db = await buka(); await lapor('tersimpan'); jadwalkan(Math.random() * JITTER_MS); },
    tambah, kosongkan, semua,
    async bersihkan() { for (const x of await semua()) await buang(x.id); }
  };
  window.addEventListener('online', () => { clearTimeout(timer); timer = null; jadwalkan(Math.random() * JITTER_MS); });
})();
