// Kapı (adım 371): Epic ekranı ağırlık formu, başlatma ve canlı izleme.
// Saf işlevler uygulama/ekran/tartis-form.mjs'ten içe aktarılır; ağa çıkılmaz.
import assert from 'node:assert/strict';

const mod = await import('../uygulama/ekran/tartis-form.mjs').catch(() => null);
const { yuzdeler, carpanDegis, tartisFormHtml, izlemeGerekli } = mod ?? {};

// HTML varlıklarını çözer; yazı boyu gibi nitelik değerleri duz() ile silinmesin diye ayrı tutulur.
const coz = (h) => String(h ?? '')
  .replace(/&times;|&#0*215;|&#x0*d7;/gi, '×')
  .replace(/&minus;|&#0*8722;|&#x0*2212;/gi, '−')
  .replace(/&plus;|&#0*43;/gi, '+')
  .replace(/&quot;|&#0*34;/gi, '"')
  .replace(/&#0*39;|&apos;/gi, "'")
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&amp;/gi, '&');
const duz = (h) => coz(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const say = (metin, re) => (String(metin).match(re) || []).length;
const yuzde = (y, ad) => {
  if (Array.isArray(y)) return y.find((x) => x?.ad === ad)?.yuzde;
  const v = y?.[ad];
  return typeof v === 'number' ? v : v?.yuzde;
};
// Adın en yakın yazı boyu (pt): adın önündeki son ya da ardındaki ilk "NNpt" değeri.
const boy = (ham, ad) => {
  const s = String(ham);
  const i = s.indexOf(ad);
  if (i < 0) return NaN;
  const once = [...s.slice(0, i).matchAll(/(\d+)\s*pt/g)].pop();
  const sonra = /(\d+)\s*pt/.exec(s.slice(i));
  const onceUzak = once ? i - (once.index + once[0].length) : Infinity;
  const sonraUzak = sonra ? sonra.index : Infinity;
  if (sonraUzak < onceUzak) return Number(sonra[1]);
  return once ? Number(once[1]) : NaN;
};

// Senaryo 1
{
  const personalar = [{ ad: 'Ürün Sahibi' }, { ad: 'Mühendis' }, { ad: 'Eleştirmen' }, { ad: 'Tasarımcı' }];
  const agirlik = { 'Ürün Sahibi': 1, Mühendis: 1, Eleştirmen: 1, Tasarımcı: 1 };
  assert.equal(typeof tartisFormHtml, 'function', 'Senaryo 1: tartisFormHtml dışa aktarılmalı');
  const h = tartisFormHtml(personalar, agirlik, { yeniden: false });
  const d = duz(h);
  for (const p of personalar) assert.ok(d.includes(p.ad), `Senaryo 1: ${p.ad} personası formda görünmeli`);
  assert.ok(say(d, /×\s*1/g) >= personalar.length, 'Senaryo 1: her persona için ×1 çarpanı görünmeli');
  assert.ok(say(d, /%\s*25/g) >= personalar.length, 'Senaryo 1: her persona için %25 payı görünmeli');
  assert.ok(say(d, /−/g) >= personalar.length, 'Senaryo 1: her persona için − düğmesi olmalı');
  assert.ok(say(d, /\+/g) >= personalar.length, 'Senaryo 1: her persona için + düğmesi olmalı');
  assert.ok(d.includes('Personalarla tartıştır'), 'Senaryo 1: "Personalarla tartıştır" düğmesi olmalı');
}

// Senaryo 2
{
  const agirlik = { A: 1, B: 1, C: 1, D: 1 };
  assert.equal(typeof carpanDegis, 'function', 'Senaryo 2: carpanDegis dışa aktarılmalı');
  assert.equal(typeof yuzdeler, 'function', 'Senaryo 2: yuzdeler dışa aktarılmalı');
  const yeni = carpanDegis(agirlik, 'A', 1) ?? agirlik;
  assert.equal(yeni.A, 2, 'Senaryo 2: A için +1 sonrası çarpan ×2 olmalı');
  const y = yuzdeler(yeni);
  assert.equal(yuzde(y, 'A'), 40, 'Senaryo 2: A yüzdesi 40 olmalı');
  assert.equal(yuzde(y, 'B'), 20, 'Senaryo 2: B yüzdesi 20 olmalı');
  assert.equal(yuzde(y, 'C'), 20, 'Senaryo 2: C yüzdesi 20 olmalı');
  assert.equal(yuzde(y, 'D'), 20, 'Senaryo 2: D yüzdesi 20 olmalı');
}

// Senaryo 3
{
  const personalar = [{ ad: 'Ali' }, { ad: 'Bora' }, { ad: 'Cem' }];
  const agirlik = { Ali: 2, Bora: 1, Cem: 1 };
  const ham = coz(tartisFormHtml(personalar, agirlik, { yeniden: false }));
  const ali = boy(ham, 'Ali');
  const bora = boy(ham, 'Bora');
  assert.equal(ali, 13, 'Senaryo 3: ×2 olan Ali adının yazı boyu 13pt olmalı');
  assert.equal(bora, 11, 'Senaryo 3: ×1 olan Bora adının yazı boyu 11pt olmalı');
  assert.equal(ali - bora, 2, 'Senaryo 3: ×2 adın yazı boyu ×1 olandan 2pt büyük olmalı');
}

// Senaryo 4
{
  assert.equal(typeof carpanDegis, 'function', 'Senaryo 4: carpanDegis dışa aktarılmalı');
  const agirlik3 = { A: 3, B: 1 };
  const uc = carpanDegis(agirlik3, 'A', 1) ?? agirlik3;
  assert.equal(uc.A, 3, 'Senaryo 4: ×3 olan A +1 ile ×3 kalmalı');
  const agirlik0 = { A: 0, B: 1 };
  const sifir = carpanDegis(agirlik0, 'A', -1) ?? agirlik0;
  assert.equal(sifir.A, 0, 'Senaryo 4: ×0 olan A −1 ile ×0 kalmalı');
}

// Senaryo 5
{
  const personalar = [{ ad: 'Ali' }, { ad: 'Bora' }];
  const agirlik = { Ali: 1, Bora: 0 };
  const ham = coz(tartisFormHtml(personalar, agirlik, { yeniden: false }));
  const d = duz(ham);
  assert.match(ham, /\bdisabled\b/i, 'Senaryo 5: ×0 dışında tek persona varsa başlat düğmesi disabled olmalı');
  assert.ok(d.includes('en az 2 persona'), 'Senaryo 5: "en az 2 persona" ipucu görünmeli');
}

// Senaryo 6
{
  assert.equal(typeof izlemeGerekli, 'function', 'Senaryo 6: izlemeGerekli dışa aktarılmalı');
  assert.equal(izlemeGerekli({ durum: 'suruyor' }), true, 'Senaryo 6: süren tartışmada izleme gerekli olmalı');
  assert.equal(izlemeGerekli({ durum: 'bitti' }), false, 'Senaryo 6: biten tartışmada izleme gerekli olmamalı');
  assert.equal(izlemeGerekli(null), false, 'Senaryo 6: tartışma yokken izleme gerekli olmamalı');
}

// Senaryo 7
{
  const personalar = [{ ad: 'Ali' }, { ad: 'Bora' }, { ad: 'Cem' }];
  const agirlik = { Ali: 3, Bora: 2, Cem: 1 };
  const d = duz(tartisFormHtml(personalar, agirlik, { yeniden: true }));
  for (const p of personalar) assert.ok(d.includes(p.ad), `Senaryo 7: önceki ${p.ad} personası formda olmalı`);
  assert.ok(d.includes('Yeniden tartıştır'), 'Senaryo 7: düğme metni "Yeniden tartıştır" olmalı');
  assert.ok(say(d, /×\s*3/g) >= 1, 'Senaryo 7: Ali çarpanı önceki koşudaki ×3 olmalı');
  assert.ok(say(d, /×\s*2/g) >= 1, 'Senaryo 7: Bora çarpanı önceki koşudaki ×2 olmalı');
  assert.ok(say(d, /×\s*1/g) >= 1, 'Senaryo 7: Cem çarpanı önceki koşudaki ×1 olmalı');
}

console.log('tartis-form.test ok');
