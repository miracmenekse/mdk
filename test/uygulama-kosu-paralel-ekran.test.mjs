// Kapı: story 290 — Ekran: aynı anda koşan story'ler ve birleştirmeyi bekleyenler görünür.
// Kullanım: node test/uygulama-kosu-paralel-ekran.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { depo, commit } from './yardim.mjs';
import { snapshot } from '../panel/durum.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { storyHtml, epicSagHtml } from '../uygulama/ekran/epic.mjs';
import { cubukVerisi } from '../uygulama/ekran/durum-cubugu.mjs';

const storyKart = (no, ek = {}) => ({
  no,
  baslik: `İş ${no}`,
  bitti: false,
  onayli: true,
  senaryolar: ['Verilen a, olunca b, beklenen c'],
  ...ek,
});

// Senaryo 1: Aynı anda koşan her story'nin kartında "koşuyor" ve kendi modeli, denemesi görünür
test('aynı anda koşan her story kartında koşuyor, kendi modeli ve denemesi görünür', () => {
  const kosu = {
    calisanlar: [287, 288],
    simdiler: [
      { adim: 287, model: 'm1', deneme: 1, durum: 'kosuyor' },
      { adim: 288, model: 'm2', deneme: 1, durum: 'kosuyor' },
    ],
  };

  const h287 = storyHtml(storyKart(287), kosu);
  assert.match(h287, /class="kosu-canli"/, '287 kartında canlı satır olmalı');
  assert.match(h287, /koşuyor/, '287 kartında koşuyor yazmalı');
  assert.ok(h287.includes('m1'), '287 kartında kendi modeli m1 görünmeli');
  assert.ok(!h287.includes('m2'), '287 kartına 288 modeli m2 karışmamalı');
  assert.match(h287, /deneme 1\/2/, '287 kartında kendi denemesi görünmeli');
  assert.match(h287, /data-kostur="287"[^>]*loading/, 'koşan 287 düğmesi loading olmalı');

  const h288 = storyHtml(storyKart(288), kosu);
  assert.match(h288, /class="kosu-canli"/, '288 kartında canlı satır olmalı');
  assert.match(h288, /koşuyor/, '288 kartında koşuyor yazmalı');
  assert.ok(h288.includes('m2'), '288 kartında kendi modeli m2 görünmeli');
  assert.ok(!h288.includes('m1'), '288 kartına 287 modeli m1 karışmamalı');
  assert.match(h288, /deneme 1\/2/, '288 kartında kendi denemesi görünmeli');
  assert.match(h288, /data-kostur="288"[^>]*loading/, 'koşan 288 düğmesi loading olmalı');

  // Farklı deneme sayıları, açıklama, metin/sayı adım eşleşmesi ve koşmayan story'lerin etkilenmemesi
  const kosuAyrintili = {
    calisanlar: ['287', '288'],
    simdi: { adim: 287, model: 'yaniltici-tekil', deneme: 1, durum: 'kosuyor' },
    simdiler: [
      { adim: '287', model: 'model-alfa', deneme: 1, durum: 'kosuyor', aciklama: 'Kapı koşuyor' },
      { adim: 288, model: 'model-beta', deneme: 2, durum: 'kosuyor', aciklama: 'Düzeltme' },
      { adim: 289, model: 'model-bitti', deneme: 1, durum: 'gecti' },
    ],
  };

  const a287 = storyHtml(storyKart(287), kosuAyrintili);
  assert.ok(a287.includes('model-alfa'), 'önce simdiler içindeki kendi kaydına bakmalı');
  assert.ok(!a287.includes('yaniltici-tekil'), 'simdiler kaydı varken eski simdi ezmemeli');
  assert.match(a287, /deneme 1\/2/, '287 deneme 1/2 göstermeli');
  assert.ok(a287.includes('Kapı koşuyor'), '287 açıklaması görünmeli');

  const a288 = storyHtml(storyKart(288), kosuAyrintili);
  assert.ok(a288.includes('model-beta'), '288 kendi modelini göstermeli');
  assert.match(a288, /deneme 2\/2/, '288 kendi denemesi 2/2 göstermeli');
  assert.ok(a288.includes('Düzeltme'), '288 açıklaması görünmeli');

  const a289 = storyHtml(storyKart(289), kosuAyrintili);
  assert.doesNotMatch(a289, /kosu-canli/, 'durumu gecti olan ve çalışmayan 289 canlı görünmemeli');
  assert.doesNotMatch(a289, /loading/, 'çalışmayan 289 düğmesi loading olmamalı');

  const a290 = storyHtml(storyKart(290), kosuAyrintili);
  assert.doesNotMatch(a290, /kosu-canli/, 'koşmayan 290 canlı görünmemeli');

  const sag = epicSagHtml(
    { no: '30', ad: 'Epic 30 — Paralel', durum: 'gelistirme', adimlar: [storyKart(287), storyKart(288), storyKart(289)] },
    false,
    kosuAyrintili,
    { storyler: {} },
  );
  assert.equal((sag.match(/class="kosu-canli"/g) || []).length, 2, 'sağ bölmede tam iki canlı satır olmalı');
  assert.ok(sag.includes('model-alfa') && sag.includes('model-beta'), 'her iki model sağ bölmede görünmeli');
});

// Senaryo 1: simdiler kaydı yoksa eski simdi alanına düşer
test('simdiler içinde story kaydı yoksa eski simdi alanına düşer', () => {
  const kosuEski = {
    calisan: 287,
    simdi: { adim: 287, model: 'yedek-model', deneme: 2, durum: 'kosuyor', aciklama: 'Tekil koşu' },
  };
  const hEski = storyHtml(storyKart(287), kosuEski);
  assert.match(hEski, /koşuyor/, 'eski simdi ile koşuyor görünmeli');
  assert.ok(hEski.includes('yedek-model'), 'eski simdi modeli görünmeli');
  assert.match(hEski, /deneme 2\/2/, 'eski simdi denemesi görünmeli');
  assert.doesNotMatch(storyHtml(storyKart(288), kosuEski), /kosu-canli/, 'başka story canlı görünmemeli');

  const kosuTekil = {
    calisanlar: [287],
    simdiler: [],
    simdi: { adim: 287, model: 'tekil-isci', deneme: 1, durum: 'kosuyor' },
  };
  const hTekil = storyHtml(storyKart(287), kosuTekil);
  assert.match(hTekil, /koşuyor/, 'simdiler boşken kendi kaydı yoksa simdi alanına düşmeli');
  assert.ok(hTekil.includes('tekil-isci'), 'tekil simdi modeli görünmeli');
  assert.match(hTekil, /deneme 1\/2/, 'tekil simdi denemesi görünmeli');
});

// Senaryo 1: panel/durum.mjs ve /api/durum .mdk-log/durum/*.json dosyalarından simdiler üretir
test('panel/durum.mjs ve /api/durum .mdk-log/durum/*.json dosyalarını simdiler olarak okur ve bozuk dosyayı atlar', async () => {
  const R = depo({
    'PLAN.md': 'Kurallar (tüm adımlar için):\n- x\n\n## Epic 1 — Paralel\n- [ ] 5. İş beş\n  - Kapı: `node -e 0`\n- [ ] 6. İş altı\n  - Kapı: `node -e 0`\n',
  });
  commit(R, 'ilk');

  try {
    // .mdk-log/durum dizini henüz yokken boş dizi dönmeli
    const bosGoruntu = snapshot(R);
    assert.ok(Array.isArray(bosGoruntu.simdiler), 'dizin yokken simdiler dizi olmalı');
    assert.equal(bosGoruntu.simdiler.length, 0, 'dizin yokken simdiler boş olmalı');

    const durumDizini = join(R, '.mdk-log', 'durum');
    mkdirSync(durumDizini, { recursive: true });
    writeFileSync(join(durumDizini, '5.json'), JSON.stringify({ adim: 5, model: 'isci-m5', deneme: 1, durum: 'kosuyor' }));
    writeFileSync(join(durumDizini, '6.json'), JSON.stringify({ adim: 6, model: 'isci-m6', deneme: 2, durum: 'kosuyor' }));
    writeFileSync(join(durumDizini, 'bozuk.json'), '{ bozuk json');
    writeFileSync(join(durumDizini, 'not.txt'), 'json degil');
    writeFileSync(join(R, 'durum.json'), JSON.stringify({ adim: 99, model: 'kok-model', deneme: 1, durum: 'kosuyor' }));

    const goruntu = snapshot(R);
    assert.ok(Array.isArray(goruntu.simdiler), 'simdiler dizi olmalı');
    assert.equal(goruntu.simdiler.length, 2, 'bozuk json ve json olmayan dosya atlanmalı');
    const kayit5 = goruntu.simdiler.find((x) => x?.adim === 5);
    const kayit6 = goruntu.simdiler.find((x) => x?.adim === 6);
    assert.ok(kayit5, 'simdiler içinde adim: 5 bulunmalı');
    assert.equal(kayit5.model, 'isci-m5', 'adim 5 modeli korunmalı');
    assert.ok(kayit6, 'simdiler içinde adim: 6 bulunmalı');
    assert.equal(kayit6.deneme, 2, 'adim 6 denemesi korunmalı');
    assert.equal(goruntu.simdi?.adim, 99, 'durum.json okuması da korunmalı');

    const sunucu = await baslat(R, 0);
    try {
      const yanit = await fetch(`http://127.0.0.1:${sunucu.port}/api/durum`);
      assert.equal(yanit.status, 200, '/api/durum 200 dönmeli');
      const apiDurum = await yanit.json();
      assert.ok(Array.isArray(apiDurum.simdiler), '/api/durum simdiler dizisi vermeli');
      assert.ok(apiDurum.simdiler.some((x) => x?.adim === 5), '/api/durum simdiler içinde adim: 5 olmalı');

      const kosuApi = { calisanlar: [5, 6], simdiler: apiDurum.simdiler };
      const kart5 = storyHtml(storyKart(5), kosuApi);
      const kart6 = storyHtml(storyKart(6), kosuApi);
      assert.ok(kart5.includes('isci-m5') && /deneme 1\/2/.test(kart5), 'API verisiyle 5 kartında model ve deneme görünmeli');
      assert.ok(kart6.includes('isci-m6') && /deneme 2\/2/.test(kart6), 'API verisiyle 6 kartında model ve deneme görünmeli');
    } finally {
      await sunucu.kapat();
    }
  } finally {
    rmSync(dirname(R), { recursive: true, force: true });
  }
});

// Senaryo 2: durum çubuğu kaç story'nin koştuğunu ve kaçının birleştirmeyi beklediğini söyler
test('durum çubuğu koşan story sayısını ve birleştirmeyi bekleyen story sayısını gösterir', () => {
  const parcalar = cubukVerisi(null, null, null, { calisanlar: [1, 2], son: { 3: { kod: 10 } } });
  const kosan = parcalar.find((p) => p.metin === '2 story koşuyor');
  assert.ok(kosan, '2 story koşuyor parçası bulunmalı: ' + JSON.stringify(parcalar));
  assert.equal(kosan.tur, 'normal', 'koşan story parçası normal türünde olmalı');

  const hazir = parcalar.find((p) => p.metin === '1 story birleştirmeye hazır');
  assert.ok(hazir, '1 story birleştirmeye hazır parçası bulunmalı: ' + JSON.stringify(parcalar));
  assert.equal(hazir.tur, 'uyari', 'birleştirmeye hazır parçası uyari türünde olmalı');

  // Farklı sayılar ve kod !== 10 olan sonuçların sayılmaması
  const coklu = cubukVerisi(
    { abonelikler: [] },
    { hazir: true },
    { surum: 'main', yayimlanmamis: [] },
    {
      calisanlar: [287, 288, 289],
      son: { 10: { kod: 10 }, 11: { kod: 0 }, 12: { kod: 10 }, 13: { kod: 1 }, 14: null },
    },
  );
  assert.deepEqual(
    coklu.find((p) => /story koşuyor/.test(p.metin)),
    { metin: '3 story koşuyor', tur: 'normal' },
    '3 çalışan story normal parça olarak eklenmeli',
  );
  assert.deepEqual(
    coklu.find((p) => /birleştirmeye hazır/.test(p.metin)),
    { metin: '2 story birleştirmeye hazır', tur: 'uyari' },
    'yalnız kod 10 olan 2 story birleştirmeye hazır sayılmalı',
  );

  // Sınır: tek story koşarken (> 1 değil) ve kod 10 yokken eklenmez
  const tekCalisan = cubukVerisi(null, null, null, { calisanlar: [1], son: { 3: { kod: 0 }, 4: { kod: 2 } } });
  assert.ok(!tekCalisan.some((p) => /story koşuyor/.test(p.metin)), 'yalnız 1 story koşarken N story koşuyor eklenmemeli');
  assert.ok(!tekCalisan.some((p) => /birleştirmeye hazır/.test(p.metin)), 'kod 10 yoksa birleştirmeye hazır eklenmemeli');

  // Hata / boş sınır durumları
  const bosKosu = cubukVerisi(null, null, null, { calisanlar: [], son: {} });
  assert.ok(!bosKosu.some((p) => /story koşuyor|birleştirmeye hazır/.test(p.metin)), 'boş koşuda parça eklenmemeli');
  assert.doesNotThrow(() => cubukVerisi(null, null, null, { calisanlar: null, son: null }));
});
