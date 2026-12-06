// Kapı: adım 265 — Depo ekranı.
// Senaryo 1: Depo seçilince dal, sürüm, yayımlanmamış commit'ler ve son commit listesi görünür.
// Senaryo 2: "Testleri çalıştır" testleri /api/test ile koşar, sonuç geçti/kaldı görünür, düğme koşu bitene kadar kapalı.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, gecici, uyu } from './yardim.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { depoOrta, depoBagla } from '../uygulama/ekran/depo.mjs';
import { ekraniKur } from '../uygulama/ekran/ekran.mjs';

const DEPO = {
  var: true,
  surum: 'v1.4.2',
  yayimlanmamis: [
    { kisa: 'abc1234', tarih: '2026-12-05T10:00:00+03:00', mesaj: 'yayımlanmamış birinci' },
    { kisa: 'def5678', tarih: '2026-12-04T10:00:00+03:00', mesaj: 'yayımlanmamış ikinci' },
  ],
  sonK: [
    { kisa: '999aaaa', tarih: '2026-12-01T10:00:00+03:00', mesaj: 'son commit bir' },
    { kisa: '888bbbb', tarih: '2026-11-30T10:00:00+03:00', mesaj: 'son commit iki' },
  ],
  yerel: { dal: 'main', ileri: 2, geri: 0, degisik: [] },
  ci: [],
  hata: null,
  ts: Date.now(),
};

const duz = (h) => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

// Senaryo 1: depo verisi ekrana yazılır — dal, sürüm, yayımlanmamış ve son commit'ler
{
  const h = depoOrta(DEPO);
  assert.equal(typeof h, 'string', 'depoOrta HTML döndürür');
  const t = duz(h);
  assert.ok(t.includes('main'), 'dal görünür: ' + t);
  assert.ok(t.includes('v1.4.2'), 'sürüm görünür');
  assert.ok(t.includes('abc1234') && t.includes('yayımlanmamış birinci'), 'ilk yayımlanmamış commit görünür');
  assert.ok(t.includes('def5678') && t.includes('yayımlanmamış ikinci'), 'ikinci yayımlanmamış commit görünür');
  assert.ok(t.includes('999aaaa') && t.includes('son commit bir'), 'son commit listesi görünür');
  assert.ok(t.includes('888bbbb') && t.includes('son commit iki'), 'son commit listesinin tümü görünür');
  const kaynak = readFileSync(join(KOK, 'uygulama', 'ekran', 'depo.mjs'), 'utf8');
  assert.ok(!/from\s+['"][^'"]*panel\//.test(kaynak), 'panel/ altından içe aktarım yok');
}

// Senaryo 1: sınır — depo yok/eksik veri çökmez; commit mesajı kaçışlanır
{
  assert.equal(typeof depoOrta({ var: false }), 'string', 'depo yoksa da HTML döner');
  assert.doesNotThrow(() => depoOrta({}), 'eksik veri çökmez');
  assert.doesNotThrow(() => depoOrta(null), 'null çökmez');
  const xss = structuredClone(DEPO);
  xss.sonK[0].mesaj = '<img src=x onerror=alert(1)>';
  assert.ok(!depoOrta(xss).includes('<img'), 'commit mesajı ham HTML olarak yazılmaz');
}

function sahteEleman(ad = '') {
  const e = {
    id: ad,
    innerHTML: '',
    textContent: '',
    className: '',
    value: '',
    disabled: false,
    hidden: false,
    dataset: {},
    nitelikler: {},
    dinleyiciler: {},
    addEventListener(tur, f) { (e.dinleyiciler[tur] ||= []).push(f); },
    removeEventListener() {},
    closest() { return e; },
    matches() { return true; },
    hasAttribute(ad) { return ad in e.nitelikler; },
    getAttribute(ad) { return e.nitelikler[ad] ?? null; },
    setAttribute(ad, deger) { e.nitelikler[ad] = deger; if (ad === 'disabled') e.disabled = true; },
    removeAttribute(ad) { delete e.nitelikler[ad]; if (ad === 'disabled') e.disabled = false; },
    focus() {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    contains() { return true; },
  };
  return e;
}

function sahteBelge() {
  const elemanlar = { sol: sahteEleman('sol'), orta: sahteEleman('orta'), sag: sahteEleman('sag'), durum: sahteEleman('durum') };
  const cocuklar = [];
  // Pano yeniden çiziminde kart kabı yok sayılır; Depo alt kaplara yazsa bile metin toplanır.
  elemanlar.orta.querySelector = (sec) => {
    if (String(sec).includes('pano-kartlar')) return null;
    const yeni = sahteEleman(String(sec));
    cocuklar.push(yeni);
    return yeni;
  };
  const ortaMetin = () => [elemanlar.orta, ...cocuklar].map((e) => `${e.innerHTML} ${e.textContent}`).join(' ');
  return {
    belge: { getElementById: (id) => elemanlar[id] ?? null, addEventListener() {}, title: '' },
    elemanlar,
    ortaMetin,
  };
}

const SNAP = {
  ad: 'mdk',
  plan: { ayarlar: {}, kategoriler: [] },
  gecmis: [],
  depo: DEPO,
  claude: { var: false, modeller: [] },
};
const MALIYET = { ay: '2026-12', abonelikler: [] };

function sahteMdk() {
  const cagrilar = [];
  return {
    cagrilar,
    mdk: {
      api: async (yol) => {
        cagrilar.push(yol);
        if (yol === '/api/durum') return structuredClone(SNAP);
        if (String(yol).startsWith('/api/maliyet')) return MALIYET;
        if (yol === '/api/orca') return { hazir: true };
        return {};
      },
      olay: () => () => {},
    },
  };
}

// Senaryo 1: soldan "Depo" seçilir → ekran açılır, veri /api/durum depo alanından gelir, yer tutucu kalkar
{
  const { belge, elemanlar, ortaMetin } = sahteBelge();
  const { mdk, cagrilar } = sahteMdk();
  await ekraniKur({ belge, mdk });
  const dinle = elemanlar.sol.dinleyiciler.click ?? [];
  assert.ok(dinle.length > 0, 'menü tıklaması bağlı');
  const dugme = { dataset: { ekran: 'depo' }, closest: () => dugme };
  for (const f of dinle) f({ target: dugme, preventDefault() {}, stopPropagation() {} });

  for (let i = 0; i < 120 && !ortaMetin().includes('v1.4.2'); i++) await uyu(25);
  const t = duz(ortaMetin());
  assert.ok(t.includes('main'), 'seçilen Depo ekranında dal görünür: ' + t);
  assert.ok(t.includes('v1.4.2'), 'sürüm görünür');
  assert.ok(t.includes('yayımlanmamış birinci'), 'yayımlanmamış commit görünür');
  assert.ok(t.includes('son commit bir'), 'son commit listesi görünür');
  assert.ok(!t.includes('Bu ekran yakında'), 'Depo artık yer tutucu değil');
  assert.ok(cagrilar.includes('/api/durum'), 'veri /api/durum ile istenir');
  const etiket = (/<(?:wa-)?button\b[^>]*data-ekran=["']depo["'][^>]*>/i.exec(elemanlar.sol.innerHTML) ?? [''])[0];
  assert.match(etiket, /secili|aria-current/, 'menüde Depo seçili');
}

// Senaryo 1: /api/durum okunamazsa ekran düşmez
{
  const k = sahteEleman('kap');
  const mdk = { api: async () => { throw new Error('durum yok'); } };
  await assert.doesNotReject(() => depoBagla({ kap: k, mdk }), 'durum hatası ekranı düşürmez');
}

function sahteTestKabi() {
  const durumEl = sahteEleman('test-sonuc');
  const dugmeEl = sahteEleman('test-calistir');
  dugmeEl.dataset = { test: '1', testCalistir: '1' };
  dugmeEl.classList.contains = () => true;
  dugmeEl.hasAttribute = () => true;
  const kap = sahteEleman('kap');
  const cocuklar = [];
  const sec = (secici) => {
    const s = String(secici);
    if (/sonuc|durum|mesaj|bilgi|cikti|status/i.test(s)) return durumEl;
    if (/button|calistir|çalıştır|test|\[data|data-test/i.test(s)) return dugmeEl;
    const yeni = sahteEleman(s);
    cocuklar.push(yeni);
    return yeni;
  };
  kap.querySelector = sec;
  kap.querySelectorAll = () => [dugmeEl, durumEl];
  const olay = { target: dugmeEl, preventDefault() {}, stopPropagation() {} };
  const tikla = async (basladiMi) => {
    for (const f of kap.dinleyiciler.click ?? []) f(olay);
    await uyu(0);
    if (!basladiMi()) for (const f of dugmeEl.dinleyiciler.click ?? []) f(olay);
  };
  const tumHtml = () => `${kap.innerHTML} ${cocuklar.map((c) => c.innerHTML).join(' ')}`;
  const gorunen = () => `${tumHtml()} ${kap.textContent} ${durumEl.textContent} ${durumEl.innerHTML} ${cocuklar.map((c) => c.textContent).join(' ')}`;
  const dugmeKapali = () => {
    if (dugmeEl.disabled || durumEl.disabled) return true;
    const m = /<(?:wa-)?button\b[^>]*>[\s\S]*?Testleri çalıştır[\s\S]*?<\/(?:wa-)?button>/i.exec(tumHtml());
    return !!(m && /\bdisabled\b/.test(m[0]));
  };
  return { kap, durumEl, dugmeEl, tikla, gorunen, dugmeKapali };
}

function sunucuApi(taban) {
  const sayac = { test: 0 };
  const api = async (yol, govde) => {
    if (yol === '/api/test') sayac.test++;
    const secenek = govde === undefined
      ? {}
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(govde) };
    return (await fetch(taban + yol, secenek)).json();
  };
  return { api, sayac };
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 1 — Depo', '- Durum: gelistirme', '',
  '- [ ] 1. İş', '  - Kabul: Verilen a, olunca b, beklenen c', '  - Kapı: `node -e 0`', ''].join('\n');

function depoProjesi(hepsi) {
  const R = gecici('mdk-depo-');
  writeFileSync(join(R, 'PLAN.md'), PLAN);
  mkdirSync(join(R, 'test'), { recursive: true });
  writeFileSync(join(R, 'test', 'hepsi.mjs'), hepsi);
  return R;
}

// Senaryo 2: "Testleri çalıştır" → gerçek /api/test koşar; sonuç geçti görünür, düğme koşu boyunca kapalı
{
  const R = depoProjesi([
    "import { writeFileSync } from 'node:fs';",
    "writeFileSync('test-kostu', 'gecti');",
    'await new Promise((r) => setTimeout(r, 600));',
    "console.log('SAHTE TEST GEÇTİ');",
    '',
  ].join('\n'));
  const s = await baslat(R, 0);
  try {
    const { api, sayac } = sunucuApi(`http://127.0.0.1:${s.port}`);
    const mdk = { api: async (yol, govde) => (yol === '/api/durum' ? { depo: DEPO } : api(yol, govde)) };
    const k = sahteTestKabi();
    k.kap.innerHTML = depoOrta(DEPO);
    await depoBagla({ kap: k.kap, mdk });
    assert.ok(k.gorunen().includes('Testleri çalıştır'), 'testleri çalıştır düğmesi var');

    await k.tikla(() => sayac.test > 0);
    let kapali = false;
    for (let i = 0; i < 40; i++) {
      if (k.dugmeKapali()) { kapali = true; break; }
      await uyu(10);
    }
    assert.equal(kapali, true, 'koşu sürerken düğme kapalı');
    for (let i = 0; i < 40 && sayac.test === 0; i++) await uyu(25);
    assert.equal(sayac.test, 1, 'düğme /api/test çağırır');

    for (let i = 0; i < 200 && !/geçti/i.test(k.gorunen()); i++) await uyu(25);
    assert.match(k.gorunen(), /geçti/i, 'sonuç geçti görünür: ' + k.gorunen().slice(0, 300));
    for (let i = 0; i < 80 && k.dugmeKapali(); i++) await uyu(10);
    assert.equal(k.dugmeKapali(), false, 'koşu bitince düğme yeniden açılır');
    assert.ok(existsSync(join(R, 'test-kostu')), 'testler gerçekten koştu');
  } finally {
    await s.kapat();
  }
}

// Senaryo 2: testler başarısız → sonuç kaldı görünür; düğme koşu boyunca kapalı kalıp sonra açılır
{
  const R = depoProjesi([
    "import { writeFileSync } from 'node:fs';",
    "writeFileSync('test-kostu', 'kaldi');",
    'await new Promise((r) => setTimeout(r, 600));',
    "console.error('SAHTE TEST KALDI');",
    'process.exit(1);',
    '',
  ].join('\n'));
  const s = await baslat(R, 0);
  try {
    const { api, sayac } = sunucuApi(`http://127.0.0.1:${s.port}`);
    const mdk = { api: async (yol, govde) => (yol === '/api/durum' ? { depo: DEPO } : api(yol, govde)) };
    const k = sahteTestKabi();
    k.kap.innerHTML = depoOrta(DEPO);
    await depoBagla({ kap: k.kap, mdk });

    await k.tikla(() => sayac.test > 0);
    let kapali = false;
    for (let i = 0; i < 40; i++) {
      if (k.dugmeKapali()) { kapali = true; break; }
      await uyu(10);
    }
    assert.equal(kapali, true, 'koşu sürerken düğme kapalı');
    for (let i = 0; i < 200 && !/kaldı/i.test(k.gorunen()); i++) await uyu(25);
    assert.match(k.gorunen(), /kaldı/i, 'sonuç kaldı görünür: ' + k.gorunen().slice(0, 300));
    for (let i = 0; i < 80 && k.dugmeKapali(); i++) await uyu(10);
    assert.equal(k.dugmeKapali(), false, 'koşu bitince düğme yeniden açılır');
    assert.ok(existsSync(join(R, 'test-kostu')), 'testler gerçekten koştu');
  } finally {
    await s.kapat();
  }
}

console.log('uygulama-depo ok');
