// Açık/koyu tema (story 274). İçe aktarımda DOM'a dokunmaz; tarayıcıda [data-tema] düğmesini bağlar.
const ANAHTAR = 'mdk-tema';

export function temaOku(depo) {
  try { return depo.getItem(ANAHTAR) === 'acik' ? 'acik' : 'koyu'; } catch { return 'koyu'; }
}

export function temaUygula(belge, tema) {
  const kok = belge.documentElement;
  kok.classList.toggle('wa-dark', tema !== 'acik');
  kok.classList.toggle('wa-light', tema === 'acik');
  belge.querySelectorAll('[data-tema]').forEach((d) => { d.textContent = tema === 'acik' ? 'Koyu tema' : 'Açık tema'; });
}

export function temaBagla(belge, depo) {
  let tema = temaOku(depo);
  temaUygula(belge, tema);
  belge.addEventListener('click', (e) => {
    if (!e.target?.closest?.('[data-tema]')) return;
    tema = tema === 'acik' ? 'koyu' : 'acik';
    try { depo.setItem(ANAHTAR, tema); } catch {}
    temaUygula(belge, tema);
  });
}

if (typeof document !== 'undefined') temaBagla(document, localStorage);
