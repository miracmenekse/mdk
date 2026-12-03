// Kapı: story 235 — Go aylık kota iletisi ve kotanın yenilenme saati (mdk-hata.mjs)
import assert from 'node:assert/strict';
import { iletiBul, hataSinifla, yenilenme } from '../mdk-hata.mjs';

const GO = 'GoUsageLimitError: go usage limit reached for this month';
const UCRETSIZ = 'free usage limit exceeded';
const simdi = new Date(2026, 11, 3, 10, 0, 0); // yerel 10:00

// Senaryo 1: Go kota hatası → "aylık Go kotası doldu; abonelik modellerine (Claude/Antigravity) geç"
{
  assert.equal(hataSinifla(GO).tur, 'kota', 'sınıf adı kota kalır (koşturucu ve panel buna bakıyor)');
  const b = iletiBul('saglayici', 'kota', GO);
  assert.ok(b && b.ileti && b.oneri);
  assert.match(b.ileti, /aylık Go kotası doldu/);
  assert.match(b.ileti + ' ' + b.oneri, /Claude/);
  assert.match(b.ileti + ' ' + b.oneri, /Antigravity/);
}
// Senaryo 2: ücretsiz günlük kota hatası → eski ileti aynen
{
  const eski = iletiBul('saglayici', 'kota');
  assert.equal(eski.ileti, 'Ücretsiz modelin bugünkü kullanım hakkı doldu.');
  assert.deepEqual(iletiBul('saglayici', 'kota', UCRETSIZ), eski);
}
// Senaryo 3: hata metninde saat bilgisi → iletiye yenilenme saati eklenir
{
  assert.deepEqual(yenilenme('limit hit, resets at 3pm', simdi), { saat: '15:00' });
  assert.deepEqual(yenilenme('limit hit, resets at 11am', simdi), { saat: '11:00' });
  assert.deepEqual(yenilenme('please try again in 45 minutes', simdi), { saat: '10:45' });
  assert.deepEqual(yenilenme('try again in 2 hours', simdi), { saat: '12:00' });
  assert.deepEqual(yenilenme('quota reset in 5h', simdi), { saat: '15:00' });
  const b = iletiBul('saglayici', 'kota', `${GO}; resets at 3pm`, simdi);
  assert.match(b.ileti, /aylık Go kotası doldu/);
  assert.match(b.ileti, /\(yenilenme: 15:00\)/);
  const u = iletiBul('saglayici', 'kota', `${UCRETSIZ}; try again in 45 minutes`, simdi);
  assert.match(u.ileti, /^Ücretsiz modelin bugünkü kullanım hakkı doldu\. \(yenilenme: 10:45\)$/);
}
// Senaryo 4: saat bilgisi yok → saat eklenmez
{
  assert.equal(yenilenme(GO, simdi), null);
  assert.equal(yenilenme('', simdi), null);
  const b = iletiBul('saglayici', 'kota', GO, simdi);
  assert.doesNotMatch(b.ileti, /yenilenme/);
  // kota dışı sınıflara saat eklenmez, mevcut çağrılar bozulmaz
  assert.doesNotMatch(iletiBul('saglayici', 'oran', 'rate limit, try again in 5 minutes', simdi).ileti, /yenilenme/);
  assert.equal(iletiBul('eskale', 'kapi').ileti, 'Yazılan kod bu işin kabul testinden geçemedi.');
}
console.log('kota-ileti.test ok');
