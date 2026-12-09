// Kapı: story 349 — Epic kipi düzeni: belge ana alanda, Claude terminali sağ çekmecede.
// ekran.mjs: ekraniKur sahte belgeyle kurulur; epic-kip/cekmece-kapali sınıfları, localStorage
// ve .cekmece-tutamak sürüklemesi gerçekten çalıştırılarak doğrulanır (DOM ya da Electron gerekmez).
import assert from 'node:assert/strict';

const { ekraniKur } = await import('../uygulama/ekran/ekran.mjs');

const story = (no, o = {}) => ({ no, baslik: `İş ${no}`, bitti: false, kabul: ['Verilen a, olunca b, beklenen c'], kabulOnay: false, ...o });
const DURUM = {
  ad: 'mdk',
  plan: { ayarlar: {}, kategoriler: [
    { no: '60', ad: 'Epic 60 — Maliyet defteri', durum: 'gelistirme', adimlar: [story(239, { bitti: true, kabulOnay: true })] },
    { no: '61', ad: 'Epic 61 — Masaüstü', durum: 'gelistirme', adimlar: [story(349, { baslik: 'Epic kipi düzeni' })] },
  ] },
  gecmis: [{ no: 239, denemeler: [], commit: { sha: 'a', mesaj: 'adım 239: D', tarih: '2026-12-05T10:00:00+03:00' } }],
  depo: { var: true, surum: 'mdk/adim-348', yayimlanmamis: [] },
  claude: { var: true, modeller: [] },
};

const bekle = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const beklenmeyen = [];
process.on('unhandledRejection', (e) => beklenmeyen.push(e));

function sinifListesi() {
  const kume = new Set();
  return {
    add: (...adlar) => { for (const a of adlar) if (a) kume.add(String(a)); },
    remove: (...adlar) => { for (const a of adlar) kume.delete(String(a)); },
    toggle: (ad, zorla) => {
      const acik = zorla === undefined ? !kume.has(ad) : !!zorla;
      if (acik) kume.add(ad); else kume.delete(ad);
      return acik;
    },
    contains: (ad) => kume.has(ad),
    get value() { return [...kume].join(' '); },
    set value(v) { kume.clear(); for (const a of String(v ?? '').split(/\s+/)) if (a) kume.add(a); },
  };
}

function stil() {
  const degerler = new Map();
  return {
    setProperty: (ad, deger) => degerler.set(ad, String(deger)),
    getPropertyValue: (ad) => degerler.get(ad) ?? '',
    removeProperty: (ad) => degerler.delete(ad),
  };
}

function esles(oge, secici) {
  for (const parca of String(secici).split(',')) {
    const s = parca.trim();
    if (!s) continue;
    if (s.startsWith('#')) { if (oge.id === s.slice(1)) return true; continue; }
    if (s.startsWith('.')) { if (oge.classList.contains(s.slice(1))) return true; continue; }
    if (s.startsWith('[')) {
      const m = s.match(/^\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/);
      if (m) {
        const deger = oge.getAttribute(m[1]);
        if (m[2] === undefined) { if (deger !== null) return true; }
        else if (deger === m[2]) return true;
      }
      continue;
    }
    const mc = s.match(/^([a-z][\w-]*)(?:\.([\w-]+))?$/i);
    if (mc && oge.etiket.toLowerCase() === mc[1].toLowerCase() && (!mc[2] || oge.classList.contains(mc[2]))) return true;
  }
  return false;
}

function ayristir(html) {
  const ogeler = [];
  const etiketRe = /<([a-z][\w-]*)\b([^>]*)>/gi;
  let m;
  while ((m = etiketRe.exec(String(html)))) {
    const nitelikler = {};
    const nitelikRe = /([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let a;
    while ((a = nitelikRe.exec(m[2]))) nitelikler[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    ogeler.push({ etiket: m[1], nitelikler });
  }
  return ogeler;
}

class SahteOge {
  constructor(belge, { etiket = 'div', id = '', nitelikler = {}, siniflar = [] } = {}) {
    this.belge = belge;
    this.etiket = etiket;
    this.localName = etiket;
    this.tagName = etiket.toUpperCase();
    this.id = '';
    this.classList = sinifListesi();
    this.dataset = {};
    this.nitelikler = {};
    this.style = stil();
    this.dinleyiciler = {};
    this.cocuklar = [];
    this.alt = new Set();
    this.parentElement = null;
    this.open = false;
    this.textContent = '';
    this.value = undefined;
    this.disabled = false;
    this._html = '';
    if (id) this.setAttribute('id', id);
    for (const [k, v] of Object.entries(nitelikler)) this.setAttribute(k, v);
    for (const s of siniflar) this.classList.add(s);
  }
  set innerHTML(v) {
    this._html = String(v ?? '');
    this.alt.clear();
    for (const { etiket, nitelikler } of ayristir(this._html)) {
      const oge = new SahteOge(this.belge, { etiket, nitelikler });
      oge.parentElement = this;
      this.alt.add(oge);
    }
  }
  get innerHTML() { return this._html; }
  setAttribute(ad, deger) {
    const k = String(ad).toLowerCase();
    const v = String(deger ?? '');
    this.nitelikler[k] = v;
    if (k === 'id') this.id = v;
    else if (k === 'class') this.classList.value = v;
    else if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
  }
  getAttribute(ad) {
    const k = String(ad).toLowerCase();
    return Object.prototype.hasOwnProperty.call(this.nitelikler, k) ? this.nitelikler[k] : null;
  }
  hasAttribute(ad) { return Object.prototype.hasOwnProperty.call(this.nitelikler, String(ad).toLowerCase()); }
  removeAttribute(ad) {
    const k = String(ad).toLowerCase();
    delete this.nitelikler[k];
    if (k === 'id') this.id = '';
    else if (k === 'class') this.classList.value = '';
    else if (k.startsWith('data-')) delete this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())];
  }
  appendChild(oge) { oge.parentElement = this; this.cocuklar.push(oge); return oge; }
  addEventListener(tur, f) { (this.dinleyiciler[tur] ||= []).push(f); }
  removeEventListener(tur, f) {
    const l = this.dinleyiciler[tur];
    if (!l) return;
    const i = l.indexOf(f);
    if (i >= 0) l.splice(i, 1);
  }
  torunlar() {
    const hepsi = [];
    const gez = (o) => {
      for (const c of o.cocuklar) { hepsi.push(c); gez(c); }
      for (const c of o.alt) { hepsi.push(c); gez(c); }
    };
    gez(this);
    return hepsi;
  }
  querySelector(secici) { return this.torunlar().find((o) => esles(o, secici)) ?? null; }
  querySelectorAll(secici) { return this.torunlar().filter((o) => esles(o, secici)); }
  closest(secici) { let o = this; while (o) { if (esles(o, secici)) return o; o = o.parentElement; } return null; }
  matches(secici) { return esles(this, secici); }
  contains(oge) { let o = oge; while (o) { if (o === this) return true; o = o.parentElement; } return false; }
  getBoundingClientRect() { return { width: 440, height: 800, left: 0, right: 1000, top: 0, bottom: 800, x: 0, y: 0 }; }
  get clientWidth() { return this._clientWidth ?? 440; }
  get clientHeight() { return this._clientHeight ?? 800; }
  get offsetWidth() { return this.clientWidth; }
  get offsetHeight() { return this.clientHeight; }
  setPointerCapture() {}
  releasePointerCapture() {}
  focus() {}
  get firstElementChild() { return this.cocuklar[0] ?? [...this.alt][0] ?? null; }
}

function depoYap({ veri = {}, hata = false } = {}) {
  const harita = new Map(Object.entries(veri));
  const firlat = () => { if (hata) throw new Error('localStorage kullanılamıyor'); };
  return {
    getItem: (k) => { firlat(); return harita.has(k) ? harita.get(k) : null; },
    setItem: (k, v) => { firlat(); harita.set(k, String(v)); },
    removeItem: (k) => { firlat(); harita.delete(k); },
    clear: () => { firlat(); harita.clear(); },
    key: (i) => { firlat(); return [...harita.keys()][i] ?? null; },
    get length() { firlat(); return harita.size; },
    _harita: harita,
  };
}

function sahte({ veri = {}, hata = false } = {}) {
  const depo = depoYap({ veri, hata });
  const pencere = {
    innerWidth: 1000,
    innerHeight: 800,
    dinleyiciler: {},
    addEventListener(t, f) { (this.dinleyiciler[t] ||= []).push(f); },
    removeEventListener(t, f) {
      const l = this.dinleyiciler[t];
      if (!l) return;
      const i = l.indexOf(f);
      if (i >= 0) l.splice(i, 1);
    },
    matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: (f) => setTimeout(() => f(Date.now()), 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    localStorage: depo,
    getComputedStyle: (oge) => ({
      getPropertyValue: (k) => (k === '--cekmece' ? (oge?.style?.getPropertyValue?.(k) || '440px') : ''),
    }),
  };
  const belge = {
    dinleyiciler: {},
    title: '',
    defaultView: pencere,
    addEventListener(t, f) { (this.dinleyiciler[t] ||= []).push(f); },
    removeEventListener(t, f) {
      const l = this.dinleyiciler[t];
      if (!l) return;
      const i = l.indexOf(f);
      if (i >= 0) l.splice(i, 1);
    },
  };
  const govde = new SahteOge(belge, { etiket: 'body' });
  const izgara = new SahteOge(belge, { etiket: 'div', nitelikler: { class: 'izgara' } });
  govde._clientWidth = 1000;
  govde._clientHeight = 800;
  izgara._clientWidth = 1000;
  izgara._clientHeight = 800;
  const sol = new SahteOge(belge, { etiket: 'section', id: 'sol', nitelikler: { class: 'bolme' } });
  const orta = new SahteOge(belge, { etiket: 'section', id: 'orta', nitelikler: { class: 'bolme' } });
  const sag = new SahteOge(belge, { etiket: 'section', id: 'sag', nitelikler: { class: 'bolme' } });
  const durumEl = new SahteOge(belge, { etiket: 'div', id: 'durum' });
  izgara.appendChild(sol);
  izgara.appendChild(orta);
  izgara.appendChild(sag);
  izgara.appendChild(durumEl);
  govde.appendChild(izgara);
  belge.body = govde;
  belge.documentElement = govde;
  belge._kok = govde;
  const elemanlar = { sol, orta, sag, durum: durumEl };
  belge.getElementById = (id) => elemanlar[id] ?? (id === 'izgara' ? izgara : null);
  belge.querySelector = (sec) => govde.torunlar().find((o) => esles(o, sec)) ?? null;
  belge.querySelectorAll = (sec) => govde.torunlar().filter((o) => esles(o, sec));

  globalThis.window = pencere;
  globalThis.document = belge;
  globalThis.innerWidth = 1000;
  globalThis.localStorage = depo;
  globalThis.getComputedStyle = pencere.getComputedStyle;
  globalThis.matchMedia = pencere.matchMedia;
  globalThis.requestAnimationFrame = (f) => setTimeout(() => f(Date.now()), 0);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);

  const cagrilar = [];
  let olayCb = null;
  const mdk = {
    api: async (yol) => {
      cagrilar.push(yol);
      if (yol === '/api/durum') return structuredClone(DURUM);
      if (yol.startsWith('/api/maliyet')) return { ay: '2026-12', abonelikler: [] };
      if (yol === '/api/orca') return { hazir: true };
      if (yol.startsWith('/api/epic-is')) return { no: '61', is: '# Masaüstü işi' };
      return { tamam: true };
    },
    olay: (cb) => { olayCb = cb; return () => { olayCb = null; }; },
  };
  return { belge, elemanlar, izgara, mdk, cagrilar, depo, pencere, olay: () => olayCb };
}

// Olayı hedeften yukarı (belge ve pencere dâhil) kabarcıklandırarak dinleyicilere ulaştırır.
function tetikle(hedef, tur, ek = {}) {
  const belge = hedef.belge;
  const olay = { ...ek, type: tur, target: hedef, defaultPrevented: false };
  if (typeof olay.preventDefault !== 'function') olay.preventDefault = function () { this.defaultPrevented = true; };
  if (typeof olay.stopPropagation !== 'function') olay.stopPropagation = function () { this._dur = true; };
  const gorulen = new Set();
  const cagir = (oge) => {
    if (!oge || gorulen.has(oge)) return;
    gorulen.add(oge);
    olay.currentTarget = oge;
    const l = oge.dinleyiciler?.[tur];
    if (l) for (const f of [...l]) f.call(oge, olay);
  };
  let o = hedef;
  while (o && !olay._dur) { cagir(o); o = o.parentElement; }
  if (!olay._dur) cagir(belge);
  if (!olay._dur) cagir(belge?.defaultView);
  return olay;
}

// Senaryo 1: Epic seçilince .izgara epic-kip alır; Pano'ya dönünce sınıf kalkar.
{
  const s = sahte();
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  assert.ok(!s.izgara.classList.contains('epic-kip'), 'Pano açıkken epic-kip yok');
  await e.epicSec('61');
  assert.ok(s.izgara.classList.contains('epic-kip'), 'Verilen Epic seçilince epic-kip eklenir');
  await e.panoyaDon();
  assert.ok(!s.izgara.classList.contains('epic-kip'), "Pano'ya dönünce epic-kip kalkar");
}

// Senaryo 2: Daralt düğmesi cekmece-kapali sınıfını aç/kapatır; mdk.cekmece yazılır ve açılışta okunur.
{
  const s = sahte();
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  const dugme = s.elemanlar.orta.querySelector('[data-cekmece="daralt"]');
  assert.ok(dugme, 'çekmece başlığında data-cekmece="daralt" düğmesi var');
  tetikle(dugme, 'click');
  await bekle(0);
  assert.ok(s.izgara.classList.contains('cekmece-kapali'), 'ilk basışta .izgara cekmece-kapali alır');
  const kapaliDeger = s.depo.getItem('mdk.cekmece');
  assert.notEqual(kapaliDeger, null, 'kapalı durum mdk.cekmece anahtarına yazılır');

  const dugme2 = s.elemanlar.orta.querySelector('[data-cekmece="daralt"]') ?? dugme;
  tetikle(dugme2, 'click');
  await bekle(0);
  assert.ok(!s.izgara.classList.contains('cekmece-kapali'), 'ikinci basışta sınıf kalkar');
  const acikDeger = s.depo.getItem('mdk.cekmece');

  const kapali = sahte({ veri: { 'mdk.cekmece': kapaliDeger } });
  const ek = await ekraniKur({ belge: kapali.belge, mdk: kapali.mdk });
  await ek.epicSec('61');
  assert.ok(kapali.izgara.classList.contains('cekmece-kapali'), 'açılışta kapalı durumu localStorage\'dan okunur');

  const acik = sahte({ veri: acikDeger == null ? {} : { 'mdk.cekmece': acikDeger } });
  const ea = await ekraniKur({ belge: acik.belge, mdk: acik.mdk });
  await ea.epicSec('61');
  assert.ok(!acik.izgara.classList.contains('cekmece-kapali'), 'açılışta açık durumu localStorage\'dan okunur');
}

// Senaryo 3: localStorage hata atarsa ekran çökmez.
{
  const s = sahte({ hata: true });
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  assert.ok(s.izgara.classList.contains('epic-kip'), 'hata olsa da Epic ekranı çizilir');
  const dugme = s.elemanlar.orta.querySelector('[data-cekmece="daralt"]');
  assert.ok(dugme, 'daralt düğmesi yine ekranda');
  let hata = null;
  try {
    tetikle(dugme, 'click');
    await bekle(30);
  } catch (err) {
    hata = err;
  }
  assert.equal(hata, null, 'localStorage hatası tıklamada dışarı sızmaz');
  assert.ok(s.elemanlar.orta.innerHTML.length > 0, 'ekran çökmeden yerinde kalır');
  await bekle(30);
  assert.deepEqual(beklenmeyen, [], 'beklenmeyen söz reddi yok');
}

// Senaryo 4: Tutamak sürüklenince --cekmece 320 ile innerWidth*0.6 arasına kırpılır.
{
  const s = sahte();
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  const tutamak = s.elemanlar.orta.querySelector('.cekmece-tutamak');
  assert.ok(tutamak, '.cekmece-tutamak tutamağı ekranda');
  const surukle = async (x) => {
    tetikle(tutamak, 'pointerdown', { clientX: 700, pointerId: 7 });
    tetikle(tutamak, 'pointermove', { clientX: x, pointerId: 7 });
    tetikle(tutamak, 'pointerup', { clientX: x, pointerId: 7 });
    await bekle(0);
    const ham = s.izgara.style.getPropertyValue('--cekmece');
    return Number(String(ham).replace('px', '').trim());
  };
  const degerler = [await surukle(-100000), await surukle(100000)].filter((n) => Number.isFinite(n));
  assert.equal(degerler.length, 2, 'iki sürükleme de --cekmece yazar');
  assert.ok(degerler.every((n) => n >= 320 && n <= 600), '--cekmece 320 ile innerWidth*0.6 arasında kalır');
  assert.ok(degerler.includes(320), "alt sınır 320'ye kırpılır");
  assert.ok(degerler.includes(600), "üst sınır innerWidth*0.6'ya (600) kırpılır");
}

console.log('uygulama-cekmece ok');
