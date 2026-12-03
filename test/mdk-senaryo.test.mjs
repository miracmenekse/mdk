// Kapı: story 231 — senaryo ayrıştırma ve kapı kapsama denetimi (mdk-senaryo.mjs)
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gecici } from './yardim.mjs';
import { senaryolar, kapsam, kapsamDenetle, senaryoIstemi, bicimUyarilari } from '../mdk-senaryo.mjs';
import { kapiDosyalari, eksikKapilar } from '../mdk-adim-kapi.mjs';

const BLOK = `- [ ] 9. İş
  - Kabul: Verilen boş liste, olunca ekle, beklenen bir öğe ; Verilen dolu liste, olunca sil, beklenen boş liste;  ; Liste büyük
  - Ne: x
  - Kapı: \`node test/a.test.mjs && node test/b.test.mjs\``;

// Senaryo 1: senaryolar Kabul satırının ; parçalarıdır, boşlar atılır
assert.deepEqual(senaryolar(BLOK), ['Verilen boş liste, olunca ekle, beklenen bir öğe', 'Verilen dolu liste, olunca sil, beklenen boş liste', 'Liste büyük']);
assert.deepEqual(senaryolar('- [ ] 1. x\n  - Kapı: `true`'), []);
// birden çok Kabul satırı birleşir
assert.deepEqual(senaryolar('- [ ] 1. x\n  - Kabul: a; b\n  - Kabul: c'), ['a', 'b', 'c']);

// Senaryo 2: kapsam etiketlere bakar; eksik ve fazla numaralar
assert.deepEqual(kapsam(3, '// Senaryo 1\n// Senaryo 3 ve Senaryo 3'), { eksik: [2], fazla: [] });
assert.deepEqual(kapsam(2, '// Senaryo 1\n// Senaryo 2\n// Senaryo 4'), { eksik: [], fazla: [4] });
assert.deepEqual(kapsam(2, 'Senaryo 10 Senaryo 1'), { eksik: [2], fazla: [10] });
assert.deepEqual(kapsam(0, ''), { eksik: [], fazla: [] });

// Senaryo 3: kapı dosyaları Kapı komutlarından çıkar; eksikKapilar aynı listeyi diskte arar
assert.deepEqual(kapiDosyalari(['node test/b.test.mjs && node test/a.test.mjs', 'bash kapi/derle.sh', 'bash kapi/x.sh']), ['kapi/x.sh', 'test/a.test.mjs', 'test/b.test.mjs']);
{
  const D = gecici();
  mkdirSync(join(D, 'test'));
  writeFileSync(join(D, 'test', 'a.test.mjs'), '// Senaryo 1\n// Senaryo 2\n');
  assert.deepEqual(eksikKapilar(['node test/a.test.mjs && node test/b.test.mjs'], D), ['test/b.test.mjs']);
  // kapsamDenetle: var olan kapı dosyalarının birleşimine bakar, yok olan dosya atlanır
  let r = kapsamDenetle(BLOK, D);
  assert.deepEqual(r, { gerekli: true, sayi: 3, eksik: [3], fazla: [] });
  writeFileSync(join(D, 'test', 'b.test.mjs'), '// Senaryo 3\n');
  assert.deepEqual(kapsamDenetle(BLOK, D), { gerekli: true, sayi: 3, eksik: [], fazla: [] });
  // senaryosuz story: denetim gerekmez
  assert.deepEqual(kapsamDenetle('- [ ] 1. x\n  - Kapı: `node test/a.test.mjs`', D), { gerekli: false, sayi: 0, eksik: [], fazla: [] });
}

// Senaryo 4: kapı istemi numaralı senaryoları ve etiket kuralını taşır
{
  const m = senaryoIstemi(BLOK);
  assert.ok(m.includes('Senaryo 1: Verilen boş liste, olunca ekle, beklenen bir öğe'));
  assert.ok(m.includes('Senaryo 3: Liste büyük'));
  assert.match(m, /\/\/ Senaryo N/);
  assert.equal(senaryoIstemi('- [ ] 1. x'), '');
}

// Senaryo 5: biçim uyarısı "olunca" ya da "beklenen" içermeyen senaryoların numaraları (Türkçe büyük harf dahil)
assert.deepEqual(bicimUyarilari(BLOK), [3]);
assert.deepEqual(bicimUyarilari('- [ ] 1. x\n  - Kabul: VERİLEN a, OLUNCA b, BEKLENEN c; olunca x'), [2]);
console.log('mdk-senaryo: tamam');
