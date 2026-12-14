// Epic tartışma ağırlık formu: saf işlevler. Persona çarpanları 0–3 arası, yüzdeler en büyük kalan yöntemiyle 100'e tamamlanır.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Ağırlıkları toplamı 100 olan yüzdelere çevirir: en büyük kalan yöntemi, eşitlikte giriş sırası korunur.
export function yuzdeler(agirlik = {}) {
  const adlar = Object.keys(agirlik ?? {});
  const sayilar = adlar.map((ad) => {
    const n = Number(agirlik[ad]);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  const toplam = sayilar.reduce((t, n) => t + n, 0);
  const sonuc = {};
  if (toplam <= 0) {
    for (const ad of adlar) sonuc[ad] = 0;
    return sonuc;
  }
  const taban = sayilar.map((n) => Math.floor((n * 100) / toplam));
  const kalanlar = sayilar.map((n, i) => ({ i, pay: (n * 100) / toplam - taban[i] })).sort((a, b) => b.pay - a.pay || a.i - b.i);
  let artan = 100 - taban.reduce((t, n) => t + n, 0);
  const dagitim = taban.slice();
  for (let j = 0; j < kalanlar.length && artan > 0; j += 1, artan -= 1) dagitim[kalanlar[j].i] += 1;
  adlar.forEach((ad, i) => { sonuc[ad] = dagitim[i]; });
  return sonuc;
}

// Bir persona çarpanını ±1 değiştirir; 0–3 sınırında kalır ve girdiyi değiştirmez.
export function carpanDegis(agirlik = {}, ad, degisim) {
  const mevcut = Number(agirlik?.[ad]);
  const temel = Number.isFinite(mevcut) ? mevcut : 0;
  const yeni = Math.max(0, Math.min(3, temel + (Number(degisim) || 0)));
  return { ...(agirlik ?? {}), [ad]: yeni };
}

// Süren tartışma canlı izlenir; bitti/yok/yetersiz durumunda izleme gerekmez.
export function izlemeGerekli(tartisma) {
  return Boolean(tartisma && tartisma.durum === 'suruyor');
}

// Ağırlık formu: her persona için adın yazı boyu, çarpan rozeti, yüzde ve −/+ düğmeleri; altta başlat düğmesi.
export function tartisFormHtml(personalar = [], agirlik = {}, { yeniden = false } = {}) {
  const liste = (Array.isArray(personalar) ? personalar : []).filter((p) => p && typeof p.ad === 'string');
  const yzd = yuzdeler(agirlik);
  const carpan = (ad) => {
    const n = Number(agirlik?.[ad]);
    return Number.isFinite(n) ? Math.max(0, Math.min(3, n)) : 1;
  };
  const satirlar = liste.map((p) => {
    const c = carpan(p.ad);
    const boy = 11 + 2 * (c - 1);
    const soluk = c === 0 ? ' soluk' : '';
    const sus = c === 0 ? ';text-decoration:line-through' : '';
    return `<div class="tartis-persona${soluk}">`
      + `<span class="tartis-ad" style="font-size:${boy}pt${sus}">${kac(p.ad)}</span>`
      + `<span class="tartis-carpan">×${c}</span><span class="tartis-yuzde">%${yzd[p.ad] ?? 0}</span>`
      + `<button type="button" class="tartis-eksi" data-tartis-carpan="${kac(p.ad)}" data-tartis-yon="-1" aria-label="${kac(p.ad)} ağırlığını azalt">−</button>`
      + `<button type="button" class="tartis-arti" data-tartis-carpan="${kac(p.ad)}" data-tartis-yon="1" aria-label="${kac(p.ad)} ağırlığını artır">+</button>`
      + '</div>';
  }).join('');
  const dolu = liste.filter((p) => carpan(p.ad) > 0).length;
  const yetersiz = dolu < 2;
  const ipucu = yetersiz ? '<p class="tartis-ipucu">Tartışma için en az 2 persona gerekli</p>' : '';
  const dugme = `<button type="button" class="tartis-baslat" data-tartis-baslat="1"${yetersiz ? ' disabled' : ''}>${yeniden ? 'Yeniden tartıştır' : 'Personalarla tartıştır'}</button>`;
  return `<form class="tartis-form"><h3>Persona ağırlıkları</h3>${satirlar}${ipucu}<div class="tartis-dugmeler">${dugme}</div></form>`;
}

// Ekran için karar: form yalnız analiz/tasarım aşamasındaki onaysız Epic'te çizilir; ağırlık önceki tartışmadan gelir.
export function tartisBlok(personalarHam, tartisma, epik) {
  const personalar = (Array.isArray(personalarHam) ? personalarHam : []).filter((p) => p && typeof p.ad === 'string');
  const gerekli = /^(analiz|tasar)/i.test(epik?.durum ?? '') && !epik?.onay && personalar.length > 0;
  if (!gerekli) return { gerekli: false, html: '', personalar, agirlik: {}, yeniden: false };
  const onceki = new Map((Array.isArray(tartisma?.personalar) ? tartisma.personalar : []).map((p) => [p?.ad, Number(p?.carpan)]));
  const agirlik = {};
  for (const p of personalar) {
    const c = onceki.get(p.ad);
    agirlik[p.ad] = Number.isFinite(c) ? Math.max(0, Math.min(3, c)) : 1;
  }
  const yeniden = tartisma?.durum === 'bitti';
  return { gerekli, html: `<div id="tartis-form">${tartisFormHtml(personalar, agirlik, { yeniden })}</div>`, personalar, agirlik, yeniden };
}
