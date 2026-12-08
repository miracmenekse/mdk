// Kapı: PLAN adım 323 — izdüşüm: pano, Epic durumu, story işareti ve arşiv olaylardan yazılır.
// mdk-izdusum.mjs içe aktarılır; izdüşüm gerçek geçici projelerde çalıştırılarak sınanır.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { indirge, planDurumu } from '../mdk-fsm.mjs';
import { parse, epicDurum } from '../panel/plan.mjs';
import { ARSIV } from '../mdk-arsiv.mjs';
import { izdusumUygula } from '../mdk-izdusum.mjs';

const gecici = () => mkdtempSync(join(tmpdir(), 'mdk-izdusum-'));
const yaz = (kok, ad, icerik) => writeFileSync(join(kok, ad), icerik);
const olay = (tur, varlik, veri, anahtar) => ({ tur, varlik, veri, aktor: 'test', anahtar });

// Tamamlanan bir Epic'in olayları: açılış → story koşuyor → story geçti.
const tamamOlaylari = (epicNo, storyNo) => [
  olay('epic_acildi', 'epic', { no: epicNo, storyler: [storyNo], pano: null }, `epic_acildi:${epicNo}`),
  olay('story_basladi', 'story', { no: storyNo }, `story_basladi:${storyNo}`),
  olay('story_gecti', 'story', { no: storyNo }, `story_gecti:${storyNo}`),
];

// Değişen yollar mutlak ya da köke göreli olabilir; dosya adıyla eşleştir.
const dosyaYolu = (yollar, ad) =>
  Array.isArray(yollar) && yollar.some((y) => String(y).replace(/\\/g, '/').split('/').pop() === ad);

const epicBul = (plan, no) => parse(plan).kategoriler.find((k) => Number(k.no) === no);

// Projedeki tüm dosyaların baytlarını base64 olarak anlık görüntüle.
const anlikDosyalar = (kok) => {
  const m = {};
  for (const ad of readdirSync(kok)) {
    const tam = join(kok, ad);
    if (statSync(tam).isFile()) m[ad] = readFileSync(tam).toString('base64');
  }
  return m;
};

// Senaryo 1: Verilen Epic'in son story'si "geçti" olayı alır → PLAN'da [x], Epic tamamlandı, pano "bitti".
{
  const kok = gecici();
  yaz(kok, 'PLAN.md', `# PLAN

## Epic 1 — Birinci
- Durum: gelistirme
- [ ] 10. Birinci story
  - Kabul: birinci
  - Kapı: node test/a.test.mjs
- [ ] 11. İkinci story
  - Kabul: ikinci
  - Kapı: node test/b.test.mjs
`);
  yaz(kok, 'yapilacaklar.json', JSON.stringify([
    { id: 5, baslik: 'Epic 1 panosu', not: '', durum: 'bekliyor', epic: 1, ts: '2026-01-01T00:00:00.000Z' },
  ], null, 2));

  const durum = indirge([
    olay('epic_acildi', 'epic', { no: 1, storyler: [10, 11], pano: 5 }, 'epic_acildi:1'),
    olay('story_basladi', 'story', { no: 10 }, 'story_basladi:10'),
    olay('story_gecti', 'story', { no: 10 }, 'story_gecti:10'),
    olay('story_basladi', 'story', { no: 11 }, 'story_basladi:11'),
    olay('story_gecti', 'story', { no: 11 }, 'story_gecti:11'),
  ]);

  const yollar = await izdusumUygula(kok, durum);
  assert.ok(Array.isArray(yollar), 'izdüşüm değişen yollar dizisi dönmeli');

  const plan = readFileSync(join(kok, 'PLAN.md'), 'utf8');
  const epic = epicBul(plan, 1);
  assert.ok(epic, 'izdüşümden sonra Epic 1 PLAN.md içinde bulunmalı');
  const s10 = epic.adimlar.find((a) => a.no === 10);
  const s11 = epic.adimlar.find((a) => a.no === 11);
  assert.equal(s10?.bitti, true, 'son story geçti olayından sonra 10 numaralı story [x] olmalı');
  assert.equal(s11?.bitti, true, 'son story geçti olayından sonra 11 numaralı story [x] olmalı');
  assert.match(plan, /^- \[x\] 10\. /im, 'PLAN.md metninde 10 numaralı story [x] yazılmalı');
  assert.match(plan, /^- \[x\] 11\. /im, 'PLAN.md metninde 11 numaralı story [x] yazılmalı');
  assert.equal(epicDurum(epic), 'tamamlandi', 'tüm storyleri geçen Epic tamamlandı sayılmalı');

  const pano = JSON.parse(readFileSync(join(kok, 'yapilacaklar.json'), 'utf8'));
  assert.equal(pano.find((x) => x.id === 5)?.durum, 'bitti', 'Epic tamamlanınca panodaki madde bitti olmalı');

  assert.ok(dosyaYolu(yollar, 'PLAN.md'), 'değişen yollar PLAN.md içermeli');
  assert.ok(dosyaYolu(yollar, 'yapilacaklar.json'), 'değişen yollar yapilacaklar.json içermeli');
}

// Senaryo 2: Verilen Epic iç durumu "onay bekliyor" → PLAN'daki Durum bugünkü değerlerden biri olur, yeni değer yazılmaz.
{
  const kok = gecici();
  yaz(kok, 'PLAN.md', `# PLAN

## Epic 1 — Birinci
- Durum: analiz
- [ ] 10. Birinci story
  - Kabul: birinci
  - Kapı: node test/a.test.mjs
`);

  const durum = indirge([
    olay('epic_acildi', 'epic', { no: 1, storyler: [10], pano: null }, 'epic_acildi:1'),
  ]);
  durum.epicler[1].durum = 'onay_bekliyor';

  const yollar = await izdusumUygula(kok, durum);
  const plan = readFileSync(join(kok, 'PLAN.md'), 'utf8');
  const epic = epicBul(plan, 1);

  assert.ok(epic, 'izdüşümden sonra Epic 1 PLAN.md içinde bulunmalı');
  assert.ok(
    ['analiz', 'tasarim', 'gelistirme'].includes(epic.durum),
    `PLAN Durum bugünkü değerlerden biri olmalı, gelen: ${epic.durum}`,
  );
  assert.equal(epic.durum, planDurumu('onay_bekliyor'), 'onay bekleyen Epic bugünkü tasarim değerine yansımalı');
  assert.doesNotMatch(plan, /^\s*-\s+Durum:\s*onay/im, 'PLAN.md içine yeni bir Durum değeri (onay...) yazılmamalı');
  assert.ok(dosyaYolu(yollar, 'PLAN.md'), 'değişen yollar PLAN.md içermeli');
}

// Senaryo 3: Verilen tamamlanan Epic'ler arşiv eşiğini aşar (son 2 Epic hariç) → eski Epic'ler PLAN-gecmis.md'ye taşınır.
{
  const kok = gecici();
  yaz(kok, 'PLAN.md', `# PLAN

## Epic 1 — Bir
- Durum: gelistirme
- [x] 10. story bir

## Epic 2 — İki
- Durum: gelistirme
- [x] 11. story iki

## Epic 3 — Üç
- Durum: gelistirme
- [x] 12. story üç

## Epic 4 — Dört
- Durum: gelistirme
- [x] 13. story dört
`);

  const durum = indirge([
    ...tamamOlaylari(1, 10),
    ...tamamOlaylari(2, 11),
    ...tamamOlaylari(3, 12),
    ...tamamOlaylari(4, 13),
  ]);

  const yollar = await izdusumUygula(kok, durum);
  const plan = readFileSync(join(kok, 'PLAN.md'), 'utf8');
  const arsivYolu = join(kok, ARSIV);

  assert.ok(existsSync(arsivYolu), 'arşiv eşiği aşılınca PLAN-gecmis.md oluşmalı');
  const arsiv = readFileSync(arsivYolu, 'utf8');
  assert.ok(arsiv.includes('## Epic 1'), 'eski Epic 1 PLAN-gecmis.md içine taşınmalı');
  assert.ok(arsiv.includes('## Epic 2'), 'eski Epic 2 PLAN-gecmis.md içine taşınmalı');
  assert.ok(!plan.includes('## Epic 1'), 'taşınan Epic 1 PLAN.md içinde kalmamalı');
  assert.ok(!plan.includes('## Epic 2'), 'taşınan Epic 2 PLAN.md içinde kalmamalı');
  assert.ok(plan.includes('## Epic 3'), 'son 2 Epic ten Epic 3 PLAN.md içinde kalmalı');
  assert.ok(plan.includes('## Epic 4'), 'son 2 Epic ten Epic 4 PLAN.md içinde kalmalı');
  assert.ok(dosyaYolu(yollar, 'PLAN.md'), 'değişen yollar PLAN.md içermeli');
  assert.ok(dosyaYolu(yollar, ARSIV), 'değişen yollar PLAN-gecmis.md içermeli');
}

// Senaryo 4: Verilen izdüşüm ikinci kez yazılır → dosyalar karşılaştırılır, hiçbir bayt değişmez.
{
  const kok = gecici();
  yaz(kok, 'PLAN.md', `# PLAN

## Epic 1 — Birinci
- Durum: gelistirme
- [ ] 10. Birinci story
  - Kabul: birinci
  - Kapı: node test/a.test.mjs
`);
  yaz(kok, 'yapilacaklar.json', JSON.stringify([
    { id: 5, baslik: 'Epic 1 panosu', not: '', durum: 'bekliyor', epic: 1, ts: '2026-01-01T00:00:00.000Z' },
  ], null, 2));

  const olaylar = [
    olay('epic_acildi', 'epic', { no: 1, storyler: [10], pano: 5 }, 'epic_acildi:1'),
    olay('story_basladi', 'story', { no: 10 }, 'story_basladi:10'),
    olay('story_gecti', 'story', { no: 10 }, 'story_gecti:10'),
  ];

  const ilk = await izdusumUygula(kok, indirge(olaylar));
  assert.ok(Array.isArray(ilk) && ilk.length > 0, 'ilk izdüşümde en az bir dosya değişmeli');
  const once = anlikDosyalar(kok);

  const ikinci = await izdusumUygula(kok, indirge(olaylar));
  assert.ok(Array.isArray(ikinci), 'ikinci izdüşüm değişen yollar dizisi dönmeli');
  assert.equal(ikinci.length, 0, 'değişiklik yoksa ikinci izdüşüm boş dönmeli');
  assert.deepEqual(anlikDosyalar(kok), once, 'ikinci izdüşüm hiçbir baytı değiştirmemeli');
}

// Senaryo 5: Verilen projede yapilacaklar.json yok → izdüşüm yazılır, pano adımı sessizce atlanır.
{
  const kok = gecici();
  yaz(kok, 'PLAN.md', `# PLAN

## Epic 1 — Birinci
- Durum: gelistirme
- [ ] 10. Birinci story
  - Kabul: birinci
  - Kapı: node test/a.test.mjs
`);
  assert.equal(existsSync(join(kok, 'yapilacaklar.json')), false, 'başlangıçta yapilacaklar.json olmamalı');

  const durum = indirge([
    olay('epic_acildi', 'epic', { no: 1, storyler: [10], pano: 5 }, 'epic_acildi:1'),
    olay('story_basladi', 'story', { no: 10 }, 'story_basladi:10'),
    olay('story_gecti', 'story', { no: 10 }, 'story_gecti:10'),
  ]);

  const yollar = await izdusumUygula(kok, durum);
  const plan = readFileSync(join(kok, 'PLAN.md'), 'utf8');

  assert.match(plan, /^- \[x\] 10\. /im, 'pano dosyası olmasa da PLAN story [x] yazılmalı');
  assert.equal(
    existsSync(join(kok, 'yapilacaklar.json')),
    false,
    'yapilacaklar.json olmadığı için pano adımı sessizce atlanmalı, dosya oluşturulmamalı',
  );
  assert.ok(!dosyaYolu(yollar, 'yapilacaklar.json'), 'değişen yollarda yapilacaklar.json olmamalı');
  assert.ok(dosyaYolu(yollar, 'PLAN.md'), 'değişen yollar PLAN.md içermeli');
}

console.log('mdk-izdusum.test ok');
