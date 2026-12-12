// Kapı: PLAN adım 376 — ayarOku düz nesne döner: paralelTavan görünür alan.
// Dosya varken de yokken de ayarOku { proje, otomatikKosu, paralelTavan } düz nesnesi döner;
// paralelTavan JSON'a ve yayılan kopyaya görünür.
import assert from 'node:assert/strict';
import { gecici, join, writeFileSync } from './yardim.mjs';
import { ayarOku } from '../uygulama/ayar.mjs';

const T = gecici('ayar-duz-nesne-');

// Senaryo 1: ayar dosyasında paralel tavan 3 → ayar okunur, JSON'a çevrilince paralel tavan 3 görünür.
{
  const f = join(T, 'ayar-3.json');
  writeFileSync(f, JSON.stringify({ proje: '/proje', otomatikKosu: true, paralelTavan: 3 }));
  const sonuc = ayarOku(f);
  assert.equal(Object.getPrototypeOf(sonuc), Object.prototype, 'Senaryo 1: ayarOku düz nesne dönmeli');
  assert.equal(sonuc.paralelTavan, 3, 'Senaryo 1: paralel tavan 3 okunmalı');
  const json = JSON.parse(JSON.stringify(sonuc));
  assert.equal(json.paralelTavan, 3, 'Senaryo 1: JSON çıktısında paralel tavan 3 görünmeli');
}

// Senaryo 2: ayar dosyası yok → okunan ayar yayılarak kopyalanır; kopyada paralel tavan 5, proje boş, otomatik koşu kapalı.
{
  const kopya = { ...ayarOku(join(T, 'yok.json')) };
  assert.equal(kopya.paralelTavan, 5, 'Senaryo 2: kopyada paralel tavan 5 olmalı');
  assert.equal(kopya.proje, null, 'Senaryo 2: kopyada proje boş olmalı');
  assert.equal(kopya.otomatikKosu, false, 'Senaryo 2: kopyada otomatik koşu kapalı olmalı');
}

console.log('ayar-duz-nesne ok');
process.exit(0);
