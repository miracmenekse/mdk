// Kapı: adım 266 — Araştırma ekranı (geçici proje klasöründe; tarama sahte gh ile, ağa çıkmaz).
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, gecici, uyu } from './yardim.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { apiCagir } from '../uygulama/kopru.mjs';
import { ekraniKur } from '../uygulama/ekran/ekran.mjs';
import { arastirmaOrta, arastirmaBagla } from '../uygulama/ekran/arastirma.mjs';

const BOS_ETIKETLER = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

const cozHtml = (s) => String(s ?? '')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');

const duz = (h) => cozHtml(String(h ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const kucukTr = (s) => String(s ?? '').toLocaleLowerCase('tr');

// Köşeli parantez ve tırnak dışındaki ayraçlara göre böler (seçici ayrıştırma için).
function disaridaBol(metin, ayracRe) {
  const parcalar = [];
  let bas = 0;
  let koseli = 0;
  let tirnak = '';
  for (let i = 0; i < metin.length; i++) {
    const k = metin[i];
    if (tirnak) {
      if (k === tirnak) tirnak = '';
      continue;
    }
    if (k === '"' || k === "'") { tirnak = k; continue; }
    if (k === '[') { koseli++; continue; }
    if (k === ']' && koseli > 0) { koseli--; continue; }
    if (koseli === 0 && ayracRe.test(k)) {
      const p = metin.slice(bas, i).trim();
      if (p) parcalar.push(p);
      while (i + 1 < metin.length && ayracRe.test(metin[i + 1])) i++;
      bas = i + 1;
    }
  }
  const son = metin.slice(bas).trim();
  if (son) parcalar.push(son);
  return parcalar;
}

function atomEslesir(el, atom) {
  if (!el || !el.tagName) return false;
  let kalan = atom.trim();
  if (!kalan || kalan === '*') return true;
  for (const m of kalan.matchAll(/\[([^\]]+)\]/g)) {
    const ic = m[1].trim();
    const esit = ic.indexOf('=');
    if (esit === -1) {
      if (!(ic.toLowerCase() in el.nitelikler)) return false;
    } else {
      const ad = ic.slice(0, esit).trim().toLowerCase();
      const ham = ic.slice(esit + 1).trim().replace(/^["']|["']$/g, '');
      if (el.nitelikler[ad] !== ham) return false;
    }
  }
  kalan = kalan.replace(/\[[^\]]+\]/g, '');
  for (const m of kalan.matchAll(/#([a-zA-Z0-9_-]+)/g)) {
    if (el.nitelikler.id !== m[1]) return false;
  }
  kalan = kalan.replace(/#[a-zA-Z0-9_-]+/g, '');
  for (const m of kalan.matchAll(/\.([a-zA-Z0-9_-]+)/g)) {
    const siniflar = String(el.nitelikler.class ?? '').split(/\s+/).filter(Boolean);
    if (!siniflar.includes(m[1])) return false;
  }
  kalan = kalan.replace(/\.[a-zA-Z0-9_-]+/g, '').trim();
  if (kalan && kalan !== '*' && el.tagName !== kalan.toUpperCase()) return false;
  return true;
}

function seciciEslesir(el, secici) {
  for (const dal of disaridaBol(String(secici ?? ''), /,/)) {
    const adimlar = disaridaBol(dal.replace(/\s*>\s*/g, ' > '), /\s+/);
    let simdiki = el;
    let uydu = true;
    for (let i = adimlar.length - 1; i >= 0; i--) {
      const parca = adimlar[i];
      if (parca === '>') {
        const ustAtom = adimlar[--i];
        simdiki = simdiki?.parentElement ?? null;
        if (!simdiki || !atomEslesir(simdiki, ustAtom)) { uydu = false; break; }
      } else if (i === adimlar.length - 1) {
        if (!atomEslesir(simdiki, parca)) { uydu = false; break; }
      } else {
        let ata = simdiki?.parentElement ?? null;
        while (ata && !atomEslesir(ata, parca)) ata = ata.parentElement;
        if (!ata) { uydu = false; break; }
        simdiki = ata;
      }
    }
    if (uydu) return true;
  }
  return false;
}

function nitelikleriAyristir(dizge) {
  const n = {};
  const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const m of String(dizge ?? '').matchAll(re)) {
    const deger = m[2] ?? m[3] ?? m[4];
    n[m[1].toLowerCase()] = deger === undefined ? '' : cozHtml(deger);
  }
  return n;
}

function metinDugumu(metin, ust = null) {
  return { tur: 'metin', deger: cozHtml(metin), parentElement: ust };
}

function sahteEleman(etiket = 'div', nitelikler = {}, ust = null) {
  const el = {
    tur: 'eleman',
    tagName: String(etiket).toUpperCase(),
    nitelikler: { ...nitelikler },
    cocuklar: [],
    dinleyiciler: {},
    parentElement: ust,
    value: nitelikler.value ?? '',
    focus() {},
    addEventListener(tur, f) { (el.dinleyiciler[tur] ||= []).push(f); },
    removeEventListener(tur, f) {
      el.dinleyiciler[tur] = (el.dinleyiciler[tur] ?? []).filter((x) => x !== f);
    },
    hasAttribute(ad) { return String(ad).toLowerCase() in el.nitelikler; },
    getAttribute(ad) {
      const k = String(ad).toLowerCase();
      return k in el.nitelikler ? el.nitelikler[k] : null;
    },
    setAttribute(ad, deger = '') { el.nitelikler[String(ad).toLowerCase()] = String(deger); },
    removeAttribute(ad) { delete el.nitelikler[String(ad).toLowerCase()]; },
    matches(secici) { return seciciEslesir(el, secici); },
    closest(secici) {
      let p = el;
      while (p && p.tur === 'eleman') {
        if (seciciEslesir(p, secici)) return p;
        p = p.parentElement;
      }
      return null;
    },
    querySelectorAll(secici) {
      const sonuc = [];
      const gez = (d) => {
        for (const c of d.cocuklar) {
          if (c.tur !== 'eleman') continue;
          if (seciciEslesir(c, secici)) sonuc.push(c);
          gez(c);
        }
      };
      gez(el);
      return sonuc;
    },
    querySelector(secici) { return el.querySelectorAll(secici)[0] ?? null; },
    contains(hedef) {
      let p = hedef;
      while (p) { if (p === el) return true; p = p.parentElement; }
      return false;
    },
    append(...eklenenler) {
      for (const x of eklenenler) {
        const d = typeof x === 'string' ? metinDugumu(x, el) : x;
        d.parentElement = el;
        el.cocuklar.push(d);
      }
    },
    appendChild(d) { el.append(d); return d; },
    remove() {
      if (!el.parentElement) return;
      el.parentElement.cocuklar = el.parentElement.cocuklar.filter((c) => c !== el);
      el.parentElement = null;
    },
    dispatchEvent(olay) {
      let durdu = false;
      const sar = {
        ...olay,
        target: olay.target ?? el,
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; olay.preventDefault?.(); },
        stopPropagation() { durdu = true; olay.stopPropagation?.(); },
      };
      let p = el;
      while (p && p.tur === 'eleman' && !durdu) {
        sar.currentTarget = p;
        for (const f of [...(p.dinleyiciler[sar.type] ?? [])]) f(sar);
        if (olay.bubbles === false) break;
        p = p.parentElement;
      }
      return !sar.defaultPrevented;
    },
    click() {
      if (el.disabled) return;
      el.dispatchEvent({ type: 'click', target: el, bubbles: true });
    },
  };

  const veriAnahtari = (prop) => 'data-' + String(prop).replace(/[A-Z]/g, (h) => '-' + h.toLowerCase());
  el.dataset = new Proxy({}, {
    get(_, prop) {
      if (typeof prop !== 'string') return undefined;
      return el.nitelikler[veriAnahtari(prop)];
    },
    set(_, prop, deger) {
      el.nitelikler[veriAnahtari(prop)] = String(deger);
      return true;
    },
    has(_, prop) {
      return typeof prop === 'string' && veriAnahtari(prop) in el.nitelikler;
    },
    deleteProperty(_, prop) {
      delete el.nitelikler[veriAnahtari(prop)];
      return true;
    },
  });

  el.classList = {
    contains(c) { return String(el.nitelikler.class ?? '').split(/\s+/).filter(Boolean).includes(c); },
    add(...ekle) {
      const kume = new Set(String(el.nitelikler.class ?? '').split(/\s+/).filter(Boolean));
      for (const c of ekle) if (c) kume.add(c);
      el.nitelikler.class = [...kume].join(' ');
    },
    remove(...sil) {
      const kal = String(el.nitelikler.class ?? '').split(/\s+/).filter((c) => c && !sil.includes(c));
      if (kal.length) el.nitelikler.class = kal.join(' ');
      else delete el.nitelikler.class;
    },
    toggle(c, zorla) {
      const varMi = el.classList.contains(c);
      const ekle = zorla === undefined ? !varMi : Boolean(zorla);
      if (ekle) el.classList.add(c); else el.classList.remove(c);
      return ekle;
    },
  };

  Object.defineProperties(el, {
    id: {
      get: () => el.nitelikler.id ?? '',
      set: (v) => { el.nitelikler.id = String(v); },
    },
    className: {
      get: () => el.nitelikler.class ?? '',
      set: (v) => { el.nitelikler.class = String(v); },
    },
    disabled: {
      get: () => 'disabled' in el.nitelikler,
      set: (v) => { if (v) el.nitelikler.disabled = ''; else delete el.nitelikler.disabled; },
    },
    hidden: {
      get: () => 'hidden' in el.nitelikler,
      set: (v) => { if (v) el.nitelikler.hidden = ''; else delete el.nitelikler.hidden; },
    },
    open: {
      get: () => 'open' in el.nitelikler,
      set: (v) => { if (v) el.nitelikler.open = ''; else delete el.nitelikler.open; },
    },
    children: {
      get: () => el.cocuklar.filter((c) => c.tur === 'eleman'),
    },
    nextElementSibling: {
      get: () => {
        if (!el.parentElement) return null;
        const kardesler = el.parentElement.children;
        const i = kardesler.indexOf(el);
        return i >= 0 ? (kardesler[i + 1] ?? null) : null;
      },
    },
    textContent: {
      get: () => el.cocuklar.map((c) => (c.tur === 'metin' ? c.deger : c.textContent)).join(''),
      set: (v) => { el.cocuklar = v === '' || v == null ? [] : [metinDugumu(String(v), el)]; },
    },
    innerText: {
      get: () => el.textContent,
      set: (v) => { el.textContent = v; },
    },
    innerHTML: {
      get: () => serilestirIc(el),
      set: (h) => { el.cocuklar = htmlAyristir(String(h ?? ''), el); },
    },
  });

  return el;
}

const kacNitelik = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const kacMetin = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function serilestirIc(ebeveyn) {
  return ebeveyn.cocuklar.map((c) => {
    if (c.tur === 'metin') return kacMetin(c.deger);
    const etiket = c.tagName.toLowerCase();
    const nit = Object.entries(c.nitelikler)
      .map(([k, v]) => (v === '' ? ` ${k}` : ` ${k}="${kacNitelik(v)}"`))
      .join('');
    if (BOS_ETIKETLER.has(etiket)) return `<${etiket}${nit}>`;
    return `<${etiket}${nit}>${serilestirIc(c)}</${etiket}>`;
  }).join('');
}

function htmlAyristir(html, kokUst) {
  const kok = { cocuklar: [], tur: 'eleman', parentElement: null };
  const yigin = [kok];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z0-9-]+)([^>]*?)(\/?)>/g;
  let son = 0;
  for (const m of html.matchAll(re)) {
    const ust = yigin[yigin.length - 1];
    if (m.index > son) {
      ust.cocuklar.push(metinDugumu(html.slice(son, m.index), ust === kok ? kokUst : ust));
    }
    son = m.index + m[0].length;
    if (m[0].startsWith('<!--')) continue;
    const kapanis = m[1] === '/';
    const ad = m[2].toLowerCase();
    const kendiKapanir = m[4] === '/' || BOS_ETIKETLER.has(ad);
    if (kapanis) {
      for (let i = yigin.length - 1; i > 0; i--) {
        if (yigin[i].tagName.toLowerCase() === ad) {
          yigin.length = i;
          break;
        }
      }
    } else {
      const yeni = sahteEleman(ad, nitelikleriAyristir(m[3]), ust === kok ? kokUst : ust);
      ust.cocuklar.push(yeni);
      if (!kendiKapanir) yigin.push(yeni);
    }
  }
  if (son < html.length) {
    const ust = yigin[yigin.length - 1];
    ust.cocuklar.push(metinDugumu(html.slice(son), ust === kok ? kokUst : ust));
  }
  return kok.cocuklar;
}

function sahteBelge() {
  const govde = sahteEleman('body');
  const elemanlar = {
    sol: sahteEleman('aside', { id: 'sol' }, govde),
    orta: sahteEleman('main', { id: 'orta' }, govde),
    sag: sahteEleman('aside', { id: 'sag' }, govde),
    durum: sahteEleman('footer', { id: 'durum' }, govde),
  };
  govde.append(elemanlar.sol, elemanlar.orta, elemanlar.sag, elemanlar.durum);
  const belge = {
    body: govde,
    title: '',
    getElementById: (id) => govde.querySelector(`#${id}`) ?? elemanlar[id] ?? null,
    querySelector: (s) => govde.querySelector(s),
    querySelectorAll: (s) => govde.querySelectorAll(s),
    createElement: (etiket) => sahteEleman(etiket),
    addEventListener() {},
  };
  return { belge, elemanlar };
}

function taraDugmesiBul(kap) {
  return kap.querySelectorAll('button, wa-button').find((b) => {
    const m = kucukTr(b.textContent).trim();
    return 'tara' in b.dataset || 'radarTara' in b.dataset ||
      b.id === 'radar-tara' || b.id === 'tara' ||
      /\btara\b|taranıyor/.test(m);
  }) ?? null;
}

function isaretDugmesiBul(kap, repo, isaret = 'incele') {
  const dugmeler = kap.querySelectorAll('button, wa-button').filter((b) => {
    const d = b.dataset.isaret;
    if (d) return d === isaret;
    return kucukTr(b.textContent).trim() === isaret;
  });
  const dogrudan = dugmeler.find((b) => (b.dataset.repo || b.closest('[data-repo]')?.dataset.repo) === repo);
  if (dogrudan) return dogrudan;
  return dugmeler.find((b) => {
    let p = b.parentElement;
    while (p && p !== kap) {
      if (p.textContent.includes(repo)) return true;
      p = p.parentElement;
    }
    return false;
  }) ?? null;
}

function dugmesizMetin(kap) {
  return duz(kap.innerHTML.replace(/<(?:wa-)?button\b[\s\S]*?<\/(?:wa-)?button>/gi, ' '));
}

function dugmeSeciliMi(b) {
  if (!b) return false;
  if (b.disabled || 'secili' in b.dataset || /[✓✔●]/.test(b.textContent)) return true;
  if (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-current') === 'true') return true;
  return ['secili', 'aktif', 'selected'].some((c) => b.classList.contains(c));
}

function isaretGorunurMu(kap, repo, isaret = 'incele') {
  if (!kucukTr(kap.textContent).includes(kucukTr(repo))) return false;
  if (kucukTr(dugmesizMetin(kap)).includes(isaret)) return true;
  return dugmeSeciliMi(isaretDugmesiBul(kap, repo, isaret));
}

const AYLAR_TR = ['', 'oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];

function tarihGorunurMu(metin, yilAyGun) {
  const [y, a, g] = yilAyGun.split('-');
  const ayKisa = AYLAR_TR[Number(a)] ?? '';
  const k = kucukTr(metin);
  return metin.includes(yilAyGun) ||
    metin.includes(`${y}/${a}/${g}`) ||
    metin.includes(`${g}.${a}.${y}`) ||
    metin.includes(`${Number(g)}.${Number(a)}.${y}`) ||
    (ayKisa !== '' && k.includes(`${Number(g)} ${ayKisa}`));
}

const PLAN_METNI = [
  'Kurallar (tüm adımlar için):',
  '- x',
  '',
  '## Epic 1 — Araştırma',
  '- Durum: gelistirme',
  '',
  '- [ ] 1. Deneme adımı',
  '  - Kabul: Verilen a, olunca b, beklenen c',
  '  - Kapı: `node -e 0`',
  '',
].join('\n');

const TAZE_TS = new Date(Date.now() - 2 * 86400_000).toISOString();

const ORNEK_SONUC = {
  ts: TAZE_TS,
  ilk: false,
  adaylar: [
    { repo: 'ornek/bir', grup: 'ajan', yildiz: 120, lisans: 'MIT', son: '2026-11-28', aciklama: 'Birinci rakip pano', kaynak: 'api' },
    { repo: 'ornek/iki', grup: 'ajan', yildiz: 340, lisans: 'Apache-2.0', son: '2026-11-15', aciklama: 'İkinci rakip araç', kaynak: 'api' },
  ],
  degisenler: [
    { repo: 'ornek/bir', tur: 'yeni', not: 'Yeni rakip eklendi' },
    { repo: 'ornek/iki', tur: 'sicradi', fark: '+80 yıldız (%30)', not: 'Hızlı büyüyor' },
  ],
  sonHata: null,
};

const ORNEK_ESKI = {
  tarih: '2026-10-18',
  not: 'Eski araştırma karşılaştırma özeti',
  oneri: 'Önce maliyet görünümü birleşimi',
  adaylar: [
    {
      repo: 'arsiv/eski-arac',
      kategori: 'opencode-kullanim',
      yildiz: 42,
      lisans: 'MIT',
      son: '2026-10-16',
      dil: 'JavaScript',
      ne: 'Yerel token sayacı örneği',
      rol: 'ornek',
      alinacak: 'Dürüst sayı ilkesi',
      risk: 'Küçük depo',
      kanit: 'README okundu',
    },
  ],
  birlesimler: [
    {
      ad: 'Örnek birleşim kartı',
      parcalar: ['arsiv/eski-arac'],
      ne: 'Token özeti',
      neden: 'Görünürlük',
      panelde: 'Modeller',
      efor: 'S',
      deger: 4,
      risk: 'Düşük',
    },
  ],
};

function birlesikVeri(sonuc = ORNEK_SONUC, isaretler = {}, eski = ORNEK_ESKI, taraniyor = false) {
  const radar = { sonuc, isaretler, taraniyor };
  return { ...radar, radar, arastirma: eski, eski };
}

function arastirmaProjesi({ sonuc = ORNEK_SONUC, eski = ORNEK_ESKI, radarAyar = null } = {}) {
  const R = gecici('mdk-arastirma-');
  writeFileSync(join(R, 'PLAN.md'), PLAN_METNI);
  mkdirSync(join(R, 'strateji'), { recursive: true });
  if (sonuc !== undefined) {
    writeFileSync(join(R, 'strateji', 'radar-sonuc.json'), JSON.stringify(sonuc, null, 2) + '\n');
  }
  if (radarAyar) {
    writeFileSync(join(R, 'strateji', 'radar.json'), JSON.stringify(radarAyar, null, 2) + '\n');
  }
  if (eski) {
    mkdirSync(join(R, 'arastirma'), { recursive: true });
    writeFileSync(join(R, 'arastirma', 'arastirma.json'), JSON.stringify(eski, null, 2) + '\n');
  }
  return R;
}

function sunucuMdk(taban) {
  const cagrilar = [];
  const mdk = {
    api: async (yol, govde) => {
      cagrilar.push([yol, govde]);
      return apiCagir(taban, yol, govde);
    },
    olay: () => () => {},
  };
  return { mdk, cagrilar };
}

// Senaryo 1: arastirmaOrta radar bulgularını tarihleriyle ve eski notu katlanır bölmede çizer; panel/ içe aktarılmaz
{
  const h = arastirmaOrta(birlesikVeri(), ORNEK_ESKI);
  assert.equal(typeof h, 'string', 'arastirmaOrta HTML döndürür');
  const t = duz(h);
  assert.ok(t.includes('ornek/bir'), 'ilk radar bulgusu görünür: ' + t);
  assert.ok(t.includes('ornek/iki'), 'ikinci radar bulgusu görünür: ' + t);
  assert.ok(tarihGorunurMu(t, '2026-11-28'), 'ilk bulgunun tarihi görünür: ' + t);
  assert.ok(tarihGorunurMu(t, '2026-11-15'), 'ikinci bulgunun tarihi görünür: ' + t);

  const kap = sahteEleman('div');
  kap.innerHTML = h;
  const katlanirlar = kap.querySelectorAll('details, wa-details');
  assert.ok(katlanirlar.length > 0, 'katlanır bölme (<details>) bulunur');
  const eskiGorunur = katlanirlar.some((d) =>
    d.textContent.includes('Eski araştırma karşılaştırma özeti') ||
    d.textContent.includes('arsiv/eski-arac') ||
    d.textContent.includes('Örnek birleşim kartı'));
  assert.equal(eskiGorunur, true, 'eski araştırma notu katlanır bölmede gösterilir');

  const kaynak = readFileSync(join(KOK, 'uygulama', 'ekran', 'arastirma.mjs'), 'utf8');
  assert.ok(!/from\s+['"][^'"]*panel\//.test(kaynak) && !/import\(\s*['"][^'"]*panel\//.test(kaynak), 'panel/ altından içe aktarım yok');
}

// Senaryo 1: sınır ve hata — boş/null veri çökmez, HTML kaçışı yapılır, API hatası ekranı düşürmez
{
  assert.equal(typeof arastirmaOrta(birlesikVeri(null, {}, { adaylar: [], birlesimler: [] })), 'string', 'tarama yokken de HTML döner');
  assert.doesNotThrow(() => arastirmaOrta({}), 'boş nesne çökmez');
  assert.doesNotThrow(() => arastirmaOrta(null), 'null çökmez');

  const xssSonuc = structuredClone(ORNEK_SONUC);
  xssSonuc.adaylar[0].aciklama = '<img src=x onerror=alert(1)>';
  xssSonuc.degisenler[0].not = '<script>alert(1)</script>';
  const xssEski = structuredClone(ORNEK_ESKI);
  xssEski.not = '<script>alert(2)</script>';
  const xssHtml = arastirmaOrta(birlesikVeri(xssSonuc, {}, xssEski), xssEski);
  assert.ok(!xssHtml.includes('<img') && !xssHtml.includes('<script>'), 'bulgu ve eski not metinleri ham HTML olarak yazılmaz');

  const hataKap = sahteEleman('div');
  const hataMdk = { api: async () => { throw new Error('sunucu kapalı'); } };
  await assert.doesNotReject(() => arastirmaBagla({ kap: hataKap, mdk: hataMdk }), 'API hatası ekranı düşürmez');
}

// Senaryo 1: soldan "Araştırma" seçilince ekran açılır, /api/radar ve /api/arastirma yüklenir, bulgular tarihleriyle görünür
{
  const R = arastirmaProjesi();
  const s = await baslat(R, 0);
  try {
    const { belge, elemanlar } = sahteBelge();
    const { mdk, cagrilar } = sunucuMdk(`http://127.0.0.1:${s.port}`);
    await ekraniKur({ belge, mdk });

    const menuDugme = elemanlar.sol.querySelector('[data-ekran="arastirma"]');
    assert.ok(menuDugme, 'sol menüde Araştırma düğmesi var');
    menuDugme.click();

    for (let i = 0; i < 120 && !elemanlar.orta.textContent.includes('ornek/bir'); i++) await uyu(25);
    const t = duz(elemanlar.orta.innerHTML);
    assert.ok(t.includes('ornek/bir') && t.includes('ornek/iki'), 'Araştırma ekranında radar bulguları görünür: ' + t);
    assert.ok(tarihGorunurMu(t, '2026-11-28'), 'ilk bulgu tarihi görünür: ' + t);
    assert.ok(tarihGorunurMu(t, '2026-11-15'), 'ikinci bulgu tarihi görünür: ' + t);
    assert.ok(!t.includes('Bu ekran yakında'), 'Araştırma artık yer tutucu değil');

    const yollar = cagrilar.map(([y]) => y);
    assert.ok(yollar.includes('/api/radar'), 'bulgular /api/radar üzerinden istenir');
    assert.ok(yollar.includes('/api/arastirma'), 'eski not /api/arastirma üzerinden istenir');

    const seciliDugme = elemanlar.sol.querySelector('[data-ekran="arastirma"]');
    assert.ok(
      seciliDugme.classList.contains('secili') || Boolean(seciliDugme.getAttribute('aria-current')),
      'menüde Araştırma seçili işaretli',
    );
  } finally {
    await s.kapat();
  }
}

// Senaryo 2: bir bulgu işaretlenince POST /api/radar-isaret ile kaydedilir ve işaret ekranda kalır
{
  const R = arastirmaProjesi();
  const s = await baslat(R, 0);
  try {
    const { mdk, cagrilar } = sunucuMdk(`http://127.0.0.1:${s.port}`);
    const kap = sahteEleman('div');
    await arastirmaBagla({ kap, mdk });

    const isaretTuru = isaretDugmesiBul(kap, 'ornek/bir', 'incele') ? 'incele' : 'izle';
    assert.equal(isaretGorunurMu(kap, 'ornek/bir', isaretTuru), false, 'işaretlemeden önce bulgu işaretli değil');

    const dugme = isaretDugmesiBul(kap, 'ornek/bir', isaretTuru);
    assert.ok(dugme, `ornek/bir için ${isaretTuru} işaretleme düğmesi bulunur`);
    const onceHtml = kap.innerHTML;
    dugme.click();

    const isaretDosyasi = join(R, 'strateji', 'radar-isaret.json');
    for (let i = 0; i < 120 && !existsSync(isaretDosyasi); i++) await uyu(25);
    assert.ok(existsSync(isaretDosyasi), 'işaret strateji/radar-isaret.json dosyasına kaydedilir');
    const kaydedilen = JSON.parse(readFileSync(isaretDosyasi, 'utf8'));
    assert.equal(kaydedilen['ornek/bir']?.isaret, isaretTuru, 'kaydedilen işaret türü eşleşir');

    const postCagri = cagrilar.find(([y]) => y === '/api/radar-isaret');
    assert.ok(postCagri, 'POST /api/radar-isaret çağrılır');
    assert.equal(postCagri[1]?.repo, 'ornek/bir', 'işaretlenen repo adı gönderilir');
    assert.equal(postCagri[1]?.isaret, isaretTuru, 'seçilen işaret gönderilir');

    for (let i = 0; i < 120 && !isaretGorunurMu(kap, 'ornek/bir', isaretTuru); i++) await uyu(25);
    assert.notEqual(kap.innerHTML, onceHtml, 'işaretlenince ekran güncellenir');
    assert.equal(isaretGorunurMu(kap, 'ornek/bir', isaretTuru), true, 'işaret açık ekranda görünür');

    // Ekran yeniden açıldığında da işaret sunucudan yüklenip ekranda kalır.
    const kapYeniden = sahteEleman('div');
    await arastirmaBagla({ kap: kapYeniden, mdk });
    assert.equal(isaretGorunurMu(kapYeniden, 'ornek/bir', isaretTuru), true, 'ekran yeniden açılınca işaret ekranda kalır');
  } finally {
    await s.kapat();
  }
}

// Senaryo 2: işaretleme kaydı başarısız olursa ekran çökmez ve mevcut dosya bozulmaz
{
  const R = arastirmaProjesi();
  const s = await baslat(R, 0);
  try {
    const taban = `http://127.0.0.1:${s.port}`;
    let reddedildi = false;
    const mdk = {
      api: async (yol, govde) => {
        if (yol === '/api/radar-isaret') {
          reddedildi = true;
          return apiCagir(taban, yol, { repo: 'olmayan/depo', isaret: 'gecersiz' });
        }
        return apiCagir(taban, yol, govde);
      },
      olay: () => () => {},
    };
    const kap = sahteEleman('div');
    await arastirmaBagla({ kap, mdk });
    const dugme = isaretDugmesiBul(kap, 'ornek/bir', 'incele') ?? isaretDugmesiBul(kap, 'ornek/bir', 'izle');
    assert.ok(dugme, 'işaretleme düğmesi var');
    dugme.click();
    for (let i = 0; i < 40 && !reddedildi; i++) await uyu(25);
    await uyu(50);
    assert.equal(reddedildi, true, 'hatalı kayıt denemesi işlendi');
    assert.equal(existsSync(join(R, 'strateji', 'radar-isaret.json')), false, 'başarısız kayıt dosyaya yazılmaz');
    assert.ok(kap.textContent.includes('ornek/bir'), 'hata sonrası ekran sağlam kalır');
  } finally {
    await s.kapat();
  }
}

const SAHTE_GH_KODU = `import { appendFileSync, readFileSync } from 'node:fs';
const repoArg = process.argv.find((a) => typeof a === 'string' && a.startsWith('repos/'));
const ad = repoArg ? repoArg.slice('repos/'.length) : '';
if (process.env.SAHTE_GH_LOG) appendFileSync(process.env.SAHTE_GH_LOG, ad + '\\n');
const gecikme = Number(process.env.SAHTE_GH_GECIKME_MS || 0);
if (gecikme > 0) await new Promise((r) => setTimeout(r, gecikme));
let harita = {};
try { harita = JSON.parse(readFileSync(process.env.SAHTE_GH_HARITA, 'utf8')); } catch {}
const kayit = harita[ad];
if (!kayit || kayit.hata) {
  process.stderr.write('sahte gh: ' + ad + ' alınamadı\\n');
  process.exit(1);
}
process.stdout.write(JSON.stringify(kayit.veri));
`;

// Senaryo 3: "Tara"ya basılınca sahte gh ile tarama başlar ve bittiğinde bulgu listesi yenilenir
{
  const radarAyar = {
    esik: { sicramaYuzde: 20, sicramaMutlak: 50, durmusGun: 30 },
    izle: [
      { repo: 'ornek/bir', grup: 'ajan' },
      { repo: 'ornek/iki', grup: 'ajan' },
      { repo: 'ornek/yeni-bulgu', grup: 'ajan' },
    ],
  };
  const ilkDurum = {
    ts: TAZE_TS,
    ilk: false,
    adaylar: [
      { repo: 'ornek/bir', grup: 'ajan', yildiz: 100, lisans: 'MIT', son: '2026-11-28', aciklama: 'Birinci rakip pano', kaynak: 'api' },
      { repo: 'ornek/iki', grup: 'ajan', yildiz: 200, lisans: 'Apache-2.0', son: '2026-11-15', aciklama: 'İkinci rakip araç', kaynak: 'api' },
    ],
    degisenler: [],
    sonHata: null,
  };
  const R = arastirmaProjesi({ sonuc: ilkDurum, radarAyar });
  const ghYolu = join(R, 'sahte-gh.mjs');
  const haritaYolu = join(R, 'gh-harita.json');
  const logYolu = join(R, 'gh-cagrilar.log');
  writeFileSync(ghYolu, SAHTE_GH_KODU);
  writeFileSync(haritaYolu, JSON.stringify({
    'ornek/bir': { veri: { stargazers_count: 190, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-05T10:00:00Z', description: 'Birinci rakip pano' } },
    'ornek/iki': { veri: { stargazers_count: 200, license: { spdx_id: 'Apache-2.0' }, pushed_at: '2026-11-15T10:00:00Z', description: 'İkinci rakip araç' } },
    'ornek/yeni-bulgu': { veri: { stargazers_count: 75, license: { spdx_id: 'BSD-3-Clause' }, pushed_at: '2026-12-06T09:00:00Z', description: 'Tarama ile bulunan araç' } },
  }));

  const oncekiEnv = {
    MDK_GH: process.env.MDK_GH,
    MDK_RADAR_OZETSIZ: process.env.MDK_RADAR_OZETSIZ,
    MDK_RADAR_BETIK: process.env.MDK_RADAR_BETIK,
    SAHTE_GH_HARITA: process.env.SAHTE_GH_HARITA,
    SAHTE_GH_LOG: process.env.SAHTE_GH_LOG,
    SAHTE_GH_GECIKME_MS: process.env.SAHTE_GH_GECIKME_MS,
  };
  process.env.MDK_GH = ghYolu;
  process.env.MDK_RADAR_OZETSIZ = '1';
  delete process.env.MDK_RADAR_BETIK;
  process.env.SAHTE_GH_HARITA = haritaYolu;
  process.env.SAHTE_GH_LOG = logYolu;
  process.env.SAHTE_GH_GECIKME_MS = '120';

  const s = await baslat(R, 0);
  try {
    const taban = `http://127.0.0.1:${s.port}`;
    const { mdk, cagrilar } = sunucuMdk(taban);
    const kap = sahteEleman('div');
    await arastirmaBagla({ kap, mdk });

    assert.ok(!kap.textContent.includes('ornek/yeni-bulgu'), 'tarama öncesi yeni bulgu henüz listede yok');
    const tara = taraDugmesiBul(kap);
    assert.ok(tara, 'ekranda Tara düğmesi var');
    tara.click();

    // Tarama başladığında POST /api/radar-tara çağrılır ve düğme/durum tarama başladığını yansıtır.
    let basladiGoruldu = false;
    for (let i = 0; i < 60; i++) {
      const guncelDugme = taraDugmesiBul(kap);
      const taraCagrildi = cagrilar.some(([y]) => y === '/api/radar-tara');
      if (taraCagrildi && (guncelDugme?.disabled || /taranıyor|başladı/i.test(kucukTr(kap.textContent)) || existsSync(logYolu))) {
        basladiGoruldu = true;
        break;
      }
      await uyu(20);
    }
    assert.ok(cagrilar.some(([y]) => y === '/api/radar-tara'), 'Tara düğmesi POST /api/radar-tara çağırır');
    assert.equal(basladiGoruldu, true, 'tarama başlar');

    // Tarama bittiğinde liste kullanıcı müdahalesi olmadan yenilenir ve yeni bulgu görünür.
    for (let i = 0; i < 160 && !kap.textContent.includes('ornek/yeni-bulgu'); i++) await uyu(50);
    const sonMetin = duz(kap.innerHTML);
    assert.ok(existsSync(logYolu), 'tarama sahte gh üzerinden çalıştı');
    assert.ok(sonMetin.includes('ornek/yeni-bulgu'), 'tarama bitince yeni bulgu listede görünür: ' + sonMetin.slice(0, 400));
    assert.ok(tarihGorunurMu(sonMetin, '2026-12-06'), 'yenilenen bulgunun tarihi görünür: ' + sonMetin.slice(0, 400));

    // Sunucu kapatılmadan önce çocuk sürecin tamamen kapandığından emin ol.
    for (let i = 0; i < 60; i++) {
      const d = await apiCagir(taban, '/api/radar');
      if (!d.taraniyor) break;
      await uyu(50);
    }
  } finally {
    await s.kapat();
    for (const [k, v] of Object.entries(oncekiEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

// Senaryo 3: tarama başarısız olursa neden ekranda yazılır (sahte gh hatası ve başlatma hatası)
{
  const radarAyar = {
    esik: { sicramaYuzde: 20, sicramaMutlak: 50, durmusGun: 30 },
    izle: [
      { repo: 'ornek/bir', grup: 'ajan' },
      { repo: 'ornek/iki', grup: 'ajan' },
    ],
  };
  const R = arastirmaProjesi({ sonuc: ORNEK_SONUC, radarAyar });
  const ghYolu = join(R, 'sahte-gh-hata.mjs');
  const haritaYolu = join(R, 'gh-harita-hata.json');
  writeFileSync(ghYolu, SAHTE_GH_KODU);
  writeFileSync(haritaYolu, JSON.stringify({
    'ornek/bir': { hata: true },
    'ornek/iki': { hata: true },
  }));

  const oncekiEnv = {
    MDK_GH: process.env.MDK_GH,
    MDK_RADAR_OZETSIZ: process.env.MDK_RADAR_OZETSIZ,
    MDK_RADAR_BETIK: process.env.MDK_RADAR_BETIK,
    SAHTE_GH_HARITA: process.env.SAHTE_GH_HARITA,
    SAHTE_GH_LOG: process.env.SAHTE_GH_LOG,
    SAHTE_GH_GECIKME_MS: process.env.SAHTE_GH_GECIKME_MS,
  };
  process.env.MDK_GH = ghYolu;
  process.env.MDK_RADAR_OZETSIZ = '1';
  delete process.env.MDK_RADAR_BETIK;
  process.env.SAHTE_GH_HARITA = haritaYolu;
  delete process.env.SAHTE_GH_LOG;
  process.env.SAHTE_GH_GECIKME_MS = '60';

  const s = await baslat(R, 0);
  try {
    const taban = `http://127.0.0.1:${s.port}`;
    const { mdk } = sunucuMdk(taban);
    const kap = sahteEleman('div');
    await arastirmaBagla({ kap, mdk });

    const tara = taraDugmesiBul(kap);
    assert.ok(tara, 'Tara düğmesi var');
    tara.click();

    for (let i = 0; i < 160 && !kucukTr(kap.textContent).includes('tüm 2 depo alınamadı'); i++) await uyu(50);
    const metin = duz(kap.innerHTML);
    assert.ok(kucukTr(metin).includes('tüm 2 depo alınamadı'), 'sahte gh başarısız olunca hata nedeni ekranda yazılır: ' + metin.slice(0, 400));

    for (let i = 0; i < 60; i++) {
      const d = await apiCagir(taban, '/api/radar');
      if (!d.taraniyor) break;
      await uyu(50);
    }
  } finally {
    await s.kapat();
    for (const [k, v] of Object.entries(oncekiEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  // POST /api/radar-tara doğrudan hata döndürdüğünde de neden ekranda yazılır.
  const kapBaslatHata = sahteEleman('div');
  const mdkBaslatHata = {
    api: async (yol) => {
      if (yol === '/api/radar') return { sonuc: ORNEK_SONUC, isaretler: {}, taraniyor: false };
      if (yol === '/api/arastirma') return ORNEK_ESKI;
      if (yol === '/api/radar-tara') return { hata: 'radar taraması başlatılamadı' };
      return {};
    },
    olay: () => () => {},
  };
  await arastirmaBagla({ kap: kapBaslatHata, mdk: mdkBaslatHata });
  const tara2 = taraDugmesiBul(kapBaslatHata);
  assert.ok(tara2, 'Tara düğmesi var');
  tara2.click();
  for (let i = 0; i < 60 && !kucukTr(kapBaslatHata.textContent).includes('radar taraması başlatılamadı'); i++) await uyu(20);
  assert.ok(
    kucukTr(kapBaslatHata.textContent).includes('radar taraması başlatılamadı'),
    'başlatma hatası döndüğünde neden ekranda yazılır: ' + duz(kapBaslatHata.innerHTML).slice(0, 300),
  );
}

console.log('uygulama-arastirma ok');
