// Kapı: PLAN adım 374 — paralel tavan ayarı: ayar.json `paralelTavan` okunur ve korunur.
// ayarOku pozitif tam sayı olmayan/eksik değeri 5'e düşürür; ayarYaz verilmeyen paralelTavan'ı eski değeriyle korur.
import assert from 'node:assert/strict';
import { gecici, join, writeFileSync } from './yardim.mjs';
import { ayarOku, ayarYaz } from '../uygulama/ayar.mjs';

const T = gecici('paralel-tavan-');
// Ayar dosyası yazar; metin gövde olduğu gibi, nesne JSON olarak yazılır.
const yaz = (ad, govde) => {
  const f = join(T, ad);
  writeFileSync(f, typeof govde === 'string' ? govde : JSON.stringify(govde));
  return f;
};

// Senaryo 1: ayar dosyasında paralel tavan 3 okunur; yok/0/"x" ise 5 varsayılana düşer.
{
  assert.equal(ayarOku(yaz('tavan-3.json', { paralelTavan: 3 })).paralelTavan, 3, 'Senaryo 1: paralelTavan 3 okunmalı');
  assert.equal(ayarOku(yaz('tavan-yok.json', { proje: '/x' })).paralelTavan, 5, 'Senaryo 1: paralelTavan yoksa 5 olmalı');
  assert.equal(ayarOku(yaz('tavan-0.json', { paralelTavan: 0 })).paralelTavan, 5, 'Senaryo 1: paralelTavan 0 ise 5 olmalı');
  assert.equal(ayarOku(yaz('tavan-x.json', { paralelTavan: 'x' })).paralelTavan, 5, 'Senaryo 1: paralelTavan "x" ise 5 olmalı');
  assert.equal(ayarOku(join(T, 'yok-dosya.json')).paralelTavan, 5, 'Senaryo 1: dosya yoksa 5 olmalı');
  assert.equal(ayarOku(yaz('bozuk.json', '{bozuk')).paralelTavan, 5, 'Senaryo 1: dosya bozuksa 5 olmalı');
}

// Senaryo 2: yalnız proje yazılınca mevcut paralel tavan 3 olarak korunur.
{
  const f = yaz('koru.json', { paralelTavan: 3 });
  ayarYaz(f, { proje: '/yeni' });
  assert.equal(ayarOku(f).paralelTavan, 3, 'Senaryo 2: proje yazımı paralelTavan değerini 3 olarak korumalı');
}

console.log('paralel-tavan-ayar ok');
process.exit(0);
