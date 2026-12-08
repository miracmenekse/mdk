// Kapı (adım 347): Epic ekranında dokuz aşamalı şerit ve plan kartları.
// Kullanım: node test/uygulama-plan-gorunum.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK } from './yardim.mjs';
import { asamaSeridiHtml, planKartlariHtml, tartismaHtml } from '../uygulama/ekran/plan-gorunum.mjs';

const STIL = join(KOK, 'uygulama/ekran/stil.css');
const ASAMALAR = ['İş', 'Araştırma', 'Tartışma', 'Senaryolar', 'UX etkisi', "Story'ler", 'Onay', 'Koşu', 'Sonuç'];

const liler = (h) => [...String(h).matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map((m) => m[0]);
const kartlar = (h) => [...String(h).matchAll(/<wa-card\b[^>]*>[\s\S]*?<\/wa-card>/g)].map((m) => m[0]);
const duz = (h) => String(h).replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const bosYapi = (ek = {}) => ({ baglam: '', hazirCozum: '', senaryolar: [], storyler: [], uyarilar: [], ...ek });
const senaryoParcala = (s) => {
  const m = /^\s*Verilen\s+(.+?)\s*,?\s*olunca\s+(.+?)\s*,?\s*beklenen\s+(.+?)\s*$/i.exec(s);
  return m ? { verilen: m[1].trim(), olunca: m[2].trim(), beklenen: m[3].trim() } : { metin: s };
};

// Senaryo 1: taslak yapısı var ve onay yok → sağ bölmenin üstünde dokuz aşamalı şerit; Onay "bekliyor"
{
  const h = asamaSeridiHtml(
    { no: 73, ad: 'Plan görünümü', onay: false, durum: 'analiz' },
    bosYapi({ senaryolar: ['Verilen taslak var, olunca Epic açılır, beklenen şerit görünür'] }),
  );
  const adimlar = liler(h);
  assert.equal(adimlar.length, 9, 'Senaryo 1: şerit dokuz aşamalı olmalı\n' + h);
  for (const ad of ASAMALAR) assert.ok(duz(h).includes(ad), `Senaryo 1: "${ad}" aşaması görünmeli`);
  const onay = adimlar.find((li) => duz(li).includes('Onay'));
  assert.ok(onay, 'Senaryo 1: Onay aşaması olmalı');
  assert.match(onay, /class="[^"]*\bbekliyor\b/, 'Senaryo 1: Onay "bekliyor" sınıfıyla işaretlenmeli');
  assert.ok(duz(onay).includes('bekliyor'), 'Senaryo 1: Onay "bekliyor" yazmalı');
}

// Senaryo 2: taslakta 3 senaryo → her biri Verilen / olunca / beklenen satırlı ayrı kart
{
  const senaryolar = [
    'Verilen taslak var, olunca Epic açılır, beklenen şerit görünür',
    'Verilen taslakta üç senaryo var, olunca bakılır, beklenen ayrı kartlar görünür',
    'Verilen story Kapı var, olunca açılır, beklenen komut görünür',
  ];
  const h = planKartlariHtml(bosYapi({ senaryolar }));
  const senaryoKartlari = kartlar(h).filter((k) => /Verilen/.test(duz(k)) && /olunca/.test(duz(k)) && /beklenen/.test(duz(k)));
  assert.equal(senaryoKartlari.length, 3, 'Senaryo 2: üç ayrı senaryo kartı olmalı\n' + h);
  senaryolar.forEach((s, i) => {
    const p = senaryoParcala(s);
    const k = duz(senaryoKartlari[i]);
    assert.ok(k.includes('Verilen') && k.includes('olunca') && k.includes('beklenen'), `Senaryo 2: ${i + 1}. kart Verilen / olunca / beklenen satırlı`);
    assert.ok(k.includes(p.verilen), `Senaryo 2: ${i + 1}. kart Verilen metni`);
    assert.ok(k.includes(p.olunca), `Senaryo 2: ${i + 1}. kart olunca metni`);
    assert.ok(k.includes(p.beklenen), `Senaryo 2: ${i + 1}. kart beklenen metni`);
  });
}

// Senaryo 3: story'nin Kapı'sı var → story kartındaki "teknik ayrıntı" açılır; kapı komutu ve Ne yolları görünür
{
  const kapi = 'node test/uygulama-plan-gorunum.test.mjs';
  const ne = ['uygulama/ekran/plan-gorunum.mjs', 'uygulama/ekran/stil.css'];
  const story = {
    no: 347,
    baslik: 'Plan görünümü',
    kabul: [{ verilen: 'taslak var', olunca: 'Epic açılır', beklenen: 'kartlar görünür' }],
    ne: '`uygulama/ekran/plan-gorunum.mjs`, `uygulama/ekran/stil.css`',
    kapi: '`node test/uygulama-plan-gorunum.test.mjs`',
  };
  const h = planKartlariHtml(bosYapi({
    senaryolar: ['Verilen taslak var, olunca Epic açılır, beklenen kartlar görünür'],
    storyler: [story],
  }));
  const kart = kartlar(h).find((k) => duz(k).includes('Plan görünümü'));
  assert.ok(kart, 'Senaryo 3: story kartı olmalı\n' + h);
  assert.match(duz(kart), /teknik ayrıntı/i, 'Senaryo 3: "teknik ayrıntı" açılır bölümü olmalı');
  const detay = /<wa-details\b[^>]*>[\s\S]*?<\/wa-details>/.exec(kart)?.[0] ?? '';
  assert.ok(detay, 'Senaryo 3: wa-details açılır bölümü olmalı');
  assert.match(duz(detay), /teknik ayrıntı/i, 'Senaryo 3: wa-details özeti "teknik ayrıntı" olmalı');
  assert.ok(duz(detay).includes(kapi), 'Senaryo 3: kapı komutu teknik ayrıntıda görünmeli');
  for (const yol of ne) assert.ok(duz(detay).includes(yol), `Senaryo 3: Ne yolu görünmeli: ${yol}`);
}

// Senaryo 4: yapıda uyarı var → uyarı kutusu story'lerin üstünde görünür
{
  const story = { no: 348, baslik: 'Kapısız story', kabul: [], ne: '`uygulama/ekran/epic.mjs`', kapi: null };
  const h = planKartlariHtml(bosYapi({ storyler: [story], uyarilar: ['story 348: Kapı eksik'] }));
  const uyariBas = h.search(/<[^>]+class="[^"]*uyari[^"]*"[^>]*>|<wa-callout\b[^>]*variant="warning"[^>]*>/);
  assert.ok(uyariBas >= 0, 'Senaryo 4: uyarı kutusu olmalı\n' + h);
  assert.ok(duz(h.slice(uyariBas)).includes('story 348: Kapı eksik'), 'Senaryo 4: uyarı metni görünmeli');
  const ilkKart = h.search(/<wa-card\b/);
  assert.ok(ilkKart >= 0, 'Senaryo 4: story kartı olmalı');
  assert.ok(uyariBas < ilkKart, 'Senaryo 4: uyarı kutusu story kartlarının üstünde olmalı');
}

// Senaryo 5: tartışma ve etki yok → o aşamalar "atlandı" diye soluk görünür
{
  const h = asamaSeridiHtml({ no: 73, onay: false }, bosYapi());
  const adimlar = liler(h);
  for (const ad of ['Tartışma', 'UX etkisi']) {
    const li = adimlar.find((x) => duz(x).includes(ad));
    assert.ok(li, `Senaryo 5: ${ad} aşaması olmalı`);
    assert.match(li, /class="[^"]*\batlandi\b/, `Senaryo 5: ${ad} "atlandi" sınıfıyla soluk olmalı`);
    assert.ok(duz(li).includes('atlandı'), `Senaryo 5: ${ad} "atlandı" yazmalı`);
  }
  assert.ok(!duz(tartismaHtml(null)).includes('persona-balon'), 'Senaryo 5: tartışma yokken balon çizilmez');
  const css = readFileSync(STIL, 'utf8');
  const kurallar = [...css.matchAll(/(?:^|\n)([^\n{}]*\.atlandi[^\n{}]*)\{([^}]*)\}/g)].map((m) => m[2]);
  assert.ok(kurallar.length > 0, 'Senaryo 5: .atlandi stili tanımlı olmalı');
  assert.ok(kurallar.some((k) => /var\(--soluk\)|opacity\s*:\s*(?:0?\.\d+|0)\b/.test(k)), 'Senaryo 5: .atlandi soluk görünmeli');
}

// Senaryo 6: açık ya da koyu tema → iki temada da okunur (sabit renk yok, tema jetonları)
{
  const yapi = bosYapi({
    baglam: 'Bağlam',
    hazirCozum: 'Hazır çözüm',
    senaryolar: ['Verilen taslak var, olunca Epic açılır, beklenen kartlar görünür'],
    storyler: [{
      no: 347,
      baslik: 'Plan görünümü',
      kabul: [{ verilen: 'taslak var', olunca: 'Epic açılır', beklenen: 'kartlar görünür' }],
      ne: '`uygulama/ekran/plan-gorunum.mjs`',
      kapi: '`node test/uygulama-plan-gorunum.test.mjs`',
    }],
    uyarilar: ['story 348: Kapı eksik'],
  });
  const tartisma = { personalar: [{ ad: 'Bekçi' }], turlar: [{ tur: 1, ad: 'Tur 1', mesajlar: [{ persona: 'Bekçi', metin: 'Plan okunur.' }] }] };
  const balon = tartismaHtml(tartisma);
  assert.ok(duz(balon).includes('persona-balon') && duz(balon).includes('Bekçi') && duz(balon).includes('Plan okunur.'), 'Senaryo 6: tartışma balonları çizilmeli');
  const h = asamaSeridiHtml({ no: 347, onay: false }, yapi) + planKartlariHtml(yapi) + balon;
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(h), 'Senaryo 6: görünüm sabit renk kullanmamalı');
  assert.match(h, /<wa-(card|badge|details|callout|button)\b/, 'Senaryo 6: tema duyarlı wa bileşenleri kullanılmalı');
  const css = readFileSync(STIL, 'utf8');
  assert.match(css, /\.wa-light\s*\{/, 'Senaryo 6: açık tema jetonları tanımlı');
  assert.match(css, /(?:^|\n):root,\s*\.wa-dark\s*\{/, 'Senaryo 6: koyu tema jetonları tanımlı');
  const siniflar = new Set();
  for (const m of h.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(/\s+/)) if (c) siniflar.add(c);
  let denetlenen = 0;
  for (const c of siniflar) {
    const kacik = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const kurallar = [...css.matchAll(new RegExp(`(?:^|\\n)([^\\n{}]*\\.${kacik}(?![\\w-])[^\\n{}]*)\\{([^}]*)\\}`, 'g'))].map((m) => m[2]);
    for (const k of kurallar) {
      denetlenen++;
      assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(k), `Senaryo 6: .${c} sabit renk kullanmamalı\n${k}`);
      for (const d of k.matchAll(/(?:^|;)\s*((?:background(?:-color)?)|color|(?:border(?:-[a-z]+)?))\s*:\s*([^;]+)/g)) {
        const deger = d[2].trim();
        if (/^(?:0|none|transparent|inherit|initial|unset)$/i.test(deger)) continue;
        assert.match(deger, /var\(--/, `Senaryo 6: .${c} ${d[1]} tema jetonu kullanmalı: ${deger}`);
      }
    }
  }
  assert.ok(denetlenen > 0, 'Senaryo 6: görünüm sınıfları tema jetonlarıyla biçimlenmeli');
}

console.log('uygulama-plan-gorunum.test ok');
