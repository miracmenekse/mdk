// Kapı: PLAN adım 382 — koşturucu ve plan görünümü Kapı'yı ortak kuralla (kapiKomutlari) okur.
// Kullanım: node test/kapi-ortak.test.mjs
import assert from 'node:assert/strict';
import { KOK, commit, depo, join, kos, readFileSync } from './yardim.mjs';

const story = (no, kapiSatiri) => [
  `- [ ] ${no}. Story ${no} başlığı`,
  '  - Kabul: Verilen a, olunca b, beklenen c',
  '  - Ne: `dosya.mjs` yazılır',
  kapiSatiri,
].join('\n');
const planMetni = (kapiSatiri) => `# Plan\n\n## Story'ler\n\n${story(20, kapiSatiri)}\n`;

const { planYapisi } = await import(join(KOK, 'panel', 'plan-yapi.mjs'));

// Senaryo 1: Kapı satırı tırnaksız story'li plan metni → uyarilar "story 20: Kapı komutu ters tırnak içinde olmalı" içerir
{
  const yapi = planYapisi(planMetni('  - Kapı: node test/a.test.mjs'));
  assert.ok(Array.isArray(yapi.uyarilar), 'Senaryo 1: uyarilar dizi olmalı');
  assert.ok(
    yapi.uyarilar.includes('story 20: Kapı komutu ters tırnak içinde olmalı'),
    'Senaryo 1: tırnaksız Kapı için ters tırnak uyarısı gelmeli',
  );
}

// Senaryo 2: Kapı'sı ters tırnaklı story'li plan metni → uyarilar boş
{
  const yapi = planYapisi(planMetni('  - Kapı: `node test/a.test.mjs`'));
  assert.deepEqual(yapi.uyarilar, [], 'Senaryo 2: ters tırnaklı Kapı ile uyarı olmamalı');
}

// Senaryo 3: tırnaksız Kapı satırlı PLAN.md → mdk-adim.mjs çıkış 4 ve "Kapı yok"; kapiKomutlari içe aktarılır, satır içi Kapı regex'i kalmaz
{
  const R = depo({ 'PLAN.md': planMetni('  - Kapı: node test/a.test.mjs') });
  commit(R, 'ilk');
  const r = kos(join(KOK, 'mdk-adim.mjs'), ['20'], { cwd: R });
  assert.equal(r.kod, 4, 'Senaryo 3: tırnaksız Kapı ile mdk-adim.mjs çıkış 4 olmalı\n' + r.cikti);
  assert.match(r.cikti, /Kapı yok/, 'Senaryo 3: "Kapı yok" iletisi gelmeli\n' + r.cikti);

  const kaynak = readFileSync(join(KOK, 'mdk-adim.mjs'), 'utf8');
  assert.match(
    kaynak,
    /import\s*\{[^}]*\bkapiKomutlari\b[^}]*\}\s*from\s*['"]\.\/mdk-plan-onay\.mjs['"]/,
    "Senaryo 3: mdk-adim.mjs kapiKomutlari'yı mdk-plan-onay.mjs'ten içe aktarmalı",
  );
  assert.match(
    kaynak,
    /const\s+KAPILAR\s*=\s*kapiKomutlari\(\s*blok\s*\)/,
    'Senaryo 3: KAPILAR kapiKomutlari(blok) ile hesaplanmalı',
  );
  assert.ok(!/matchAll\([^\n]*Kapı/.test(kaynak), "Senaryo 3: satır içi Kapı regex'i kalmamalı");
  assert.ok(!kaynak.includes('/^\\s*- Kapı:'), "Senaryo 3: satır içi Kapı regex'i kalmamalı");
}

console.log('kapi-ortak: tamam');
