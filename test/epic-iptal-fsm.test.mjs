// Kapı: PLAN adım 355 — Epic kararı, iletim ve iptal olayları.
// Olay biçimi: { seq, ts, tur, varlik, veri, aktor, anahtar }.
// Karar kayıt olayları: epic_karar_alindi { no, ts, tur, metin }, karar_iletildi { no, ts }.
// İptal olayları: epic_iptal_edildi { no }, story_iptal_edildi { no }.
// Bu kapı mdk-fsm.mjs `indirge`, `gecisDenetle`, `planDurumu` ve panel/plan.mjs `epicDurum` davranışını çalıştırır.
import assert from 'node:assert/strict';
import { indirge, gecisDenetle, planDurumu } from '../mdk-fsm.mjs';
import { epicDurum } from '../panel/plan.mjs';

// Epic/story kaydı nesne (no ile anahtarlı) ya da dizi olabilir; ikisini de okur.
const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);
// Story olayları varlik 'story', diğerleri 'epic'; karar_iletildi varlik 'epic' ile yönlenir.
const olay = (seq, tur, no, veri = {}, varlik = tur.startsWith('story') ? 'story' : 'epic') => ({
  seq,
  ts: veri.ts ?? seq,
  tur,
  varlik,
  veri: { no, ...veri },
  aktor: 'insan',
  anahtar: `${varlik}:${no}:${tur}`,
});

// Senaryo 1: epic_karar_alindi olayı epic.kararlar'a {ts,tur,metin,iletildi:false} ekler.
{
  const durum = indirge([
    olay(1, 'epic_acildi', 1, { storyler: [] }),
    olay(2, 'epic_karar_alindi', 1, { ts: 1000, tur: 'yorum', metin: 'kroki çizgisi kalın olsun' }),
  ]);
  assert.deepEqual(
    kayit(durum.epicler, 1).kararlar,
    [{ ts: 1000, tur: 'yorum', metin: 'kroki çizgisi kalın olsun', iletildi: false }],
    "Senaryo 1: karar alındı kaydı {ts,tur,metin,iletildi:false} olarak eklenmeli",
  );
}

// Senaryo 1: karar_iletildi {no,ts} eşleşen kararı iletildi:true yapar, diğerini değiştirmez.
{
  const durum = indirge([
    olay(1, 'epic_acildi', 1, { storyler: [] }),
    olay(2, 'epic_karar_alindi', 1, { ts: 1000, tur: 'yorum', metin: 'ilk' }),
    olay(3, 'epic_karar_alindi', 1, { ts: 2000, tur: 'figma', metin: 'ikinci' }),
    olay(4, 'karar_iletildi', 1, { ts: 1000 }),
  ]);
  assert.deepEqual(
    kayit(durum.epicler, 1).kararlar,
    [
      { ts: 1000, tur: 'yorum', metin: 'ilk', iletildi: true },
      { ts: 2000, tur: 'figma', metin: 'ikinci', iletildi: false },
    ],
    'Senaryo 1: yalnız eşleşen karar iletildi olmalı, kayıt sırası korunmalı',
  );
}

// Senaryo 1: kayıt olayları yalnız Epic varken geçer (epic_karar_alindi, karar_iletildi).
{
  const durum = indirge([olay(1, 'epic_acildi', 1, { storyler: [] })]);
  assert.equal(
    gecisDenetle(durum, olay(2, 'epic_karar_alindi', 1, { ts: 1000, tur: 'yorum', metin: 'x' })).ok,
    true,
    'Senaryo 1: var olan Epic için epic_karar_alindi kabul edilmeli',
  );
  assert.equal(
    gecisDenetle(durum, olay(3, 'karar_iletildi', 1, { ts: 1000 })).ok,
    true,
    'Senaryo 1: var olan Epic için karar_iletildi kabul edilmeli',
  );
  assert.equal(
    gecisDenetle(durum, olay(4, 'epic_karar_alindi', 2, { ts: 2000, tur: 'yorum', metin: 'y' })).ok,
    false,
    'Senaryo 1: olmayan Epic için epic_karar_alindi reddedilmeli',
  );
  assert.equal(
    gecisDenetle(durum, olay(5, 'karar_iletildi', 2, { ts: 2000 })).ok,
    false,
    'Senaryo 1: olmayan Epic için karar_iletildi reddedilmeli',
  );
}

// Senaryo 2: iptal Epic'e story_gecti gelince Epic iptal kalır.
{
  const durum = indirge([
    olay(1, 'epic_acildi', 1, { storyler: [10] }),
    olay(2, 'story_basladi', 10),
    olay(3, 'epic_iptal_edildi', 1),
    olay(4, 'story_gecti', 10),
  ]);
  assert.equal(kayit(durum.epicler, 1).durum, 'iptal', 'Senaryo 2: story geçse bile iptal Epic iptal kalmalı');
  assert.equal(kayit(durum.storyler, 10).durum, 'gecti', 'Senaryo 2: story_gecti olayı story\'yi geçti yapmalı');
}

// Senaryo 2: terminal olmayan Epic'ten iptale geçiş kabul edilir.
{
  const durum = indirge([olay(1, 'epic_acildi', 1, { storyler: [10] })]);
  const r = gecisDenetle(durum, olay(2, 'epic_iptal_edildi', 1));
  assert.equal(r.ok, true, 'Senaryo 2: analiz durumundaki Epic iptal edilebilmeli');
}

// Senaryo 3: iptal → iptal geçişi reddedilir.
{
  const durum = indirge([
    olay(1, 'epic_acildi', 1, { storyler: [10] }),
    olay(2, 'epic_iptal_edildi', 1),
  ]);
  assert.equal(kayit(durum.epicler, 1).durum, 'iptal', 'Senaryo 3: kurulum: Epic iptal olmalı');
  const r = gecisDenetle(durum, olay(3, 'epic_iptal_edildi', 1));
  assert.equal(r.ok, false, 'Senaryo 3: iptal durumundaki Epic yeniden iptal edilememeli');
}

// Senaryo 3: `- Durum: iptal` ve bütün adımları bitmiş kategoride epicDurum iptal döner.
{
  assert.equal(
    epicDurum({ durum: 'iptal', adimlar: [{ bitti: true }] }),
    'iptal',
    'Senaryo 3: iptal durumlu, tüm adımları bitmiş kategori iptal dönmeli',
  );
  assert.equal(planDurumu('iptal'), 'iptal', "Senaryo 3: iç durum iptal, PLAN `- Durum: iptal` değerine eşlenmeli");
}

console.log('epic-iptal-fsm ok');
