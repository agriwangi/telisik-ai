/* Interview Kandidat v2.3 — klien API (POST text/plain agar tanpa preflight CORS) */
(function () {
  const KUNCI = 'telisik_sesi';
  const Sesi = {
    baca() { try { const s = JSON.parse(localStorage.getItem(KUNCI) || 'null'); return s && s.berakhir > Date.now() ? s : null; } catch (e) { return null; } },
    simpan(s) { try { localStorage.setItem(KUNCI, JSON.stringify(s)); } catch (e) {} },
    hapus() { try { localStorage.removeItem(KUNCI); } catch (e) {} }
  };
  /* v2.0: mode simulasi peran (hanya dihormati server bila akun asli Super Admin; hanya mengurangi izin) */
  const KUNCI_SIM = 'telisik_simulasi';
  const Simulasi = {
    baca() { try { return sessionStorage.getItem(KUNCI_SIM) || ''; } catch (e) { return ''; } },
    atur(peran) { try { if (peran) sessionStorage.setItem(KUNCI_SIM, peran); else sessionStorage.removeItem(KUNCI_SIM); } catch (e) {} }
  };
  const idAcak = () => Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36)).join('');
  const tunda = ms => new Promise(r => setTimeout(r, ms));
  const siap = () => !/GANTI/.test(KONFIG.API_URL);

  async function sekali(badan, batasMs) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), batasMs);
    try {
      const res = await fetch(KONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: badan, redirect: 'follow', signal: ctl.signal });
      const teks = await res.text();
      try { return JSON.parse(teks); } catch (e) { return { success: false, code: 'SIBUK', message: 'Server sedang ramai. Coba lagi.' }; }
    } catch (e) {
      return { success: false, code: 'JARINGAN', message: 'Tidak ada sambungan. Periksa sinyal lalu coba lagi.' };
    } finally { clearTimeout(t); }
  }

  /* opsi: token (kandidat), requestId, ulang (jumlah coba ulang saat SIBUK), batas (ms) */
  async function api(action, data, opsi) {
    opsi = opsi || {};
    if (!siap()) throw Object.assign(new Error('Aplikasi belum dikonfigurasi: isi js/config.js.'), { code: 'BELUM_SETUP' });
    const sesi = Sesi.baca();
    const badan = JSON.stringify({ action, data: data || {}, token: opsi.token || (sesi && sesi.token) || '', requestId: opsi.requestId || idAcak(), simulasi: opsi.token ? '' : Simulasi.baca() });
    const lama = /^(ai\.|pindai|bidang\.ai|laporan|undangan\.massal|tertulis\.(nilaiAi|unggah|buatSesi|cetak|gambar)|tes\.transkripsi|wawancara\.transkripsi|rekaman\.(putar|ulang))/.test(action);
    let ulang = opsi.ulang === undefined ? 2 : opsi.ulang, jeda = 2000, hasil;
    for (;;) {
      hasil = await sekali(badan, opsi.batas || (lama ? 330000 : 45000));
      if (hasil.success) return hasil.data;
      if (hasil.code !== 'SIBUK' || ulang-- <= 0) break;
      await tunda(jeda + Math.random() * 1500); jeda *= 2;
    }
    if (hasil.code === 'MASUK_DULU' && !opsi.token) { Sesi.hapus(); Simulasi.atur(''); location.hash = '#/masuk'; }
    throw Object.assign(new Error(hasil.message || 'Gagal.'), { code: hasil.code });
  }
  Object.assign(window, { api, Sesi, Simulasi, idAcak, tunda });
})();
