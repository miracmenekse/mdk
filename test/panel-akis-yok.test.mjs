// Kapı (adım 269): web panelinden Akış sekmesi ve karar şeridi kalkar.
// Senaryo 1: panel açılır; sekmeler yalnız Depo, Modeller, Araştırma ve Personalar; Akış sekmesi ve karar şeridi yok; ilk açılış Depo.
// Senaryo 2: eski bir #akis bağlantısı açılır; panel yüklenir, Depo sekmesine düşer, hata vermez.
// Senaryo 3: uygulama açık; Pano ve Epic ekranları çalışır, API'ler aynı kalır; Akış'tan kalkanların karşılığı uygulamada var.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { kpiHtml } from '../panel/ciz.mjs';
import { baslat } from '../panel/sunucu.mjs';

const BEKLENEN_SEKMELER = ['depo', 'modeller', 'arastirma', 'persona'];

// Yayınlanan index.html'den gerçek SEKMELER dizisini çalıştırarak alır.
function diziDegeri(kaynak, ad) {
  const m = kaynak.match(new RegExp(`(?:const|let|var)\\s+${ad}\\s*=\\s*(\\[[^\\]]*\\])\\s*;`));
  assert.ok(m, `index.html: ${ad} dizisi bulunmalı`);
  const ctx = createContext({});
  runInContext(`globalThis.sonuc = ${m[1]};`, ctx);
  return ctx.sonuc;
}

// Bir işlevin kaynak metnini süslü parantez eşleyerek çıkarır (işlevi olduğu gibi çalıştırmak için).
function islevKaynagi(kaynak, ad) {
  const bas = kaynak.indexOf(`function ${ad}(`);
  assert.ok(bas >= 0, `index.html: ${ad} işlevi bulunmalı`);
  const ac = kaynak.indexOf('{', bas);
  let derinlik = 0;
  for (let i = ac; i < kaynak.length; i++) {
    if (kaynak[i] === '{') derinlik++;
    else if (kaynak[i] === '}' && --derinlik === 0) return kaynak.slice(bas, i + 1);
  }
  assert.fail(`index.html: ${ad} gövdesi kapanmadı`);
}

// ciz() ilk veride açılış sekmesini atar. Bu atama varsa gerçek ifadeyi git deposu olmayan
// dizin (depo.var=false) için çalıştırır; atama kalmadıysa null (varsayılan) döner.
function acilisDegeri(kaynak) {
  const atamalar = [...kaynak.matchAll(/acilisSekmesi\s*=(?!=)\s*([^;]+);/g)]
    .map((m) => m[1].trim())
    .filter((e) => e !== 'null');
  if (!atamalar.length) return null;
  const ctx = createContext({ d: { depo: { var: false } } });
  try {
    runInContext(`globalThis.sonuc = (${atamalar.at(-1)});`, ctx);
    return ctx.sonuc;
  } catch {
    return null;
  }
}

// Sayfadaki gerçek `sekmeSec` işlevini sahte DOM'da çalıştırır: hangi sekmenin göründüğünü ve
// aria-selected değerlerini döndürür.
function sekmeSecCalistir(sayfa, { hash, acilis }) {
  const sekmeler = diziDegeri(sayfa, 'SEKMELER');
  const gizli = {};
  const secili = {};
  const dugmeler = [...new Set([...sekmeler, 'akis'])].map((k) => ({
    dataset: { sekme: k },
    setAttribute: (ad, deger) => { secili[k] = deger; },
  }));
  const belge = {
    querySelectorAll: () => dugmeler,
    getElementById: (id) => (gizli[id] ??= { hidden: false }),
  };
  const ctx = createContext({ location: { hash }, document: belge, SEKMELER: sekmeler, acilisSekmesi: acilis });
  runInContext(islevKaynagi(sayfa, 'sekmeSec'), ctx);
  runInContext('sekmeSec();', ctx);
  // vm bağlamında üretilen dizileri ana bağlama kopyala (deepEqual prototip karşılaştırır)
  const gorunen = [...sekmeler].filter((k) => gizli['sekme-' + k]?.hidden === false);
  return { sekmeler: [...sekmeler], gorunen, secili };
}

const d = mkdtempSync(join(tmpdir(), 'panel-akis-yok-'));
writeFileSync(join(d, 'PLAN.md'), [
  'Yürütücü: opencode',
  'Modeller: a/x',
  '',
  '## Epic 1 — Deneme',
  '- Durum: gelistirme',
  '',
  '- [ ] 1. İş',
  '  - Kabul: Verilen a, olunca b, beklenen c',
  '  - Kapı: `true`',
  '',
].join('\n'));
mkdirSync(join(d, 'epic', '1'), { recursive: true });
writeFileSync(join(d, 'epic', '1', 'is.md'), '# Deneme işi\n\nİçerik.\n');

let sunucu;
try {
  sunucu = await baslat(d, 0);
  const kok = `http://127.0.0.1:${sunucu.port}`;

  // Senaryo 1: sekmeler yalnız Depo, Modeller, Araştırma, Personalar; Akış ve karar şeridi yok; ilk açılış Depo
  {
    const cevap = await fetch(`${kok}/`);
    assert.equal(cevap.status, 200, 'panel / 200 dönmeli');
    assert.match(cevap.headers.get('content-type') ?? '', /text\/html/, 'panel HTML olmalı');
    const sayfa = await cevap.text();

    // kpiHtml Akış kartı üretmez; sekmeler tam olarak beklenen dört karttır
    const snap = {
      plan: { kategoriler: [{ ad: 'K', adimlar: [{ no: 1, bitti: true }, { no: 2, bitti: false }] }] },
      gecmis: [],
      modeller: [{ model: 'a/x' }],
      depo: { var: true, yerel: { ileri: 3, degisik: [] } },
    };
    const kh = kpiHtml(snap, { adaylar: [] }, null);
    assert.ok(!/data-sekme="akis"/.test(kh), 'kpiHtml Akış/Geliştirme kartı üretmemeli');
    const kartlar = [...kh.matchAll(/data-sekme="([^"]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(kartlar, [...BEKLENEN_SEKMELER].sort(), 'KPI sekmeleri yalnız Depo/Modeller/Araştırma/Persona');

    // yayınlanan sayfada Akış paneli, karar şeridi ve Akış'a özgü çizim çağrıları yok
    assert.ok(!sayfa.includes('id="sekme-akis"'), 'index.html: #sekme-akis kalkmalı');
    assert.ok(!sayfa.includes('id="karar-seridi"'), 'index.html: #karar-seridi kalkmalı');
    for (const id of ['simdi', 'yapilacaklar', 'kategoriler'])
      assert.ok(!sayfa.includes(`id="${id}"`), `index.html: Akış'a özgü #${id} kalkmalı`);
    assert.ok(!/gelistirmeHtml\s*\(/.test(sayfa), 'index.html: gelistirmeHtml çağrısı kalkmalı');
    assert.ok(!/kararSeridiHtml\s*\(/.test(sayfa), 'index.html: kararSeridiHtml çağrısı kalkmalı');

    // SEKMELER ve ilk açılış: yalnız beklenen sekmeler, varsayılan Depo
    const acilis = acilisDegeri(sayfa);
    const ilk = sekmeSecCalistir(sayfa, { hash: '', acilis });
    assert.deepEqual([...ilk.sekmeler].sort(), [...BEKLENEN_SEKMELER].sort(), 'SEKMELER yalnız Depo/Modeller/Araştırma/Persona');
    assert.deepEqual(ilk.gorunen, ['depo'], 'panel ilk açılışta Depo sekmesini göstermeli');
    assert.equal(ilk.secili.depo, 'true', 'Depo sekmesi aria-selected olmalı');
  }

  // Senaryo 2: eski #akis bağlantısı hata vermez, Depo sekmesine düşer
  {
    const sayfa = await (await fetch(`${kok}/`)).text();
    const acilis = acilisDegeri(sayfa);
    let sonuc;
    assert.doesNotThrow(() => { sonuc = sekmeSecCalistir(sayfa, { hash: 'akis', acilis }); }, 'eski #akis hataya düşmemeli');
    assert.deepEqual(sonuc.gorunen, ['depo'], 'eski #akis bağlantısı Depo sekmesine düşmeli');
    assert.notEqual(sonuc.secili.akis, 'true', 'Akış sekmesi seçilmemeli');
  }

  // Senaryo 3: API'ler aynı; Akış'tan kalkanların karşılığı Pano ve Epic ekranında
  {
    const rDurum = await fetch(`${kok}/api/durum`);
    assert.equal(rDurum.status, 200, '/api/durum 200 dönmeli');
    const durum = await rDurum.json();
    assert.ok(Array.isArray(durum.plan?.kategoriler), '/api/durum plan.kategoriler içermeli');

    const rIs = await fetch(`${kok}/api/epic-is?no=1`);
    assert.equal(rIs.status, 200, '/api/epic-is 200 dönmeli');
    const is = await rIs.json();
    assert.equal(is.no, '1', '/api/epic-is no alanını korumalı');
    assert.match(is.is ?? '', /Deneme işi/, '/api/epic-is iş dosyasını döndürmeli');
    assert.equal((await fetch(`${kok}/api/epic-is?no=x`)).status, 400, 'geçersiz no reddedilmeli');
    const yok = await fetch(`${kok}/api/epic-is?no=7`);
    assert.equal(yok.status, 200, 'olmayan iş dosyası 200 dönmeli');
    assert.equal((await yok.json()).is, null, 'olmayan iş dosyası null dönmeli');

    // Epic listesi ve yapılacaklar Pano'da
    const { epicListesi, epicAyrinti, epicKararHtml, epicListeHtml, epicSagHtml } = await import('../uygulama/ekran/epic.mjs');
    const { panoVerisi, panoKartlarHtml, istekGonder } = await import('../uygulama/ekran/pano.mjs');
    const liste = epicListesi(durum);
    assert.deepEqual(liste.map((e) => String(e.no)), ['1'], 'Pano/Epic: Epic listesi duruyor');
    assert.match(epicListeHtml(liste), /Epic 1/, 'Epic listesi çiziliyor');
    const pv = panoVerisi(durum);
    assert.equal(pv.onayBekleyen.length, 1, 'Pano: onay bekleyen (yapılacak) iş duruyor');
    assert.match(panoKartlarHtml(pv), /Onay bekleyenler/, 'Pano yapılacakları gösteriyor');
    // Pano'daki istek kutusu yapılacağı ekleyip Epic'e çevirir (yapılacaklar akışı korunur)
    const cagrilar = [];
    const api = async (yol, govde) => {
      cagrilar.push([yol, govde]);
      if (yol === '/api/yapilacak') return { tamam: true, liste: [{ id: 1, baslik: govde.baslik }] };
      if (yol === '/api/yapilacak-epic') return { tamam: true, epic: 1 };
      throw new Error('beklenmeyen yol ' + yol);
    };
    assert.equal((await istekGonder('Yeni iş', api)).tamam, true, 'Pano isteği kabul ediliyor');
    assert.deepEqual(cagrilar.map((c) => c[0]), ['/api/yapilacak', '/api/yapilacak-epic'], 'Pano yapılacak ekleyip Epic\'e çeviriyor');

    // "şu an" Epic ekranının canlı satırında
    const kosu = { simdi: { adim: 1, model: 'a/x', deneme: 1, durum: 'calisiyor' } };
    const sag = epicSagHtml(epicAyrinti(durum, '1'), false, kosu, null, '');
    assert.match(sag, /koşuyor/, 'Epic ekranı canlı koşu satırını gösteriyor');
    assert.match(sag, /a\/x/, 'canlı satır modeli gösteriyor');

    // Epic kararları, etki ve Figma Epic ekranında
    const karar = epicKararHtml(
      { no: '1', ad: 'Epic 1 — Deneme', durum: 'analiz', etki: 'etki/1.html', figma: 'https://www.figma.com/design/x' },
      null,
    );
    assert.match(karar, /Etki krokisi/, 'Epic ekranı etki krokisini gösteriyor');
    assert.match(karar, /Figma'da aç/, 'Epic ekranı Figma bağlantısını gösteriyor');
    assert.match(karar, /data-epic-karar="onay"/, 'Epic ekranı onay kararını gösteriyor');
    assert.match(karar, /data-epic-karar="red"/, 'Epic ekranı ret kararını gösteriyor');
  }

  console.log('panel-akis-yok.test ok');
} finally {
  await sunucu?.kapat();
}
