// Kapı: story 242 — abonelik dönemi, abonelik payı, kota yüzdesi, API maliyeti ve "tahmin" işareti
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KOK, join } from './yardim.mjs';
import { abonelikBul, donem, maliyetHesapla } from '../mdk-tuketim.mjs';

const FIYAT = {
  abonelikler: [
    { ad: 'Claude Pro', ucret: 20, paraBirimi: 'USD', yenilemeGunu: 7, kotaBirimi: null, kota: null, kaynak: 'kullanıcı', kapsar: ['claude/', 'claude-'] },
    { ad: 'OpenCode Go', ucret: null, paraBirimi: 'USD', yenilemeGunu: 7, kotaBirimi: 'token', kota: 10000, kaynak: 'kullanıcı', kapsar: ['opencode-go/'] },
  ],
  claude: { 'claude-haiku-5-5': { giris: 1, cikis: 5, cacheOkuma: 0.1, cacheYazma: 1.25, kaynak: 'tahmin' } },
  api: {},
};
const KAYIT = { model: 'claude-haiku-5-5', token: 1000, giris: 100, cikis: 200, cacheOkuma: 500, cacheYazma: 200 };

assert.equal(abonelikBul(FIYAT, 'claude/haiku').ad, 'Claude Pro');
assert.equal(abonelikBul(FIYAT, 'opencode-go/glm-5.3-flash').ad, 'OpenCode Go');
assert.equal(abonelikBul(FIYAT, 'opencode/beam-free'), null);

// Senaryo 1: ücreti bilinen abonelik, dönemde toplam token → pay = ücret × story token / dönem toplamı
{
  const m = maliyetHesapla(KAYIT, FIYAT, { 'Claude Pro': 4000 });
  assert.equal(m.abonelik, 'Claude Pro');
  assert.equal(m.pay, 5);
  assert.equal(m.payNot, null);
}

// Senaryo 2: ücreti girilmemiş abonelik → tutar yerine "ücret girilmedi"
{
  const m = maliyetHesapla({ model: 'opencode-go/glm-5.3-flash', token: 1000 }, FIYAT, { 'OpenCode Go': 5000 });
  assert.equal(m.pay, null);
  assert.equal(m.payNot, 'ücret girilmedi');
  assert.equal(m.kotaYuzde, 10, 'kota biliniyorsa yüzde verilir');
}

// Senaryo 3: kotası bilinmeyen abonelik → kota yüzdesi verilmez
{
  const m = maliyetHesapla(KAYIT, FIYAT, { 'Claude Pro': 4000 });
  assert.equal(m.kotaYuzde, null);
}

// Senaryo 4: fiyatı "tahmin" olan model → API maliyeti "tahmin" işaretiyle
{
  const m = maliyetHesapla(KAYIT, FIYAT, { 'Claude Pro': 4000 });
  const beklenen = (100 * 1 + 200 * 5 + 500 * 0.1 + 200 * 1.25) / 1e6;
  assert.ok(Math.abs(m.apiUsd - beklenen) < 1e-12, `apiUsd ${m.apiUsd}`);
  assert.equal(m.kaynak, 'tahmin');
  const f = maliyetHesapla({ model: 'bilinmez-model', token: 5 }, FIYAT, {});
  assert.equal(f.apiUsd, null, 'fiyatı olmayan modelde API maliyeti yok');
}

// Senaryo 5: yenileme günü 7, 5 Aralık'ın dönemi → 7 Kasım ile 6 Aralık arası
{
  assert.deepEqual(donem({ yenilemeGunu: 7 }, new Date(2026, 11, 5, 12)), { bas: '2026-11-07', bit: '2026-12-06' });
  assert.deepEqual(donem({ yenilemeGunu: 7 }, new Date(2026, 11, 7, 12)), { bas: '2026-12-07', bit: '2027-01-06' });
}

// fiyat.json: abonelikler listesi geçerli biçimde, Claude Pro 20 USD
{
  const f = JSON.parse(readFileSync(join(KOK, 'fiyat.json'), 'utf8'));
  assert.ok(Array.isArray(f.abonelikler) && f.abonelikler.length >= 4, 'en az 4 abonelik');
  for (const a of f.abonelikler) for (const alan of ['ad', 'ucret', 'paraBirimi', 'yenilemeGunu', 'kotaBirimi', 'kota', 'kaynak', 'kapsar']) assert.ok(alan in a, `${a.ad}: ${alan} alanı`);
  const pro = f.abonelikler.find((a) => a.ad === 'Claude Pro');
  assert.equal(pro.ucret, 20);
  assert.equal(pro.paraBirimi, 'USD');
}
console.log('maliyet-hesap.test ok');
