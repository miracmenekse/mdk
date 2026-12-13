// Kapı: story 388 — verim raporunda kapı başına maliyet her kapıyı ve başarısız denemeleri sayar.
//
// `node mdk-maliyet.mjs --verim --json` çıktısındaki `kapiBasiMaliyet`:
// - pay = gruptaki bütün `tur: 'kapi'` satırlarının maliyet toplamı (hiç geçmeyen kapılar dahil),
// - payda = grupta en az bir `gecti: true` kapı satırı olan farklı `adim` sayısı,
// - `okunan_dosya` alanı artık koşul değildir (eski satırlarda alan yoksa da sayılır).
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { KOK, depo, gecici, kos, writeFileSync } from './yardim.mjs';

const MALIYET = join(KOK, 'mdk-maliyet.mjs');
const yakin = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-9;

function rapor(satirlar) {
  const T = gecici('maliyet-verim-kapi-');
  const R = join(T, 'repo');
  depo({ 'PLAN.md': '## Epic 1 — A\n- [ ] 1. Bir\n- [ ] 2. İki\n- [ ] 10. On\n- [ ] 11. On bir\n' }, { R });
  writeFileSync(join(R, 'metrikler.jsonl'), satirlar.map((o) => JSON.stringify(o)).join('\n') + '\n');
  return kos(MALIYET, ['--verim', '--json'], { cwd: R });
}

const ts = Date.now();
const YENI = { denetim: 2, ozdenetim: 1, rehber: 1 };

// Senaryo 1: okunan_dosya alanı olmayan eski satırlarda adım 1'in başarısız denemesi (0.01) de
// paya girer; payda geçen tek adımdır, "önce" grubunda kapı başına maliyet 0.03 olur.
{
  const satirlar = [
    { ts, adim: 1, deneme: 1, gecti: false, tur: 'kapi', gorev: 'kapi', token: 10, maliyet: 0.01, sure_sn: 1 },
    { ts, adim: 1, deneme: 2, gecti: true, tur: 'kapi', gorev: 'kapi', token: 20, maliyet: 0.02, sure_sn: 2 },
  ];
  const r = rapor(satirlar);
  assert.equal(r.kod, 0, `Senaryo 1: rapor çıkışı 0 olmalı: ${r.cikti}`);
  const j = JSON.parse(r.cikti);
  const once = j.verim.gruplar.find((g) => g.grup === 'önce');
  assert.ok(once, 'Senaryo 1: alanları olmayan satırlar "önce" grubunda olmalı');
  assert.ok(yakin(once.kapiBasiMaliyet, 0.03), `Senaryo 1: önce grubunda kapı başına maliyet 0.03 olmalı: ${once.kapiBasiMaliyet}`);
}

// Senaryo 2: aynı eski satırlara adım 2'nin geçen kapısı (0.03) eklenince payda iki adım olur;
// "önce" grubunda kapı başına maliyet yine 0.03 kalır.
{
  const satirlar = [
    { ts, adim: 1, deneme: 1, gecti: false, tur: 'kapi', gorev: 'kapi', token: 10, maliyet: 0.01, sure_sn: 1 },
    { ts, adim: 1, deneme: 2, gecti: true, tur: 'kapi', gorev: 'kapi', token: 20, maliyet: 0.02, sure_sn: 2 },
    { ts, adim: 2, deneme: 1, gecti: true, tur: 'kapi', gorev: 'kapi', token: 30, maliyet: 0.03, sure_sn: 3 },
  ];
  const r = rapor(satirlar);
  assert.equal(r.kod, 0, `Senaryo 2: rapor çıkışı 0 olmalı: ${r.cikti}`);
  const j = JSON.parse(r.cikti);
  const once = j.verim.gruplar.find((g) => g.grup === 'önce');
  assert.ok(once, 'Senaryo 2: alanları olmayan satırlar "önce" grubunda olmalı');
  assert.ok(yakin(once.kapiBasiMaliyet, 0.03), `Senaryo 2: önce grubunda kapı başına maliyet 0.03 olmalı: ${once.kapiBasiMaliyet}`);
}

// Senaryo 3: okunan_dosya 0 olan tek geçen kapı artık sayılır; kapı başına maliyet kendi maliyetidir.
{
  const satirlar = [
    { ts, ...YENI, adim: 10, deneme: 1, gecti: true, tur: 'kapi', gorev: 'kapi', token: 40, maliyet: 0.004, sure_sn: 4, okunan_dosya: 0, okunan_satir: 0 },
  ];
  const r = rapor(satirlar);
  assert.equal(r.kod, 0, `Senaryo 3: rapor çıkışı 0 olmalı: ${r.cikti}`);
  const j = JSON.parse(r.cikti);
  const grup = j.verim.gruplar.find((g) => g.grup === '2|1|1');
  assert.ok(grup, 'Senaryo 3: yeni alanlı grup bulunmalı');
  assert.ok(yakin(grup.kapiBasiMaliyet, 0.004), `Senaryo 3: okunan_dosya 0 olan kapı 0.004 olmalı: ${grup.kapiBasiMaliyet}`);
}

// Senaryo 4: hiç geçmeyen kapının iki denemesi paya girer; payda yalnız geçen kapının adımıdır.
{
  const satirlar = [
    { ts, ...YENI, adim: 10, deneme: 1, gecti: false, tur: 'kapi', gorev: 'kapi', token: 10, maliyet: 0.01, sure_sn: 1, okunan_dosya: 1, okunan_satir: 10 },
    { ts, ...YENI, adim: 10, deneme: 2, gecti: false, tur: 'kapi', gorev: 'kapi', token: 10, maliyet: 0.01, sure_sn: 1, okunan_dosya: 1, okunan_satir: 10 },
    { ts, ...YENI, adim: 11, deneme: 1, gecti: true, tur: 'kapi', gorev: 'kapi', token: 20, maliyet: 0.02, sure_sn: 2, okunan_dosya: 1, okunan_satir: 20 },
  ];
  const r = rapor(satirlar);
  assert.equal(r.kod, 0, `Senaryo 4: rapor çıkışı 0 olmalı: ${r.cikti}`);
  const j = JSON.parse(r.cikti);
  const grup = j.verim.gruplar.find((g) => g.grup === '2|1|1');
  assert.ok(grup, 'Senaryo 4: yeni alanlı grup bulunmalı');
  assert.ok(yakin(grup.kapiBasiMaliyet, 0.04), `Senaryo 4: başarısız denemeler dahil kapı başına maliyet 0.04 olmalı: ${grup.kapiBasiMaliyet}`);
}

console.log('maliyet-verim-kapi.test ok');
