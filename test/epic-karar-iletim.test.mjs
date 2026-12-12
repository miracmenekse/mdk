// Kapı: PLAN.md adım 357 — karar geçmişi ve terminale iletim.
// Sahte mdk köprüsü (api, terminal.yaz, tampon, veri, ac) ve sahte DOM ile ekran modülü koşulur.
// Kaynak metni aranmaz; kararGecmisiHtml/kararSatiri/epicListesi çalıştırılır ve ekran gerçek akışla sürülür.
import assert from 'node:assert/strict';

const { kararGecmisiHtml, kararSatiri, epicListesi, epicListeHtml } = await import('../uygulama/ekran/epic.mjs');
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

// Sahte DOM: getElementById ile dört bölme; olay dinleyicileri elle tetiklenir.
function sahteDom() {
  const eleman = (id) => ({
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    dataset: {},
    dinleyiciler: {},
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
    addEventListener(tur, f) { (this.dinleyiciler[tur] ||= []).push(f); },
    removeEventListener() {},
    setAttribute() {},
    removeAttribute() {},
    hasAttribute() { return false; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    matches() { return false; },
    appendChild() {},
    contains() { return false; },
  });

  const sol = eleman('sol');
  const orta = eleman('orta');
  const sag = eleman('sag');
  const durum = eleman('durum');
  const kap = eleman('terminal-kap');
  const durumKutusu = eleman('karar-durum');

  // Terminal kutusu her zaman bulunur; köprüdeki terminal bağlanması böylece yumuşak kalır.
  orta.querySelector = (sec) => (String(sec).includes('terminal-kap') ? kap : null);
  // Sağ bölmede durum/bildirim yazacak bir kutu: gerçek metin düğümünün yerini tutar.
  sag.querySelector = (sec) => {
    const s = String(sec);
    return s.includes('karar-durum') || s.includes('sag-bildirim') ? durumKutusu : null;
  };

  const elemanlar = { sol, orta, sag, durum };
  const belge = {
    getElementById: (id) => elemanlar[id] ?? null,
    querySelector: () => null,
    addEventListener() {},
    title: '',
  };
  return { belge, elemanlar, sol, orta, sag, durum, kap, durumKutusu };
}

function yay(el, tur, olay) {
  for (const f of [...(el.dinleyiciler[tur] ?? [])]) f(olay);
}

// Sağ bölmedeki karar formunu (yorum) gönderir.
function yorumGonder(dom, epicNo, metin) {
  const metinAlani = { value: metin };
  const dugme = { disabled: false, dataset: {}, setAttribute() {}, removeAttribute() {} };
  const durumEl = { textContent: '' };
  const form = {
    classList: { contains: (c) => c === 'karar' },
    dataset: { epic: String(epicNo) },
    nextElementSibling: durumEl,
    querySelector: (sec) => {
      const s = String(sec);
      if (s.includes('[name="metin"]')) return metinAlani;
      if (s.includes('data-tur')) return dugme;
      return null;
    },
  };
  yay(dom.sag, 'submit', { preventDefault() {}, target: form });
  return { metinAlani, durumEl, dugme };
}

// Sağ bölmedeki "Oturumu aç"/"Devam et" düğmesine basar.
function oturumTikla(dom, devam) {
  const hedef = {
    dataset: {},
    matches: () => false,
    hasAttribute: (ad) => ad === (devam ? 'data-oturum-devam' : 'data-oturum-ac'),
    closest: () => hedef,
    setAttribute() {},
    removeAttribute() {},
  };
  yay(dom.sag, 'click', { target: hedef });
}

// Sahte mdk köprüsü + sunucu davranışı. Kararlar bellekte tutulur; iletim işaretlenir.
function sahteOrtam({ kategoriler, kararlar = {}, aciklar = {}, oturum = false }) {
  const dom = sahteDom();
  const cagrilar = [];
  const yazlar = [];
  const acilar = [];
  const veriCbs = [];
  let tsSayaci = 1000;
  let olayCb = null;
  let kosuCb = null;

  const durumVerisi = () => ({
    ad: 'mdk',
    plan: { ayarlar: {}, kategoriler: structuredClone(kategoriler) },
    epikler: kategoriler.map((k) => {
      const liste = kararlar[String(k.no)] ?? [];
      const son = liste.length ? liste[liste.length - 1] : null;
      return {
        no: k.no,
        ad: k.ad,
        statu: k.durum,
        karar: son ? structuredClone(son) : null,
        alindi: son ? son.iletildi === true : false,
        kararlar: structuredClone(liste),
      };
    }),
    gecmis: [],
    depo: { var: false },
    claude: { var: true, modeller: [] },
  });

  const api = async (yol, govde) => {
    cagrilar.push({ yol, govde });
    if (yol === '/api/durum') return structuredClone(durumVerisi());
    if (yol.startsWith('/api/maliyet')) return { ay: '2026-12', abonelikler: [] };
    if (yol === '/api/orca') return { hazir: true };
    if (yol.startsWith('/api/epic-is')) {
      const no = new URL('http://x' + yol).searchParams.get('no');
      return { no, is: `# Epic ${no} işi`, oturum };
    }
    if (yol.startsWith('/api/epic?')) {
      const no = new URL('http://x' + yol).searchParams.get('no');
      return {
        no,
        is: `# Epic ${no} işi`,
        tartisma: null,
        taslak: null,
        onayli: null,
        gonderilen: null,
        deterministik: null,
        kararlar: structuredClone(kararlar[no] ?? []),
      };
    }
    if (yol === '/api/karar') {
      const no = String(govde.epic);
      const karar = { ts: ++tsSayaci, epic: no, tur: govde.tur, metin: govde.metin, iletildi: false };
      (kararlar[no] ||= []).push(karar);
      return { tamam: true, karar: structuredClone(karar) };
    }
    if (yol === '/api/karar-iletildi') {
      const no = String(govde.epic);
      const karar = (kararlar[no] ?? []).find((x) => Number(x.ts) === Number(govde.ts));
      if (karar) karar.iletildi = true;
      return { tamam: true };
    }
    return { tamam: true };
  };

  const mdk = {
    api,
    olay: (cb) => { olayCb = cb; return () => { if (olayCb === cb) olayCb = null; }; },
    kosu: {
      durum: async () => null,
      olay: (cb) => { kosuCb = cb; return () => { if (kosuCb === cb) kosuCb = null; }; },
      baslat: async () => ({ tamam: true }),
    },
    terminal: {
      tampon: async ({ epic }) => ({ acik: aciklar[String(epic)] === true, tampon: '' }),
      yaz: async (cagri) => { yazlar.push(cagri); },
      ac: async (cagri) => { acilar.push(cagri); return { tamam: true, yeni: !cagri.devam }; },
      boyut: async () => {},
      veri: (cb) => {
        veriCbs.push(cb);
        return () => { const i = veriCbs.indexOf(cb); if (i >= 0) veriCbs.splice(i, 1); };
      },
      cikis: () => () => {},
    },
  };

  return { dom, mdk, cagrilar, yazlar, acilar, veriCbs, kararlar };
}

const kararIletimleri = (o) => o.cagrilar.filter((c) => c.yol === '/api/karar-iletildi');

// ---------------------------------------------------------------------------
// Senaryo 1: terminali açık Epic'te yorum → terminale yazılır, iletilir, geçmişte "İletildi"
// ---------------------------------------------------------------------------
{
  // Senaryo 1
  const o = sahteOrtam({
    kategoriler: [{ no: '22', ad: 'Epic 22 — Açık terminal', durum: 'gelistirme', adimlar: [] }],
    aciklar: { 22: true },
  });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('22');

  yorumGonder(o.dom, '22', 'kroki düzelt');
  await bekle(() => (o.kararlar['22']?.length ?? 0) > 0, 'Senaryo 1: karar kaydedilmedi');
  await bekle(() => o.yazlar.length > 0, 'Senaryo 1: terminal.yaz çağrılmadı');

  const yaz = o.yazlar.find((c) => String(c.epic) === '22');
  assert.ok(yaz, 'Senaryo 1: terminal.yaz Epic 22 için çağrılır');
  assert.equal(yaz.veri, 'epic 22 yorum: kroki düzelt\r', 'Senaryo 1: terminale yazılan veri karar satırıdır');

  await bekle(() => kararIletimleri(o).length > 0, 'Senaryo 1: /api/karar-iletildi çağrılmadı');
  const iletim = kararIletimleri(o);
  assert.equal(iletim.length, 1, 'Senaryo 1: tek iletim çağrısı yapılır');
  assert.equal(String(iletim[0].govde.epic), '22', 'Senaryo 1: iletim Epic numarasını taşır');
  const kararTs = o.kararlar['22'][0].ts;
  assert.equal(Number(iletim[0].govde.ts), kararTs, 'Senaryo 1: iletim kararın ts değerini taşır');

  await e.yenile();
  assert.ok(o.dom.sag.innerHTML.includes('İletildi'), 'Senaryo 1: karar geçmişinde İletildi görünür');

  assert.equal(typeof kararGecmisiHtml, 'function', 'Senaryo 1: kararGecmisiHtml dışa aktarılır');
  const gecmis = kararGecmisiHtml(o.kararlar['22']);
  assert.match(gecmis, /İletildi/, 'Senaryo 1: karar geçmişi rozeti İletildi');
  assert.ok(gecmis.includes('kroki düzelt'), 'Senaryo 1: karar geçmişi karar metnini taşır');
  assert.match(gecmis, /\d{1,2}:\d{2}|\d{4}-\d{2}-\d{2}/, 'Senaryo 1: karar geçmişi zamanı gösterir');
  assert.match(kararGecmisiHtml([]), /Karar yok/, 'Senaryo 1: karar yoksa Karar yok yazar');
}

// ---------------------------------------------------------------------------
// Senaryo 2: terminali kapalı Epic'te yorum → terminal.yaz yok, geçmişte "Bekliyor"
// ---------------------------------------------------------------------------
{
  // Senaryo 2
  const o = sahteOrtam({
    kategoriler: [{ no: '22', ad: 'Epic 22 — Kapalı terminal', durum: 'gelistirme', adimlar: [] }],
    aciklar: { 22: false },
  });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('22');

  yorumGonder(o.dom, '22', 'kapalı terminal kararı');
  await bekle(() => (o.kararlar['22']?.length ?? 0) > 0, 'Senaryo 2: karar kaydedilmedi');
  await uyu(50);

  assert.equal(o.yazlar.length, 0, 'Senaryo 2: terminal.yaz çağrılmaz');
  assert.equal(kararIletimleri(o).length, 0, 'Senaryo 2: karar iletildi işaretlenmez');

  await e.yenile();
  assert.ok(o.dom.sag.innerHTML.includes('Bekliyor'), 'Senaryo 2: karar geçmişinde Bekliyor görünür');
  assert.ok(!o.dom.sag.innerHTML.includes('İletildi'), 'Senaryo 2: karar geçmişinde İletildi görünmez');

  assert.equal(typeof kararGecmisiHtml, 'function', 'Senaryo 2: kararGecmisiHtml dışa aktarılır');
  assert.match(kararGecmisiHtml(o.kararlar['22']), /Bekliyor/, 'Senaryo 2: karar geçmişi rozeti Bekliyor');
}

// ---------------------------------------------------------------------------
// Senaryo 3: 2 bekleyen karar → yeni oturum istemine eklenir ve ikisi de iletilir
// ---------------------------------------------------------------------------
{
  // Senaryo 3
  const o = sahteOrtam({
    kategoriler: [{ no: '22', ad: 'Epic 22 — İki bekleyen', durum: 'gelistirme', adimlar: [] }],
    kararlar: {
      22: [
        { ts: 2001, epic: '22', tur: 'yorum', metin: 'birinci karar', iletildi: false },
        { ts: 2002, epic: '22', tur: 'yorum', metin: 'ikinci karar', iletildi: false },
      ],
    },
    aciklar: { 22: false },
    oturum: false,
  });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('22');

  oturumTikla(o.dom, false);
  await bekle(() => o.acilar.length > 0, 'Senaryo 3: yeni oturum açılmadı');

  const ac = o.acilar[0];
  assert.ok(!ac.devam, 'Senaryo 3: oturum devam değil yeni açılır');
  assert.equal(typeof kararSatiri, 'function', 'Senaryo 3: kararSatiri dışa aktarılır');
  assert.equal(
    kararSatiri('22', { tur: 'yorum', metin: 'birinci karar' }),
    'epic 22 yorum: birinci karar',
    'Senaryo 3: karar satırı karar-bekle biçimindedir',
  );
  const istem = String(ac.istem);
  assert.ok(istem.includes('Bekleyen kararlar:'), 'Senaryo 3: açılış isteminde Bekleyen kararlar başlığı var');
  assert.ok(istem.includes('epic 22 yorum: birinci karar'), 'Senaryo 3: ilk bekleyen karar istemde');
  assert.ok(istem.includes('epic 22 yorum: ikinci karar'), 'Senaryo 3: ikinci bekleyen karar istemde');

  await bekle(() => {
    const tsler = kararIletimleri(o).map((c) => Number(c.govde.ts));
    return tsler.includes(2001) && tsler.includes(2002);
  }, 'Senaryo 3: iki bekleyen karar da iletildi işaretlenmedi');
}

// ---------------------------------------------------------------------------
// Senaryo 4: 1 bekleyen karar + devam → ilk veri parçasında bir kez yazılır, sonra iletilir
// ---------------------------------------------------------------------------
{
  // Senaryo 4
  const o = sahteOrtam({
    kategoriler: [{ no: '24', ad: 'Epic 24 — Devam', durum: 'gelistirme', adimlar: [] }],
    kararlar: { 24: [{ ts: 3001, epic: '24', tur: 'yorum', metin: 'devam kararı', iletildi: false }] },
    aciklar: { 24: false },
    oturum: true,
  });
  const e = await ekraniKur({ belge: o.dom.belge, mdk: o.mdk });
  await e.epicSec('24');

  oturumTikla(o.dom, true);
  await bekle(() => o.acilar.length > 0, 'Senaryo 4: devam oturumu açılmadı');
  const ac = o.acilar[0];
  assert.ok(ac.devam, 'Senaryo 4: oturum devam ile açılır');

  await bekle(() => o.veriCbs.length > 0, 'Senaryo 4: terminal.veri dinleyicisi kurulmadı');
  await uyu(30);
  assert.equal(
    o.yazlar.filter((c) => String(c.epic) === '24' && String(c.veri).includes('devam kararı')).length,
    0,
    'Senaryo 4: karar açılıştan hemen sonra yazılmaz',
  );

  for (const cb of [...o.veriCbs]) cb({ epic: '24', parca: 'ilk çıktı' });
  await bekle(
    () => o.yazlar.some((c) => String(c.epic) === '24' && String(c.veri).includes('epic 24 yorum: devam kararı')),
    'Senaryo 4: karar ilk veri parçasından sonra yazılmadı',
  );
  const kararYaz = o.yazlar.filter((c) => String(c.epic) === '24' && String(c.veri).includes('devam kararı'));
  assert.equal(kararYaz.length, 1, 'Senaryo 4: karar bir kez yazılır');
  assert.equal(kararYaz[0].veri, 'epic 24 yorum: devam kararı\r', 'Senaryo 4: yazılan veri karar satırıdır');

  await bekle(
    () => kararIletimleri(o).some((c) => Number(c.govde.ts) === 3001),
    'Senaryo 4: iletilen karar işaretlenmedi',
  );

  for (const cb of [...o.veriCbs]) cb({ epic: '24', parca: 'ikinci çıktı' });
  await uyu(50);
  assert.equal(
    o.yazlar.filter((c) => String(c.epic) === '24' && String(c.veri).includes('devam kararı')).length,
    1,
    'Senaryo 4: karar yalnız bir kez yazılır',
  );
}

// ---------------------------------------------------------------------------
// Senaryo 5: iki Epic'ten yalnız kararı bekleyende "Karar bekliyor" rozeti
// ---------------------------------------------------------------------------
{
  // Senaryo 5
  const durum = {
    plan: {
      ayarlar: {},
      kategoriler: [
        { no: '22', ad: 'Epic 22 — Bekleyen', durum: 'gelistirme', adimlar: [] },
        { no: '23', ad: 'Epic 23 — İletilen', durum: 'gelistirme', adimlar: [] },
      ],
    },
    epikler: [
      {
        no: '22',
        ad: 'Epic 22 — Bekleyen',
        statu: 'gelistirme',
        karar: { ts: 1, epic: '22', tur: 'yorum', metin: 'bekleyen karar', iletildi: false },
        alindi: false,
        kararlar: [{ ts: 1, epic: '22', tur: 'yorum', metin: 'bekleyen karar', iletildi: false }],
      },
      {
        no: '23',
        ad: 'Epic 23 — İletilen',
        statu: 'gelistirme',
        karar: { ts: 2, epic: '23', tur: 'yorum', metin: 'iletilen karar', iletildi: true },
        alindi: true,
        kararlar: [{ ts: 2, epic: '23', tur: 'yorum', metin: 'iletilen karar', iletildi: true }],
      },
    ],
  };

  const liste = epicListesi(durum);
  const bekleyen = liste.find((e) => String(e.no) === '22');
  const iletilen = liste.find((e) => String(e.no) === '23');
  assert.equal(bekleyen?.kararBekliyor, true, 'Senaryo 5: kararı bekleyen Epic kararBekliyor taşır');
  assert.equal(iletilen?.kararBekliyor, false, 'Senaryo 5: kararı iletilmiş Epic kararBekliyor taşımaz');

  const html = epicListeHtml(liste, null);
  const parcalar = html.split('<li');
  const p22 = parcalar.find((p) => p.includes('data-epic="22"'));
  const p23 = parcalar.find((p) => p.includes('data-epic="23"'));
  assert.ok(p22 && p22.includes('Karar bekliyor'), 'Senaryo 5: bekleyen Epic öğesinde Karar bekliyor rozeti var');
  assert.ok(p23 && !p23.includes('Karar bekliyor'), 'Senaryo 5: iletilen Epic öğesinde Karar bekliyor rozeti yok');
  assert.equal((html.match(/Karar bekliyor/g) ?? []).length, 1, 'Senaryo 5: listede yalnız bir Karar bekliyor rozeti var');
}

console.log('epic-karar-iletim ok');
