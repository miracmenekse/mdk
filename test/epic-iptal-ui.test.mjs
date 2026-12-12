// Kapı: PLAN adım 360 — Epic iptali ekranı: "Epic'i iptal et" düğmesi, onay penceresi ve soluk liste.
// Sahte köprü (mdk.api, mdk.kosu.durum/durdurNo) ve sahte DOM ile ekran gerçek akışla sürülür.
// Sözleşme: iptal düğmesi [data-epic-iptal]; tıklanınca sağ bölmeye <wa-dialog open> çizilir.
// Pencere onayı [data-epic-iptal-onay], vazgeçi [data-epic-iptal-vazgec] taşır; ikisi de
// mevcut click delegasyonundan yürür.
import assert from 'node:assert/strict';

const epicModul = await import('../uygulama/ekran/epic.mjs');
const { epicListesi, epicListeHtml, epicKararHtml } = epicModul;
const { ekraniKur } = await import('../uygulama/ekran/ekran.mjs');

const uyu = (ms) => new Promise((r) => setTimeout(r, ms));

async function bekle(kosul, mesaj, ms = 2000) {
  const son = Date.now() + ms;
  while (Date.now() < son) {
    if (kosul()) return;
    await uyu(10);
  }
  throw new Error(mesaj);
}

const coz = (s) => String(s ?? '')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');
const duz = (h) => coz(String(h ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

const story = (no, o = {}) => ({ no, baslik: `İş ${no}`, bitti: false, kabul: ['Verilen a, olunca b, beklenen c'], kabulOnay: true, ...o });

// Sahte DOM elemanı: bölmeler, gövde ve createElement'in döndürdüğü kutular aynı biçimdedir.
function eleman(id = '') {
  return {
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    dataset: {},
    open: false,
    children: [],
    _dinleyiciler: {},
    style: { setProperty() {}, removeProperty() {} },
    classList: {
      kume: new Set(),
      add(c) { this.kume.add(c); },
      remove(c) { this.kume.delete(c); },
      contains(c) { return this.kume.has(c); },
      toggle(c, v) {
        const acik = v === undefined ? !this.kume.has(c) : Boolean(v);
        if (acik) this.kume.add(c); else this.kume.delete(c);
        return acik;
      },
    },
    addEventListener(tur, f) { (this._dinleyiciler[tur] ||= []).push(f); },
    removeEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    insertAdjacentHTML(_yer, h) { this.innerHTML += h; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    matches() { return false; },
    hasAttribute() { return false; },
    getAttribute() { return null; },
    setAttribute() {},
    removeAttribute() {},
    contains() { return false; },
    remove() {},
    show() { this.open = true; },
    hide() { this.open = false; },
    close() { this.open = false; },
  };
}

// Bir bölmenin içindeki tüm HTML (createElement + appendChild ile eklenenler dahil).
function topla(el) {
  let s = String(el?.innerHTML ?? '');
  for (const c of el?.children ?? []) s += topla(c);
  return s;
}

function durumVerisi(kategoriler, epikler = []) {
  return {
    ad: 'mdk',
    plan: { ayarlar: {}, kategoriler: structuredClone(kategoriler) },
    epikler: structuredClone(epikler),
    gecmis: [],
    depo: { var: false },
    claude: { var: true, modeller: [] },
  };
}

function sahteOrtam({ kategoriler, epikler = [], calisanlar = [] }) {
  const sol = eleman('sol');
  const orta = eleman('orta');
  const sag = eleman('sag');
  const durum = eleman('durum');
  const govde = eleman('body');
  const elemanlar = { sol, orta, sag, durum };
  const belge = {
    getElementById: (id) => elemanlar[id] ?? null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => eleman(),
    body: govde,
    addEventListener() {},
    title: '',
  };
  const kayit = [];
  const veri = durumVerisi(kategoriler, epikler);
  let olayCb = null;
  let kosuCb = null;
  const mdk = {
    api: async (yol, govdeVerisi) => {
      kayit.push({ tur: 'api', yol, govde: govdeVerisi });
      if (yol === '/api/durum') return structuredClone(veri);
      if (yol.startsWith('/api/maliyet')) return { ay: '2026-12', abonelikler: [] };
      if (yol === '/api/orca') return { hazir: true };
      if (yol.startsWith('/api/epic-is')) return { no: '35', is: '# İş dosyası', oturum: false };
      if (yol.startsWith('/api/epic?')) {
        return { is: '# İş dosyası', tartisma: null, taslak: null, onayli: null, gonderilen: null, deterministik: null, kararlar: [] };
      }
      return { tamam: true };
    },
    olay: (cb) => { olayCb = cb; return () => { if (olayCb === cb) olayCb = null; }; },
    kosu: {
      durum: async () => ({ calisanlar: calisanlar.map(Number), son: {}, sira: [], simdiler: [] }),
      durdurNo: async (nolar) => {
        kayit.push({ tur: 'durdurNo', nolar: (Array.isArray(nolar) ? nolar : [nolar]).map(Number) });
        return { calisanlar: [] };
      },
      baslat: async () => ({ tamam: true }),
      olay: (cb) => { kosuCb = cb; return () => { if (kosuCb === cb) kosuCb = null; }; },
    },
  };
  return {
    dom: { belge, elemanlar, sol, orta, sag, durum, govde, hepsi: () => [sol, orta, sag, durum, govde].map(topla).join('\n') },
    mdk,
    kayit,
  };
}

// Tıklanan düğmeyi taklit eder: yalnız verilen data-* niteliklerini taşır.
function dugme(attrs, { diyalog = false } = {}) {
  const nitelikler = new Set(Object.keys(attrs));
  const dataset = {};
  for (const [k, v] of Object.entries(attrs)) {
    dataset[k.replace(/^data-/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = String(v);
  }
  const kutu = { open: true, remove() {}, hide() {}, close() {}, querySelector: () => null, setAttribute() {}, removeAttribute() {} };
  const hedef = {
    tagName: 'WA-BUTTON',
    dataset,
    textContent: '',
    disabled: false,
    loading: false,
    open: false,
    hasAttribute: (ad) => nitelikler.has(ad),
    getAttribute: (ad) => (nitelikler.has(ad) ? String(attrs[ad]) : null),
    setAttribute: (ad, v) => { nitelikler.add(ad); attrs[ad] = String(v); },
    removeAttribute: (ad) => { nitelikler.delete(ad); },
    matches: (sec) => eslesir(sec, hedef),
    closest: (sec) => (eslesir(sec, hedef) ? hedef : diyalog && /(^|[,\s])wa-dialog\b/.test(sec) ? kutu : null),
    remove() {},
    show() { hedef.open = true; },
    hide() { hedef.open = false; },
    close() { hedef.open = false; },
    classList: { add() {}, remove() {}, contains: () => false, toggle: () => false },
    querySelector: () => null,
  };
  return hedef;
}

// Basit seçici eşlemesi: taban (button/wa-button/*), [data-*] varlığı ve .sınıf.
function eslesir(sec, hedef) {
  const taban = String(hedef.tagName ?? '').toLowerCase();
  for (const parcaHam of String(sec).split(',')) {
    const parca = parcaHam.trim();
    if (!parca) continue;
    const nitelikler = [...parca.matchAll(/\[([^\]=]+)(?:=["'][^"']*["'])?\]/g)].map((m) => m[1]);
    const siniflar = [...parca.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
    const tabanParca = parca.split(/[\[.]/)[0].trim().toLowerCase();
    const tabanTamam = !tabanParca || tabanParca === '*' || tabanParca === 'button' || tabanParca === 'wa-button' || tabanParca === taban;
    if (!tabanTamam) continue;
    if (!nitelikler.every((ad) => hedef.hasAttribute(ad))) continue;
    if (!siniflar.every((c) => hedef.classList.contains(c))) continue;
    return true;
  }
  return false;
}

function yay(el, tur, olay) {
  for (const f of [...(el?._dinleyiciler?.[tur] ?? [])]) f(olay);
}

// Tıklamayı tüm bölmelere yayar: pencere hangi bölmeye çizilirse çizilsin delegasyon yakalar.
function tikla(dom, hedef) {
  const olay = { target: hedef, preventDefault() {}, stopPropagation() {} };
  for (const el of [dom.sol, dom.orta, dom.sag, dom.durum, dom.govde]) yay(el, 'click', olay);
}

const DIALOG_ACIK = /<wa-dialog\b[^>]*\bopen\b/i;

const ep35 = {
  no: '35',
  ad: 'Epic 35 — Koşan story',
  durum: 'gelistirme',
  adimlar: [story(355, { baslik: 'Koşan' }), story(356, { baslik: 'Bekleyen' })],
};

// Senaryo 1
// story 355 koşarken "Epic'i iptal et" düğmesine basılır; onay penceresi açılır ve metninde
// "Story 355 koşuyor" yazar.
{
  const o = sahteOrtam({ kategoriler: [ep35], epikler: [{ no: '35', ad: ep35.ad, statu: 'gelistirme' }], calisanlar: [355] });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('35');

  assert.ok(o.dom.hepsi().includes('data-epic-iptal'), 'Senaryo 1: ekranda data-epic-iptal düğmesi olmalı');
  assert.ok(duz(o.dom.sag.innerHTML).includes("Epic'i iptal et"), 'Senaryo 1: düğme metni "Epic\'i iptal et" olmalı');
  assert.ok(!DIALOG_ACIK.test(o.dom.hepsi()), 'Senaryo 1: onay penceresi başlangıçta açık olmamalı');

  tikla(o.dom, dugme({ 'data-epic-iptal': '1' }));
  await bekle(() => DIALOG_ACIK.test(o.dom.hepsi()), 'Senaryo 1: onay penceresi açılmadı');

  assert.ok(o.dom.hepsi().includes('Story 355 koşuyor'), 'Senaryo 1: pencere metninde "Story 355 koşuyor" yazmalı');
  assert.equal(typeof epicModul.iptalOnayMetni, 'function', 'Senaryo 1: iptalOnayMetni dışa aktarılmalı');
  assert.match(String(epicModul.iptalOnayMetni([355])), /Story 355 koşuyor/, 'Senaryo 1: iptalOnayMetni koşan story\'yi metne yazmalı');
}

// Senaryo 2
// Pencere açıkken kabul edilir; önce kosu.durdurNo([355]) sonra /api/epic-iptal çağrılır.
{
  const o = sahteOrtam({ kategoriler: [ep35], epikler: [{ no: '35', ad: ep35.ad, statu: 'gelistirme' }], calisanlar: [355] });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('35');

  tikla(o.dom, dugme({ 'data-epic-iptal': '1' }));
  await bekle(() => DIALOG_ACIK.test(o.dom.hepsi()), 'Senaryo 2: onay penceresi açılmadı');

  tikla(o.dom, dugme({ 'data-epic-iptal-onay': '1' }, { diyalog: true }));
  await bekle(() => o.kayit.some((k) => k.tur === 'api' && k.yol === '/api/epic-iptal'), 'Senaryo 2: /api/epic-iptal çağrılmadı');

  const durdur = o.kayit.filter((k) => k.tur === 'durdurNo');
  const iptal = o.kayit.filter((k) => k.tur === 'api' && k.yol === '/api/epic-iptal');
  assert.equal(durdur.length, 1, 'Senaryo 2: kosu.durdurNo bir kez çağrılmalı');
  assert.deepEqual(durdur[0].nolar, [355], 'Senaryo 2: durdurNo yalnız koşan story 355 ile çağrılmalı');
  assert.equal(iptal.length, 1, 'Senaryo 2: /api/epic-iptal bir kez çağrılmalı');
  assert.equal(Number(iptal[0].govde?.epic), 35, 'Senaryo 2: /api/epic-iptal doğru Epic ile çağrılmalı');

  const durdurSira = o.kayit.findIndex((k) => k.tur === 'durdurNo');
  const iptalSira = o.kayit.findIndex((k) => k.tur === 'api' && k.yol === '/api/epic-iptal');
  assert.ok(durdurSira >= 0 && iptalSira >= 0 && durdurSira < iptalSira, 'Senaryo 2: önce durdurNo, sonra /api/epic-iptal çağrılmalı');
}

// Senaryo 3
// Pencere açıkken Vazgeç'e basılır; hiçbir API ve durdurNo çağrılmaz.
{
  const o = sahteOrtam({ kategoriler: [ep35], epikler: [{ no: '35', ad: ep35.ad, statu: 'gelistirme' }], calisanlar: [355] });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('35');

  tikla(o.dom, dugme({ 'data-epic-iptal': '1' }));
  await bekle(() => DIALOG_ACIK.test(o.dom.hepsi()), 'Senaryo 3: onay penceresi açılmadı');

  const oncesi = o.kayit.length;
  tikla(o.dom, dugme({ 'data-epic-iptal-vazgec': '1' }, { diyalog: true }));
  await uyu(80);

  const sonra = o.kayit.slice(oncesi);
  assert.equal(sonra.filter((k) => k.tur === 'api').length, 0, 'Senaryo 3: Vazgeç hiçbir API çağırmamalı');
  assert.equal(sonra.filter((k) => k.tur === 'durdurNo').length, 0, 'Senaryo 3: Vazgeç kosu.durdurNo çağırmamalı');
}

// Senaryo 4
// Koşan story'si olmayan Epic'te iptal düğmesine basılıp kabul edilir; pencere yine açılır ve
// yalnız /api/epic-iptal çağrılır.
{
  const sakin = { no: '35', ad: 'Epic 35 — Sakin', durum: 'gelistirme', adimlar: [story(356, { baslik: 'Bekleyen' })] };
  const o = sahteOrtam({ kategoriler: [sakin], epikler: [{ no: '35', ad: sakin.ad, statu: 'gelistirme' }], calisanlar: [] });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('35');

  tikla(o.dom, dugme({ 'data-epic-iptal': '1' }));
  await bekle(() => DIALOG_ACIK.test(o.dom.hepsi()), 'Senaryo 4: koşan story yokken de onay penceresi açılmalı');
  assert.ok(DIALOG_ACIK.test(o.dom.hepsi()), 'Senaryo 4: onay penceresi açık olmalı');

  tikla(o.dom, dugme({ 'data-epic-iptal-onay': '1' }, { diyalog: true }));
  await bekle(() => o.kayit.some((k) => k.tur === 'api' && k.yol === '/api/epic-iptal'), 'Senaryo 4: /api/epic-iptal çağrılmadı');

  const iptal = o.kayit.filter((k) => k.tur === 'api' && k.yol === '/api/epic-iptal');
  assert.equal(o.kayit.filter((k) => k.tur === 'durdurNo').length, 0, 'Senaryo 4: koşan story yokken kosu.durdurNo çağrılmamalı');
  assert.equal(iptal.length, 1, 'Senaryo 4: yalnız /api/epic-iptal çağrılmalı');
  assert.equal(Number(iptal[0].govde?.epic), 35, 'Senaryo 4: /api/epic-iptal doğru Epic ile çağrılmalı');
}

// Senaryo 5
// Biri durum:'iptal' olan Epic listesi çizilir; iptal Epic "iptal" sınıfı ve "İptal" rozeti taşır
// ve en sonda durur.
{
  const durum = {
    plan: {
      ayarlar: {},
      kategoriler: [
        { no: '11', ad: 'Epic 11 — Açık', durum: 'gelistirme', adimlar: [] },
        { no: '12', ad: 'Epic 12 — Vazgeçilen', durum: 'iptal', adimlar: [{ no: 120, bitti: true }] },
        { no: '13', ad: 'Epic 13 — Biten', durum: 'gelistirme', adimlar: [{ no: 130, bitti: true }] },
      ],
    },
  };

  const liste = epicListesi(durum);
  const iptal = liste.find((e) => String(e.no) === '12');
  assert.equal(iptal?.durum, 'iptal', 'Senaryo 5: tüm story\'leri bitse de iptal Epic durumu iptal kalmalı');
  const sira = liste.map((e) => String(e.no));
  assert.deepEqual([...sira].sort(), ['11', '12', '13'], 'Senaryo 5: üç Epic de listede olmalı');
  assert.equal(sira[sira.length - 1], '12', 'Senaryo 5: iptal Epic en sonda sıralanmalı');

  const html = epicListeHtml(liste, null);
  const nolar = [...html.matchAll(/data-epic="(\d+)"/g)].map((m) => m[1]);
  assert.deepEqual([...nolar].sort(), ['11', '12', '13'], 'Senaryo 5: çizilen listede üç Epic de olmalı');
  assert.equal(nolar[nolar.length - 1], '12', 'Senaryo 5: çizilen listede iptal Epic en sonda olmalı');

  const parca = html.split('<li').find((p) => p.includes('data-epic="12"')) ?? '';
  const dugmeEtiketi = (parca.match(/<button\b[^>]*>/) ?? [''])[0];
  assert.match(dugmeEtiketi, /class="[^"]*\biptal\b[^"]*"/, 'Senaryo 5: iptal Epic düğmesi "iptal" sınıfı taşımalı');
  assert.match(parca, /(?:<span[^>]*\brozet\b[^>]*>|<wa-badge[^>]*>)\s*İptal\s*<\/(?:span|wa-badge)>/, 'Senaryo 5: iptal Epic "İptal" rozeti taşımalı');
}

// Senaryo 6
// İptal edilmiş bir Epic'in ekranı çizilir; karar kutusu ve iptal düğmesi yoktur.
{
  const ep12 = { no: '12', ad: 'Epic 12 — Vazgeçilen', durum: 'iptal', adimlar: [] };
  const o = sahteOrtam({ kategoriler: [ep12], epikler: [{ no: '12', ad: ep12.ad, statu: 'iptal' }] });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('12');

  assert.ok(!o.dom.sag.innerHTML.includes('epic-karar-kutu'), 'Senaryo 6: iptal Epic ekranında karar kutusu olmamalı');
  assert.ok(!o.dom.sag.innerHTML.includes('data-epic-iptal'), 'Senaryo 6: iptal Epic ekranında iptal düğmesi olmamalı');

  const kutu = epicKararHtml({ no: '12', ad: ep12.ad, durum: 'iptal', statu: 'iptal' }, null);
  assert.equal(typeof kutu, 'string', 'Senaryo 6: epicKararHtml metin döndürmeli');
  assert.ok(!kutu.includes('epic-karar-kutu'), 'Senaryo 6: epicKararHtml iptal Epic için karar kutusu çizmemeli');
  assert.ok(!kutu.includes('data-epic-iptal'), 'Senaryo 6: epicKararHtml iptal Epic için iptal düğmesi çizmemeli');
}

console.log('epic-iptal-ui ok');
