// Kapı: story 375 — koşu yöneticisinin paralelliği model sayısına değil verilen tavana bağlı (varsayılan 5).
// Gerçek çocuk süreç olarak çalışan sahte isciBetigi / adimBetigi (.basladi-<no>, .sal-<no>) ile tavan davranışını doğrular.
// Kullanım: node test/kosu-tavan.test.mjs
import assert from 'node:assert/strict';
import { spawn as gercekSpawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kosuYoneticisi } from '../uygulama/kosu.mjs';
import { gecici, uyu } from './yardim.mjs';

const bekle = (senaryo, kosul, ms, ad) => new Promise((coz, red) => {
  const bas = Date.now();
  const t = setInterval(() => {
    try {
      if (kosul()) { clearInterval(t); coz(); }
      else if (Date.now() - bas > ms) { clearInterval(t); red(new Error(`Senaryo ${senaryo}: zaman aşımı: ${ad}`)); }
    } catch (hata) {
      clearInterval(t);
      red(hata);
    }
  }, 15);
});

// Sahte mdk-isci.mjs ve mdk-adim.mjs: .basladi-<no> yazar, .sal-<no> dosyasını bekler, sonra 0 ile çıkar.
function sahteBetiklerKur() {
  const mdkKok = gecici('sahte-mdk-tavan-');
  const isciBetigi = join(mdkKok, 'mdk-isci.mjs');
  const adimBetigi = join(mdkKok, 'mdk-adim.mjs');
  const govde = `import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const no = String(process.argv[2] ?? '');
const kok = process.cwd();
writeFileSync(join(kok, '.basladi-' + no), '1');
const salYolu = join(kok, '.sal-' + no);
while (!existsSync(salYolu)) {
  await new Promise((r) => setTimeout(r, 15));
}
process.exit(0);
`;
  writeFileSync(isciBetigi, govde);
  writeFileSync(adimBetigi, govde);
  return { mdkKok, isciBetigi, adimBetigi };
}

function izliSpawnKur() {
  const cocuklar = [];
  const spawn = (komut, args, secenekler) => {
    const cocuk = gercekSpawn(komut, args, secenekler);
    cocuklar.push(cocuk);
    return cocuk;
  };
  const zorlaTemizle = () => {
    for (const c of cocuklar) {
      try { if (c.pid) process.kill(-c.pid, 'SIGKILL'); } catch {}
      try { c.kill('SIGKILL'); } catch {}
    }
  };
  return { spawn, zorlaTemizle };
}

// Tek modelli, dosyaları çakışmayan story'lerden oluşan geçici proje kurar.
function projeKur(nolar) {
  const kok = gecici('kosu-tavan-proje-');
  const satirlar = ['Görev kod: m1', '', '## Epic 1 — Tavan', '- Durum: gelistirme', ''];
  for (const no of nolar) {
    satirlar.push(`- [ ] ${no}. Story ${no}`);
    satirlar.push(`  - Ne: \`d${no}.mjs:1-5\``);
    satirlar.push('  - Kapı: `node -e 0`');
  }
  writeFileSync(join(kok, 'PLAN.md'), satirlar.join('\n') + '\n');
  return kok;
}

const basladi = (kok, no) => existsSync(join(kok, '.basladi-' + no));
const sal = (kok, no) => writeFileSync(join(kok, '.sal-' + no), '1');
const hepsi = (kok, nolar) => nolar.every((no) => basladi(kok, no));
const sayilar = (liste) => liste.map(Number);

const { mdkKok, isciBetigi, adimBetigi } = sahteBetiklerKur();

// Senaryo 1: tavan 3, tek modelli planda çakışmayan 3 story'nin üçü aynı anda başlar
{
  const iz = izliSpawnKur();
  const kok = projeKur([91, 92, 93]);
  const y = kosuYoneticisi({ tavan: () => 3, kok, mdkKok, isciBetigi, adimBetigi, spawn: iz.spawn });
  try {
    y.kostur([91, 92, 93]);
    await bekle(1, () => hepsi(kok, [91, 92, 93]), 4000, 'tavan 3 iken üç story de başlamalı');

    assert.deepEqual(sayilar(y.durum().calisanlar), [91, 92, 93], 'Senaryo 1: tek modelli planda tavan 3 ile üç story aynı anda koşmalı');
    assert.equal(y.durum().sira.length, 0, 'Senaryo 1: üç story de başladığı için sıra boş olmalı');
    for (const no of [91, 92, 93]) {
      assert.ok(basladi(kok, no), `Senaryo 1: .basladi-${no} yazılmış olmalı`);
    }
  } finally {
    for (const no of [91, 92, 93]) sal(kok, no);
    iz.zorlaTemizle();
  }
}

// Senaryo 2: tavan 2, çakışmayan 3 story'den 2'si başlar, üçüncüsü biri bitince başlar
{
  const iz = izliSpawnKur();
  const kok = projeKur([91, 92, 93]);
  const y = kosuYoneticisi({ tavan: () => 2, kok, mdkKok, isciBetigi, adimBetigi, spawn: iz.spawn });
  try {
    y.kostur([91, 92, 93]);
    await bekle(2, () => hepsi(kok, [91, 92]), 4000, 'tavan 2 iken iki story başlamalı');
    await uyu(80);

    assert.deepEqual(sayilar(y.durum().calisanlar), [91, 92], 'Senaryo 2: tavan 2 iken iki story aynı anda koşmalı');
    assert.deepEqual(sayilar(y.durum().sira), [93], 'Senaryo 2: tavan doluyken üçüncü story sırada beklemeli');
    assert.equal(basladi(kok, 93), false, 'Senaryo 2: tavan doluyken üçüncü story başlamamalı');

    sal(kok, 91);
    await bekle(2, () => basladi(kok, 93), 4000, 'biri bitince üçüncü story başlamalı');
    assert.deepEqual(sayilar(y.durum().calisanlar), [92, 93], 'Senaryo 2: 91 bitince üçüncü story başlamalı');
  } finally {
    for (const no of [91, 92, 93]) sal(kok, no);
    iz.zorlaTemizle();
  }
}

// Senaryo 3: tavan verilmemiş, tek modelli planda 6 çakışmayan story'den 5'i başlar, altıncısı sırada bekler
{
  const iz = izliSpawnKur();
  const kok = projeKur([91, 92, 93, 94, 95, 96]);
  const y = kosuYoneticisi({ kok, mdkKok, isciBetigi, adimBetigi, spawn: iz.spawn });
  try {
    y.kostur([91, 92, 93, 94, 95, 96]);
    await bekle(3, () => hepsi(kok, [91, 92, 93, 94, 95]), 5000, 'varsayılan tavan 5 iken beş story başlamalı');
    await uyu(100);

    assert.deepEqual(sayilar(y.durum().calisanlar), [91, 92, 93, 94, 95], 'Senaryo 3: varsayılan tavan 5 iken beş story aynı anda koşmalı');
    assert.deepEqual(sayilar(y.durum().sira), [96], 'Senaryo 3: altıncı story sırada beklemeli');
    assert.equal(basladi(kok, 96), false, 'Senaryo 3: varsayılan tavan doluyken altıncı story başlamamalı');
  } finally {
    for (const no of [91, 92, 93, 94, 95, 96]) sal(kok, no);
    iz.zorlaTemizle();
  }
}

console.log('kosu-tavan ok');
process.exit(0);
