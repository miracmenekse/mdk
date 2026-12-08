import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adimBlogu } from '../mdk-ortak.mjs';
import { storyDosyalari, baslatilabilir, paralelTavan } from '../mdk-bagimsiz.mjs';

// Senaryo 1
test('farklı dosyalara dokunan storyler aynı anda başlatılabilir ve satır aralıkları atılır', () => {
  const plan = [
    'Görev kod: m1, m2',
    '',
    '## Epic 1: Bağımsız adımlar',
    '- [ ] 287. Birinci bağımsız adım',
    '  - Ne: a.mjs:1-50 düzenle',
    '  - Kapı: `node test/a.test.mjs`',
    '- [ ] 288. İkinci bağımsız adım',
    '  - Ne: `b.mjs:10-20` güncelle',
    '  - Kapı: `node test/b.test.mjs`',
  ].join('\n');

  assert.deepEqual(storyDosyalari(adimBlogu(plan, 287)), {
    dosyalar: ['a.mjs', 'test/a.test.mjs'], // 334: kapı yolu da sayılır
    bagli: [],
    tekil: false,
  });
  assert.deepEqual(storyDosyalari(adimBlogu(plan, 288)), {
    dosyalar: ['b.mjs', 'test/b.test.mjs'],
    bagli: [],
    tekil: false,
  });

  assert.deepEqual(baslatilabilir(plan, [287, 288], [], 2), [287, 288]);
  assert.deepEqual(baslatilabilir(plan, [288], [287], 2), [288]);
  assert.deepEqual(baslatilabilir(plan, [], [287], 2), []);
});

// Senaryo 1
test('farklı dosyalara dokunsa bile Bağlı adımı sırada ya da koşuyorsa aynı anda başlatılmaz', () => {
  const plan = [
    'Görev kod: m1, m2, m3',
    '',
    '## Epic 1: Bağlı adımlar',
    '- [ ] 287. Temel adım',
    '  - Ne: a.mjs:1-50 yaz',
    '- [ ] 288. Bağlı adım',
    '  - Ne: `b.mjs:10-20` yaz',
    '  - Bağlı: 287',
    '- [ ] 289. Çoklu bağlı adım',
    '  - Ne: c.mjs:1-30 yaz',
    '  - Bağlı: 287, 288',
  ].join('\n');

  assert.deepEqual(storyDosyalari(adimBlogu(plan, 288)), {
    dosyalar: ['b.mjs'],
    bagli: [287],
    tekil: false,
  });
  assert.deepEqual(storyDosyalari(adimBlogu(plan, 289)), {
    dosyalar: ['c.mjs'],
    bagli: [287, 288],
    tekil: false,
  });

  // 287 koşarken 288 başlamaz
  assert.deepEqual(baslatilabilir(plan, [288], [287], 3), []);
  // 287 sıradayken 288 ve 289 başlamaz, yalnız 287 başlar
  assert.deepEqual(baslatilabilir(plan, [287, 288, 289], [], 3), [287]);
  // 287 bitmişken 288 başlar, 289 ise 288 sırada olduğundan bekler
  assert.deepEqual(baslatilabilir(plan, [288, 289], [], 3), [288]);
  // 287 ve 288 bitmişken 289 başlar
  assert.deepEqual(baslatilabilir(plan, [289], [], 3), [289]);
});

// Senaryo 2
test('aynı dosyaya dokunan storyler numara sırasıyla bekler', () => {
  const plan = [
    'Görev kod: m1, m2, m3',
    '',
    '## Epic 2: Dosya çakışmaları',
    '- [ ] 10. İlk a.mjs adımı',
    '  - Ne: a.mjs:1-30 düzenle',
    '- [ ] 11. İkinci a.mjs ve b.mjs adımı',
    '  - Ne: `a.mjs:40-60` ve `b.mjs:1-15` düzenle',
    '- [ ] 12. b.mjs adımı (11 ile çakışır)',
    '  - Ne: b.mjs:20-40 düzenle',
    '- [ ] 13. Bağımsız c.mjs adımı',
    '  - Ne: c.mjs:1-10 düzenle',
  ].join('\n');

  // İkisi de a.mjs içeriyorsa yalnız küçük numaralı başlar
  assert.deepEqual(baslatilabilir(plan, [10, 11], [], 3), [10]);
  // 10 koşarken 11 bekler
  assert.deepEqual(baslatilabilir(plan, [11], [10], 3), []);
  // 10 koşarken 11 bekler; 12 sırada kendinden önceki 11 ile b.mjs'de çakıştığı için sollayamaz; 13 bağımsız olduğundan başlar
  assert.deepEqual(baslatilabilir(plan, [11, 12, 13], [10], 3), [13]);
});

// Senaryo 3
test('dosyası belli olmayan story tekil sayılır ve yalnız kimse koşmuyorken tek başına başlar', () => {
  const plan = [
    'Görev kod: m1, m2, m3',
    '',
    '## Epic 3: Yolsuz adım',
    '- [ ] 20. Genel temizlik',
    '  - Ne: Genel açıklama ve yapı gözden geçirilir',
    '  - Kapı: `node test/genel.test.mjs`',
    '- [ ] 21. Bağımsız a adımı',
    '  - Ne: a.mjs:1-20 düzenle',
    '- [ ] 22. Bağımsız b adımı',
    '  - Ne: b.mjs:1-20 düzenle',
  ].join('\n');

  assert.deepEqual(storyDosyalari(adimBlogu(plan, 20)), {
    dosyalar: ['test/genel.test.mjs'], // Ne yolu yok → yine tekil
    bagli: [],
    tekil: true,
  });

  // Koşan biri varken başlamaz
  assert.deepEqual(baslatilabilir(plan, [20], [21], 3), []);
  // Kendinden önce tekil story bekleyen 22 de başlamaz
  assert.deepEqual(baslatilabilir(plan, [20, 22], [21], 3), []);
  // Tekil story sıranın başında değilse yalnız öndeki başlar, tekil başlamaz
  assert.deepEqual(baslatilabilir(plan, [21, 20], [], 3), [21]);
  // Kimse koşmuyorken ve sıranın başındaysa tek başına başlar
  assert.deepEqual(baslatilabilir(plan, [20, 22], [], 3), [20]);
});

// Senaryo 3
test('ortak dosyaya (PLAN.md, test/hepsi.mjs, package.json) dokunan story tek başına koşar', () => {
  const plan = [
    'Görev kod: m1, m2, m3',
    '',
    '## Epic 3: Ortak dosyalar',
    '- [ ] 30. Plan güncellemesi',
    '  - Ne: a.mjs:1-10 ve PLAN.md güncelle',
    '- [ ] 31. Tüm test listesi',
    '  - Ne: a.mjs:1-10 ve `test/hepsi.mjs:1-20` düzenle',
    '- [ ] 32. Paket dosyası',
    '  - Ne: b.mjs:1-10 ve `package.json:1-15` düzenle',
    '- [ ] 33. Bağımsız c adımı',
    '  - Ne: c.mjs:1-10 düzenle',
  ].join('\n');

  assert.equal(storyDosyalari(adimBlogu(plan, 30)).tekil, true);
  assert.equal(storyDosyalari(adimBlogu(plan, 31)).tekil, true);
  assert.equal(storyDosyalari(adimBlogu(plan, 32)).tekil, true);
  assert.equal(storyDosyalari('- [ ] 34. Yalnız plan\n  - Ne: PLAN.md güncelle').tekil, true);
  assert.equal(storyDosyalari('- [ ] 35. Yalnız hepsi\n  - Ne: `test/hepsi.mjs` güncelle').tekil, true);
  assert.equal(storyDosyalari('- [ ] 36. Yalnız paket\n  - Ne: `package.json` güncelle').tekil, true);

  // Koşan biri varken ortak dosya story'leri başlamaz
  assert.deepEqual(baslatilabilir(plan, [30], [33], 3), []);
  assert.deepEqual(baslatilabilir(plan, [31], [33], 3), []);
  assert.deepEqual(baslatilabilir(plan, [32], [33], 3), []);

  // Kimse koşmuyorsa sıranın başındayken tek başına başlar
  assert.deepEqual(baslatilabilir(plan, [30, 33], [], 3), [30]);
  assert.deepEqual(baslatilabilir(plan, [31, 33], [], 3), [31]);
  assert.deepEqual(baslatilabilir(plan, [32, 33], [], 3), [32]);
});

// Senaryo 4
test('paralelTavan Görev kod ile Görev eskale birleşimini, yoksa Modeller satırını sayar ve en az 1 döner', () => {
  const planGorevli = [
    'Modeller: m9, m8, m7, m6',
    'Görev kod: m1, m2',
    'Görev eskale: m2, m3',
  ].join('\n');
  assert.equal(paralelTavan(planGorevli), 3);

  const planModeller = [
    'Modeller: m1, m2, m1, m3, m4',
  ].join('\n');
  assert.equal(paralelTavan(planModeller), 4);

  assert.equal(paralelTavan('# Model tanımı olmayan plan\n'), 1);
  assert.equal(paralelTavan(''), 1);
});

// Senaryo 4
test('aynı anda koşu sayısı tavanı geçmez', () => {
  const plan = [
    'Görev kod: m1',
    '',
    '## Epic 4: Tavan sınırı',
    '- [ ] 41. Adım bir',
    '  - Ne: a.mjs:1-10 düzenle',
    '- [ ] 42. Adım iki',
    '  - Ne: b.mjs:1-10 düzenle',
    '- [ ] 43. Adım üç',
    '  - Ne: c.mjs:1-10 düzenle',
  ].join('\n');

  // Tavan 1 iken iki bağımsız story'den yalnız biri döner
  assert.deepEqual(baslatilabilir(plan, [41, 42], [], 1), [41]);
  // Tavan dolmuşsa boş liste döner
  assert.deepEqual(baslatilabilir(plan, [42, 43], [41], 1), []);
  assert.deepEqual(baslatilabilir(plan, [43], [41, 42], 2), []);
  // Kalan kapasite kadar story başlatılır (1 çalışan + 1 yeni = tavan 2)
  assert.deepEqual(baslatilabilir(plan, [42, 43], [41], 2), [42]);
});
