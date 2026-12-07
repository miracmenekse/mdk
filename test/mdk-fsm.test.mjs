// Kapı: story 321 — durum makinesi mdk-fsm.mjs; Epic ve story yalnız izin verilen geçişlerle ilerler.
// Olay biçimi: { seq, ts, tur, varlik, veri, aktor, anahtar } (epic/74 plan.md).
// Bu kapıdaki olay türleri: epic_acildi, plan_onaylandi, gelistirmeye_gecildi, story_basladi, story_gecti.
// epic_acildi verisi: { no, storyler: [no...], pano: <pano id> }; story olayları: { no }.
import assert from 'node:assert/strict';
import { indirge, gecisDenetle, numaraAyir, planDurumu } from '../mdk-fsm.mjs';

// epicler/storyler/pano nesne (no/id ile anahtarlı) ya da dizi olabilir; ikisini de okur.
const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);
const olay = (seq, tur, varlik, veri) => ({ seq, ts: seq, tur, varlik, veri, aktor: 'insan', anahtar: `${varlik}:${veri?.no ?? veri?.id}:${tur}` });

// Senaryo 1: "Epic açıldı" ve "plan onaylandı" olayları → Epic "gelistirme", story'leri "bekliyor"
{
  const durum = indirge([
    olay(1, 'epic_acildi', 'epic', { no: 1, storyler: [307, 308], pano: 14 }),
    olay(2, 'plan_onaylandi', 'epic', { no: 1 }),
  ]);
  assert.equal(kayit(durum.epicler, 1).durum, 'gelistirme', 'Epic plan onayından sonra gelistirme olmalı');
  assert.equal(kayit(durum.storyler, 307).durum, 'bekliyor', 'story 307 bekliyor olmalı');
  assert.equal(kayit(durum.storyler, 308).durum, 'bekliyor', 'story 308 bekliyor olmalı');
}

// Senaryo 2: story'si olmayan Epic için "geliştirmeye geçti" olayı reddedilir ve neden söylenir
{
  const durum = indirge([olay(1, 'epic_acildi', 'epic', { no: 2, storyler: [], pano: 20 })]);
  const r = gecisDenetle(durum, olay(2, 'gelistirmeye_gecildi', 'epic', { no: 2 }));
  assert.equal(r.ok, false, "story'si olmayan Epic geliştirmeye geçememeli");
  assert.equal(typeof r.neden, 'string', 'reddin nedeni metin olmalı');
  assert.ok(r.neden.trim().length > 0, 'reddin nedeni boş olmamalı');
}

// Senaryo 3: Epic'in tüm story'leri geçti → Epic "tamamlandi", pano maddesi "bitti"
{
  const durum = indirge([
    olay(1, 'epic_acildi', 'epic', { no: 3, storyler: [307, 308], pano: 14 }),
    olay(2, 'plan_onaylandi', 'epic', { no: 3 }),
    olay(3, 'story_basladi', 'story', { no: 307 }),
    olay(4, 'story_gecti', 'story', { no: 307 }),
    olay(5, 'story_basladi', 'story', { no: 308 }),
    olay(6, 'story_gecti', 'story', { no: 308 }),
  ]);
  assert.equal(kayit(durum.epicler, 3).durum, 'tamamlandi', "tüm story'ler geçince Epic tamamlandi olmalı");
  assert.equal(kayit(durum.pano, 14).durum, 'bitti', "tamamlanan Epic'in pano maddesi bitti olmalı");
}

// Senaryo 4: bitmiş story için yeniden "başladı" olayı reddedilir
{
  const durum = indirge([
    olay(1, 'epic_acildi', 'epic', { no: 4, storyler: [307], pano: 21 }),
    olay(2, 'plan_onaylandi', 'epic', { no: 4 }),
    olay(3, 'story_basladi', 'story', { no: 307 }),
    olay(4, 'story_gecti', 'story', { no: 307 }),
  ]);
  assert.equal(kayit(durum.storyler, 307).durum, 'gecti', 'kurulum: story 307 bitmiş olmalı');
  const r = gecisDenetle(durum, olay(5, 'story_basladi', 'story', { no: 307 }));
  assert.equal(r.ok, false, 'bitmiş story yeniden başlayamamalı');
}

// Senaryo 5: en büyük numara 306 iken 3 numara istenir → 307, 308, 309
{
  const durum = { epicler: {}, storyler: {}, pano: {}, sonNo: 306, sonSeq: 0 };
  assert.deepEqual(numaraAyir(durum, 3), [307, 308, 309]);
}

// Senaryo 6: Epic iç durumu "onay bekliyor" → PLAN değerlerinden biri döner
{
  const deger = planDurumu('onay_bekliyor');
  assert.ok(['analiz', 'tasarim', 'gelistirme'].includes(deger), `PLAN değeri bugünkü değerlerden biri olmalı, gelen: ${deger}`);
}

console.log('mdk-fsm: tamam');
