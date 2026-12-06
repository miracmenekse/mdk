// Kapı: story 277 — Modeller, Depo, Araştırma ve Personalar ekranları Web Awesome ile.
// Saf HTML üreticileri + sahte kap/mdk ile bağlama (Electron gerekmez; Tara ve test koşusu gerçek ağa/teste çıkmasın).
import assert from 'node:assert/strict';

const { modellerOrta, modellerBagla } = await import('../uygulama/ekran/modeller.mjs');
const { depoOrta, depoBagla } = await import('../uygulama/ekran/depo.mjs');
const { arastirmaOrta, arastirmaBagla } = await import('../uygulama/ekran/arastirma.mjs');
const { personaOrta, personaBagla } = await import('../uygulama/ekran/persona.mjs');

const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const ertele = () => { let coz, red; const p = new Promise((a, b) => { coz = a; red = b; }); return { p, coz, red }; };
const yukleniyor = (el) => el.loading === true || el.attrs.has('loading');

// Sahte öğe: nitelikler, olay dinleyicileri, loading/disabled özelliği
function oge(veri = {}) {
  const el = {
    attrs: new Map(), dinleyiciler: {}, dataset: veri.dataset ?? {}, id: veri.id ?? '', textContent: '', innerHTML: '', value: veri.value ?? '',
    loading: false, disabled: false,
    setAttribute(a, v = '') { el.attrs.set(a, String(v)); }, removeAttribute(a) { el.attrs.delete(a); },
    toggleAttribute(a, z) { const v = z ?? !el.attrs.has(a); if (v) el.attrs.set(a, ''); else el.attrs.delete(a); return v; },
    hasAttribute(a) { return el.attrs.has(a); }, getAttribute(a) { return el.attrs.get(a) ?? null; },
    addEventListener(t, f) { (el.dinleyiciler[t] ||= []).push(f); }, removeEventListener(t, f) { el.dinleyiciler[t] = (el.dinleyiciler[t] ?? []).filter((x) => x !== f); },
    closest() { return el; }, contains() { return true; }, focus() {}, reportValidity() { return true; }, checkValidity() { return true; },
  };
  return el;
}
const tetikle = (el, tur, olay = {}) => { for (const f of el.dinleyiciler[tur] ?? []) f({ target: el, preventDefault() {}, stopPropagation() {}, ...olay }); };

const yerelYok = (h, ad) => assert.doesNotMatch(h, /<(?:button|select|textarea|details)\b|<input\b/i, `${ad}: yerel denetim kalmaz`);

// ---------------------------------------------------------------------------
// Senaryo 1: Modeller — görev modeli wa-select ile seçilir ve bugünkü gibi kaydedilir
// ---------------------------------------------------------------------------
const SNAP = {
  gorevler: [{ gorev: 'kod', modeller: ['a/x'] }],
  serbestModeller: ['a/x', 'b/y'],
  modeller: [{ model: 'a/x', deneme: 1, gecti: 1 }],
};
{
  const h = modellerOrta(SNAP);
  assert.match(h, /<wa-select\b[^>]*class=["'][^"']*gorev-model[^"']*["'][^>]*data-gorev=["']kod["']|<wa-select\b[^>]*data-gorev=["']kod["'][^>]*class=["'][^"']*gorev-model/, 'Senaryo 1: görev modeli wa-select');
  assert.match(h, /<wa-option\b[^>]*value=["']b\/y["']/, 'Senaryo 1: seçenekler wa-option');
  yerelYok(h, 'Senaryo 1 modellerOrta');
  const kap = oge();
  const cagrilar = [];
  await modellerBagla({ kap, sag: oge(), snap: SNAP, mdk: { api: async (yol, govde) => { cagrilar.push([yol, govde]); return { tamam: true }; } } });
  const secim = oge({ dataset: { gorev: 'kod', sira: '0' }, value: 'b/y' });
  tetikle(kap, 'change', { target: secim });
  await uyu(10);
  assert.deepEqual(cagrilar.find(([y]) => y === '/api/gorev-model')?.[1], { gorev: 'kod', sira: 0, model: 'b/y' }, 'Senaryo 1: seçim PLAN yazımına gider');
}

// ---------------------------------------------------------------------------
// Senaryo 2: Depo — "Testleri çalıştır" koşu boyunca yükleniyor, sonuç geçti/kaldı rozeti
// ---------------------------------------------------------------------------
const DEPO = { var: true, yerel: { dal: 'main', ileri: 0, geri: 0 }, surum: '1.0', yayimlanmamis: [], sonK: [] };
{
  const h = depoOrta(DEPO);
  assert.match(h, /<wa-button\b[^>]*data-test-calistir/, 'Senaryo 2: Testleri çalıştır wa-button');
  yerelYok(h, 'Senaryo 2 depoOrta');
  for (const [gecti, rozet] of [[true, /geçti/], [false, /kaldı/]]) {
    const kap = oge(); const dugme = oge(); const sonuc = oge();
    kap.querySelector = (s) => (/test-calistir/.test(s) ? dugme : /test-sonuc/.test(s) ? sonuc : null);
    kap.querySelectorAll = (s) => [kap.querySelector(s)].filter(Boolean);
    const test = ertele();
    const mdk = { api: (yol) => (yol === '/api/test' ? test.p : Promise.resolve({ depo: DEPO })) };
    await depoBagla({ kap, mdk });
    tetikle(dugme, 'click');
    await uyu(10);
    assert.equal(yukleniyor(dugme), true, `Senaryo 2: koşu sürerken düğme yükleniyor (${gecti ? 'geçti' : 'kaldı'})`);
    test.coz({ gecti, cikti: 'çıktı' });
    await uyu(20);
    assert.equal(yukleniyor(dugme), false, 'Senaryo 2: koşu bitince yükleniyor kalkar');
    const gorunen = `${kap.innerHTML} ${sonuc.innerHTML} ${sonuc.textContent}`;
    const m = gorunen.match(/<wa-badge\b([^>]*)>([^<]*)</);
    assert.ok(m, 'Senaryo 2: sonuç wa-badge ile gösterilir');
    assert.match(m[2], rozet, 'Senaryo 2: rozet metni');
    assert.match(m[1], gecti ? /variant=["']success["']/ : /variant=["']danger["']/, 'Senaryo 2: rozet rengi');
  }
}

// ---------------------------------------------------------------------------
// Senaryo 3: Araştırma — Tara sürerken yükleniyor; işaret düğmeleri wa-button
// ---------------------------------------------------------------------------
const RADAR = { sonuc: { ts: '2026-12-06', adaylar: [{ repo: 'a/b', aciklama: 'x' }], degisenler: [] }, isaretler: {} };
{
  const h = arastirmaOrta({ radar: RADAR, eski: { metin: 'eski not' } });
  assert.match(h, /<wa-button\b[^>]*data-tara/, 'Senaryo 3: Tara wa-button');
  assert.ok((h.match(/<wa-button\b[^>]*data-isaret=/g) || []).length >= 2, 'Senaryo 3: işaret düğmeleri wa-button');
  assert.match(arastirmaOrta({ radar: RADAR, taraniyor: true }), /<wa-button\b[^>]*data-tara[^>]*\bloading\b|<wa-button\b[^>]*\bloading\b[^>]*data-tara/, 'Senaryo 3: taranırken loading');
  yerelYok(h, 'Senaryo 3 arastirmaOrta');
  const kap = oge();
  const tara = ertele();
  const mdk = { api: (yol) => (yol === '/api/radar-tara' ? tara.p : yol === '/api/radar' ? Promise.resolve(RADAR) : Promise.resolve(null)) };
  await arastirmaBagla({ kap, mdk });
  const dugme = oge({ dataset: { tara: '1' }, id: 'radar-tara' });
  tetikle(kap, 'click', { target: dugme });
  await uyu(10);
  assert.match(kap.innerHTML, /<wa-button\b[^>]*data-tara[^>]*\bloading\b|<wa-button\b[^>]*\bloading\b[^>]*data-tara/, 'Senaryo 3: Tara sürerken düğme yükleniyor');
  tara.coz({ basladi: true });
  await uyu(50);
  assert.doesNotMatch(kap.innerHTML, /<wa-button\b[^>]*data-tara[^>]*\bloading\b/, 'Senaryo 3: tarama bitince yükleniyor kalkar');
}

// ---------------------------------------------------------------------------
// Senaryo 4: Personalar — alanlar wa-input/wa-textarea; zorunlu alan boşsa gönderilmez; eklenen listede görünür
// ---------------------------------------------------------------------------
{
  const h = personaOrta({ personalar: [{ ad: 'Ayşe', optimize: 'hız' }] });
  assert.match(h, /<wa-input\b[^>]*name=["']ad["'][^>]*required|<wa-input\b[^>]*required[^>]*name=["']ad["']/, 'Senaryo 4: Ad wa-input zorunlu');
  assert.match(h, /<wa-textarea\b[^>]*name=["']optimize["'][^>]*required|<wa-textarea\b[^>]*required[^>]*name=["']optimize["']/, 'Senaryo 4: Optimize wa-textarea zorunlu');
  assert.match(h, /<wa-textarea\b[^>]*name=["']korluk["']/, 'Senaryo 4: Körlüğü wa-textarea');
  assert.match(h, /<wa-button\b[^>]*type=["']submit["'][^>]*>\s*Persona ekle/, 'Senaryo 4: Persona ekle wa-button');
  assert.match(h, /<wa-input\b[^>]*name=["']metin["']/, 'Senaryo 4: geri bildirim wa-input');
  yerelYok(h, 'Senaryo 4 personaOrta');

  let takim = { personalar: [{ ad: 'Ayşe', optimize: 'hız' }] };
  const kayitlar = [];
  const mdk = { api: async (yol, govde) => { if (yol === '/api/persona-takim') { kayitlar.push(govde); takim = govde; return { tamam: true }; } return { personaTakim: takim }; } };
  const kap = oge();
  const alan = (v) => oge({ value: v });
  const form = oge({ id: 'persona-ekle' });
  form.elements = { ad: alan(''), optimize: alan('kalite'), korluk: alan(''), soru: alan('') };
  kap.querySelector = (s) => (/persona-ekle/.test(s) ? form : /persona-hata/.test(s) ? oge() : null);
  kap.querySelectorAll = () => [];
  await personaBagla({ kap, mdk });
  tetikle(form, 'submit');
  await uyu(20);
  assert.equal(kayitlar.length, 0, 'Senaryo 4: Ad boşken gönderilmez');
  form.elements.ad.value = 'Mehmet'; form.elements.optimize.value = '';
  tetikle(form, 'submit');
  await uyu(20);
  assert.equal(kayitlar.length, 0, 'Senaryo 4: Optimize boşken gönderilmez');
  form.elements.optimize.value = 'kalite';
  tetikle(form, 'submit');
  await uyu(30);
  assert.equal(kayitlar.length, 1, 'Senaryo 4: dolu form gönderilir');
  assert.ok(kayitlar[0].personalar.some((p) => p.ad === 'Mehmet'), 'Senaryo 4: yeni persona kaydedildi');
  assert.match(kap.innerHTML, /Mehmet/, 'Senaryo 4: eklenen persona listede görünür');
}

// ---------------------------------------------------------------------------
// Senaryo 5: veri alınamadı → kırmızı uyarı kutusu (wa-callout danger)
// ---------------------------------------------------------------------------
{
  const bozuk = { api: async () => { throw new Error('bağlantı yok'); } };
  const kontrol = (h, ad) => {
    assert.match(h, /<wa-callout\b[^>]*variant=["']danger["']/, `Senaryo 5: ${ad} hatası kırmızı uyarı kutusunda`);
    assert.match(h, /bağlantı yok|alınamadı|başarısız/i, `Senaryo 5: ${ad} hata metni`);
  };
  const k1 = oge(); k1.querySelector = () => null; await depoBagla({ kap: k1, mdk: bozuk }); kontrol(k1.innerHTML, 'Depo');
  const k2 = oge(); k2.querySelector = () => null; k2.querySelectorAll = () => []; await personaBagla({ kap: k2, mdk: bozuk }); kontrol(k2.innerHTML, 'Personalar');
  const k3 = oge(); await arastirmaBagla({ kap: k3, mdk: bozuk }); kontrol(k3.innerHTML, 'Araştırma');
}

console.log('uygulama-ekranlar-wa ok');
