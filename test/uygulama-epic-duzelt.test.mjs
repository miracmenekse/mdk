// Kapı (adım 352): Epic ekranı düzeltmeleri — plan onay düğmesi bağlanır, çekmece tutamağı ve daraltma,
// tek tartışma özeti, belge içi Büyüt. Sahte DOM ile ekraniKur gerçekten çalıştırılır (Electron gerekmez).
import assert from 'node:assert/strict';

const { ekraniKur } = await import('../uygulama/ekran/ekran.mjs');
const { epicKararHtml } = await import('../uygulama/ekran/epic.mjs');

const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

const story = (no, o = {}) => ({ no, baslik: `İş ${no}`, bitti: false, kabul: ['Verilen a, olunca b, beklenen c'], kabulOnay: false, ...o });

const TARTISMA = {
  epic: '61',
  durum: 'bitti',
  personalar: [{ ad: 'Ürün Yöneticisi' }],
  turlar: [{ tur: 1, ad: 'Tur 1', mesajlar: [{ persona: 'Ürün Yöneticisi', model: 'm', metin: 'Kapsam net.' }] }],
  cozum: { model: 'm', metin: '## Çözüm\nSağ bölmede özet karar kutusu gösterilir.' },
};

const YAPI = {
  baglam: 'Gönderilen plan bağlamı',
  hazirCozum: '',
  senaryolar: [],
  storyler: [{ no: 900, baslik: 'Gönderilen story', kabul: [{ verilen: 'a', olunca: 'b', beklenen: 'c' }], ne: '', kapi: '' }],
  uyarilar: [],
};

const EPIK_ANALIZ = { no: '61', ad: 'Epic 61 — Düzeltmeler', durum: 'analiz', statu: 'analiz', onay: false, etki: null, figma: null, karar: null };

// --- Küçük sahte DOM: iç içe HTML ağacı, querySelector/closest ve olay kabarcığı ---

const BOSLUK = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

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

// Tek bir bileşik seçici (etiket, .sınıf, #id, [nitelik]) eşleşmesi; soy torun seçici desteklenmez.
function esles(oge, secici) {
  return String(secici).split(',').some((parca) => {
    const s = parca.trim();
    if (!s) return false;
    let i = 0;
    const etiket = /^([a-zA-Z][\w-]*)/.exec(s);
    if (etiket) {
      if (oge.etiket.toLowerCase() !== etiket[1].toLowerCase()) return false;
      i = etiket[1].length;
    }
    const kalan = s.slice(i);
    if (!kalan) return true;
    const re = /([#.])([\w-]+)|\[([\w:-]+)(?:=["']?([^"'\]]*)["']?)?\]/g;
    let m;
    let son = 0;
    let bulundu = false;
    while ((m = re.exec(kalan))) {
      if (m.index !== son) return false;
      son = re.lastIndex;
      bulundu = true;
      if (m[1] === '#') {
        if (oge.id !== m[2]) return false;
      } else if (m[1] === '.') {
        if (!oge.classList.contains(m[2])) return false;
      } else {
        const deger = oge.getAttribute(m[3]);
        if (m[4] === undefined) {
          if (deger === null) return false;
        } else if (deger !== m[4]) return false;
      }
    }
    return bulundu && son === kalan.length;
  });
}

function nitelikCoz(metin) {
  const nitelikler = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(metin))) {
    const ad = m[1].toLowerCase();
    if (!ad) continue;
    nitelikler[ad] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return nitelikler;
}

class SahteOge {
  constructor(belge, { etiket = 'div', nitelikler = {} } = {}) {
    this.belge = belge;
    this.etiket = String(etiket).toLowerCase();
    this.localName = this.etiket;
    this.tagName = this.etiket.toUpperCase();
    this.id = '';
    this.classList = sinifListesi();
    this.dataset = {};
    this.nitelikler = {};
    this.style = stil();
    this.dinleyiciler = {};
    this.cocuklar = [];
    this.metinParcalari = [];
    this.parentElement = null;
    this.open = false;
    this.value = undefined;
    this.disabled = false;
    this._html = '';
    for (const [k, v] of Object.entries(nitelikler)) this.setAttribute(k, v);
  }
  set innerHTML(v) {
    this._html = String(v ?? '');
    const { kok, metin } = agacKur(this._html, this.belge);
    this.metinParcalari = metin ? [metin] : [];
    this.cocuklar = [];
    for (const oge of kok) {
      oge.parentElement = this;
      this.cocuklar.push(oge);
    }
  }
  get innerHTML() { return this._html; }
  get textContent() {
    return this.metinParcalari.join('') + this.cocuklar.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this._html = String(v ?? '');
    this.metinParcalari = [this._html];
    this.cocuklar = [];
  }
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
  get clientWidth() { return 440; }
  get clientHeight() { return 800; }
  get offsetWidth() { return this.clientWidth; }
  get offsetHeight() { return this.clientHeight; }
  setPointerCapture() {}
  releasePointerCapture() {}
  focus() {}
}

// HTML metnini iç içe SahteOge ağacına çevirir (üretilen ekran HTML'i için yeterli).
function agacKur(html, belge) {
  const kok = [];
  const yigin = [];
  let kokMetni = '';
  const ust = () => yigin[yigin.length - 1] ?? null;
  const ekle = (oge) => {
    const p = ust();
    if (p) { oge.parentElement = p; p.cocuklar.push(oge); }
    else kok.push(oge);
  };
  const metinEkle = (t) => {
    if (!t) return;
    const p = ust();
    if (p) p.metinParcalari.push(t);
    else kokMetni += t;
  };
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let son = 0;
  let m;
  while ((m = re.exec(String(html)))) {
    metinEkle(String(html).slice(son, m.index));
    son = re.lastIndex;
    if (m[0].startsWith('<!--')) continue;
    const etiket = m[2].toLowerCase();
    if (m[1] === '/') {
      for (let i = yigin.length - 1; i >= 0; i--) {
        if (yigin[i].etiket === etiket) { yigin.length = i; break; }
      }
      continue;
    }
    const nitelikMetni = m[3] || '';
    const oge = new SahteOge(belge, { etiket, nitelikler: nitelikCoz(nitelikMetni) });
    ekle(oge);
    if (!BOSLUK.has(etiket) && !/\/\s*$/.test(nitelikMetni)) yigin.push(oge);
  }
  metinEkle(String(html).slice(son));
  return { kok, metin: kokMetni };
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

function sahte({ kategori, epicYaniti } = {}) {
  const durum = {
    ad: 'mdk',
    plan: { ayarlar: {}, kategoriler: [kategori ?? { no: '61', ad: 'Epic 61 — Düzeltmeler', durum: 'analiz', adimlar: [story(352)] }] },
    gecmis: [],
    epikler: [],
    depo: { var: false },
    claude: { var: false },
  };
  const depo = (() => {
    const harita = new Map();
    return {
      getItem: (k) => (harita.has(k) ? harita.get(k) : null),
      setItem: (k, v) => harita.set(k, String(v)),
      removeItem: (k) => harita.delete(k),
      clear: () => harita.clear(),
    };
  })();
  const pencere = {
    innerWidth: 1000,
    innerHeight: 800,
    dinleyiciler: {},
    addEventListener(t, f) { (this.dinleyiciler[t] ||= []).push(f); },
    removeEventListener() {},
    matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
    localStorage: depo,
  };
  const belge = {
    dinleyiciler: {},
    title: '',
    defaultView: pencere,
    addEventListener(t, f) { (this.dinleyiciler[t] ||= []).push(f); },
    removeEventListener() {},
  };
  const govde = new SahteOge(belge, { etiket: 'body' });
  const izgara = new SahteOge(belge, { etiket: 'div', nitelikler: { class: 'izgara' } });
  const sol = new SahteOge(belge, { etiket: 'section', nitelikler: { id: 'sol', class: 'bolme' } });
  const orta = new SahteOge(belge, { etiket: 'section', nitelikler: { id: 'orta', class: 'bolme' } });
  const sag = new SahteOge(belge, { etiket: 'section', nitelikler: { id: 'sag', class: 'bolme' } });
  const durumEl = new SahteOge(belge, { etiket: 'div', nitelikler: { id: 'durum' } });
  for (const e of [sol, orta, sag, durumEl]) izgara.appendChild(e);
  govde.appendChild(izgara);
  belge.body = govde;
  belge.documentElement = govde;
  const elemanlar = { sol, orta, sag, durum: durumEl };
  belge.getElementById = (id) => elemanlar[id] ?? (id === 'izgara' ? izgara : null);
  belge.querySelector = (sec) => govde.torunlar().find((o) => esles(o, sec)) ?? null;
  belge.querySelectorAll = (sec) => govde.torunlar().filter((o) => esles(o, sec));

  globalThis.window = pencere;
  globalThis.document = belge;
  globalThis.innerWidth = 1000;
  globalThis.localStorage = depo;

  const yanit = { epic: epicYaniti };
  const mdk = {
    api: async (yol) => {
      if (yol === '/api/durum') return structuredClone(durum);
      if (yol.startsWith('/api/maliyet')) return { ay: '2026-12', abonelikler: [] };
      if (yol === '/api/orca') return { hazir: false };
      if (yol.startsWith('/api/epic-is')) return { no: '61', is: '# Epic iş dosyası', oturum: false };
      if (yol.startsWith('/api/epic?')) return structuredClone(yanit.epic);
      return { tamam: true };
    },
    olay: () => () => {},
  };
  return { belge, elemanlar, izgara, mdk, yanit };
}

// Senaryo 1: /api/epic yanıtında gonderilen.yapi varsa Epic açılınca #sag'de data-plan-onay düğmesi çizilir.
{
  const s = sahte({
    epicYaniti: { no: '61', tartisma: TARTISMA, plan: null, is: '# iş', taslak: null, onayli: null, gonderilen: { yapi: YAPI }, deterministik: null },
  });
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  assert.ok(s.elemanlar.sag.querySelector('[data-plan-onay]'), 'Senaryo 1: #sag içinde data-plan-onay düğmesi var');
  assert.match(s.elemanlar.sag.innerHTML, /Gönderilen plan/, 'Senaryo 1: gönderilen plan bölümü çizilir');
  assert.match(s.elemanlar.sag.innerHTML, /Gönderilen story/, 'Senaryo 1: gönderilen planın story kartı görünür');
}

// Senaryo 2: Epic kipinde daralt düğmesi metni ve aria-expanded durumunu Aç/false ↔ Daralt/true arasında değiştirir.
{
  const s = sahte();
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  const dugme = s.elemanlar.orta.querySelector('[data-cekmece="daralt"]');
  assert.ok(dugme, 'Senaryo 2: daralt düğmesi ekranda');

  tetikle(dugme, 'click');
  await bekle(0);
  assert.equal(dugme.textContent.trim(), 'Aç', 'Senaryo 2: ilk tıklamada düğme metni "Aç"');
  assert.equal(dugme.getAttribute('aria-expanded'), 'false', 'Senaryo 2: ilk tıklamada aria-expanded="false"');
  assert.ok(s.izgara.classList.contains('cekmece-kapali'), 'Senaryo 2: ilk tıklamada çekmece kapalı');

  tetikle(dugme, 'click');
  await bekle(0);
  assert.equal(dugme.textContent.trim(), 'Daralt', 'Senaryo 2: ikinci tıklamada düğme metni "Daralt"');
  assert.equal(dugme.getAttribute('aria-expanded'), 'true', 'Senaryo 2: ikinci tıklamada aria-expanded="true"');
  assert.ok(!s.izgara.classList.contains('cekmece-kapali'), 'Senaryo 2: ikinci tıklamada çekmece açık');
}

// Senaryo 3: tartışmalı Epic'te "Tartışma özeti" #sag'de tam bir kez geçer; epicKararHtml varsayılanı
// özeti çizer, {ozet:false} ile çizmez (uygulama-epic-karar uyumluluğu).
{
  const s = sahte({
    epicYaniti: { no: '61', tartisma: TARTISMA, plan: null, is: '# iş', taslak: null, onayli: null, gonderilen: null, deterministik: null },
  });
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  const adet = s.elemanlar.sag.innerHTML.split('Tartışma özeti').length - 1;
  assert.equal(adet, 1, 'Senaryo 3: #sag içinde "Tartışma özeti" tam bir kez geçer');

  const varsayilan = epicKararHtml(EPIK_ANALIZ, TARTISMA);
  assert.ok(varsayilan.includes('Tartışma özeti'), 'Senaryo 3: epicKararHtml varsayılan çağrısı özeti çizer');

  const ozetsiz = epicKararHtml(EPIK_ANALIZ, TARTISMA, { ozet: false });
  assert.ok(!ozetsiz.includes('Tartışma özeti'), 'Senaryo 3: epicKararHtml {ozet:false} özeti çizmez');
}

// Senaryo 4: section[data-bolum="etki"] içindeki data-etki düğmesi .belge-kroki'ye "buyuk" sınıfını
// açıp kapatır ve #orta'yı değiştirmez; karar kutusundaki data-etki düğmesi eski gibi #orta'da açar.
{
  const s = sahte({
    kategori: { no: '61', ad: 'Epic 61 — Düzeltmeler', durum: 'analiz', etki: 'etki/x.html', adimlar: [story(352)] },
    epicYaniti: { no: '61', tartisma: TARTISMA, plan: null, is: '# iş', taslak: null, onayli: null, gonderilen: null, deterministik: null },
  });
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  const etkiBolum = s.elemanlar.sag.querySelector('section[data-bolum="etki"]');
  assert.ok(etkiBolum, 'Senaryo 4: section[data-bolum="etki"] çizilir');
  const kroki = etkiBolum.querySelector('.belge-kroki');
  assert.ok(kroki, 'Senaryo 4: etki bölümünde .belge-kroki var');
  const belgeDugme = etkiBolum.querySelector('[data-etki]');
  assert.ok(belgeDugme, 'Senaryo 4: etki bölümünde data-etki düğmesi var');

  const once = s.elemanlar.orta.innerHTML;
  tetikle(belgeDugme, 'click');
  await bekle(0);
  assert.ok(kroki.classList.contains('buyuk'), 'Senaryo 4: belge içi data-etki .belge-kroki\'ye buyuk sınıfını ekler');
  assert.equal(s.elemanlar.orta.innerHTML, once, 'Senaryo 4: belge içi data-etki #orta içeriğini değiştirmez');

  tetikle(belgeDugme, 'click');
  await bekle(0);
  assert.ok(!kroki.classList.contains('buyuk'), 'Senaryo 4: ikinci tıklama buyuk sınıfını kaldırır');
  assert.equal(s.elemanlar.orta.innerHTML, once, 'Senaryo 4: ikinci tıklama da #orta içeriğini değiştirmez');

  const kararKutusu = s.elemanlar.sag.querySelector('section[data-bolum="karar"]');
  assert.ok(kararKutusu, 'Senaryo 4: karar bölümü çizilir');
  const kararDugme = kararKutusu.querySelector('[data-etki]');
  assert.ok(kararDugme, 'Senaryo 4: karar kutusunda data-etki düğmesi var');
  tetikle(kararDugme, 'click');
  await bekle(0);
  assert.notEqual(s.elemanlar.orta.innerHTML, once, 'Senaryo 4: karar kutusundaki data-etki eski gibi #orta\'da açar');
}

console.log('uygulama-epic-duzelt ok');
