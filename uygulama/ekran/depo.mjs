// Depo ekranı: git deposunun dalı, sürümü, yayımlanmamış ve son commit'leri, "Testleri çalıştır" düğmesi.
// Veri /api/durum'un depo alanından gelir; testler POST /api/test ile koşar (bitene kadar düğme kapalı).
// Ekranın HTML'ini kendisi yazar; panel/ altından içe aktarım yok.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const tarih = (t) => (typeof t === 'string' ? t.slice(0, 16).replace('T', ' ') : '');

function commitListesi(baslik, liste) {
  const satirlar = (Array.isArray(liste) ? liste : [])
    .map((c) => `<li><code>${kac(c?.kisa)}</code> <span>${kac(c?.mesaj)}</span> <time class="soluk">${kac(tarih(c?.tarih))}</time></li>`)
    .join('');
  return `<section class="kart"><h2>${baslik}</h2>${satirlar ? `<ul class="commit-liste">${satirlar}</ul>` : '<p class="bos">yok</p>'}</section>`;
}

export function depoOrta(d) {
  if (!d || !d.var) return '<section class="kart"><h2>Depo</h2><p class="bos">Git deposu bulunamadı</p></section>';
  const yerel = d.yerel ?? {};
  const hata = d.hata ? `<p class="uyari">${kac(d.hata)}</p>` : '';
  return `<section class="kart depo-ozet"><h2>Depo</h2>
    <div class="tp-satir"><span>Dal</span><b>${kac(yerel.dal ?? '—')}</b></div>
    <div class="tp-satir"><span>Sürüm</span><b>${kac(d.surum ?? '—')}</b></div>
    <div class="tp-satir"><span>Uzak</span><b>${kac(yerel.ileri ?? 0)} ileri · ${kac(yerel.geri ?? 0)} geri</b></div>
    ${hata}
    <wa-button class="test-calistir" data-test-calistir="1">Testleri çalıştır</wa-button>
    <pre class="test-sonuc" data-test-sonuc="1" aria-live="polite"></pre>
  </section>
  ${commitListesi('Yayımlanmamış commit’ler', d.yayimlanmamis)}
  ${commitListesi('Son commit’ler', d.sonK)}`;
}

// Son render edilen ekran ve koşu durumu. Canlı olayla ekran yeniden çizilse de koşu sürer ve düğme kapalı kalır.
let aktifKap = null;
let kosuyor = false;
let sayac = 0;

// gecti: undefined ise düz metin, true/false ise geçti/kaldı rozeti (wa-badge) ile yazılır.
const sonucYaz = (metin, gecti) => {
  const el = aktifKap?.querySelector?.('[data-test-sonuc]');
  if (!el) return;
  if (gecti === undefined) {
    el.textContent = metin;
    return;
  }
  const rozet = gecti
    ? '<wa-badge variant="success">Testler geçti</wa-badge>'
    : '<wa-badge variant="danger">Testler kaldı</wa-badge>';
  el.innerHTML = rozet + (metin ? `\n\n${kac(metin)}` : '');
};

// Koşu durumu: düğme ve sonuç alanı birlikte güncellenir.
function kosuDurumu(acik, metin) {
  kosuyor = acik;
  const dugme = aktifKap?.querySelector?.('[data-test-calistir]');
  if (dugme) {
    dugme.disabled = acik;
    dugme.loading = acik;
  }
  if (metin !== undefined) sonucYaz(metin);
}

async function testKos(mdk) {
  if (kosuyor) return;
  kosuDurumu(true, 'Testler koşuyor…');
  try {
    const s = await mdk.api('/api/test', {});
    const gecti = s?.gecti === true;
    const cikti = String(s?.cikti ?? '').slice(-1500);
    sonucYaz(cikti, gecti);
  } catch (e) {
    sonucYaz(`Testler çalıştırılamadı: ${e?.message ?? e}`);
  } finally {
    kosuDurumu(false);
  }
}

export async function depoBagla({ kap, mdk } = {}) {
  const sira = ++sayac;
  let depo;
  try {
    depo = (await mdk.api('/api/durum'))?.depo ?? null;
  } catch (e) {
    if (sira === sayac) kap.innerHTML = `<wa-callout variant="danger">Veri alınamadı: ${kac(e?.message ?? e)}</wa-callout>`;
    return;
  }
  if (sira !== sayac) return; // daha yeni bir çizim başladı
  aktifKap = kap;
  kap.innerHTML = depoOrta(depo);
  const dugme = kap.querySelector('[data-test-calistir]');
  if (dugme) dugme.addEventListener('click', () => testKos(mdk));
  if (kosuyor) kosuDurumu(true, 'Testler koşuyor…');
}
