/* Interview Kandidat v1.2 — beranda: periksa format tautan undangan */
(function () {
  const input = document.getElementById('inviteCodeInput'), banner = document.getElementById('codeValidatorBanner'), teks = document.getElementById('codeValidatorText');
  const sah = v => { try { const u = new URL(v.trim()); return u.origin === location.origin && /^\/tes(\.html)?$/.test(u.pathname) && /^[A-Za-z0-9_-]{30,}$/.test(u.searchParams.get('t') || ''); } catch (e) { return false; } };
  input.addEventListener('input', () => {
    const ok = sah(input.value);
    banner.className = 'flex items-center gap-2.5 px-3.5 py-2.5 rounded ' + (ok ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-on-warning-container');
    teks.textContent = ok ? 'Format tautan benar. Diperiksa server saat dibuka.' : (input.value.trim() ? 'Tempel tautan lengkap dari pesan WhatsApp' : 'Tautan berlaku 24 jam dari jadwal tes');
  });
  document.getElementById('bukaTautan').addEventListener('click', () => {
    if (sah(input.value)) location.href = input.value.trim();
    else { input.focus(); U.toast('Tempel tautan lengkap dari pesan WhatsApp HRD.', true); }
  });
})();
