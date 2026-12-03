// Kapı: story 227 — bitmiş Epic'lerin PLAN-gecmis.md'ye taşınması (mdk-arsiv.mjs)
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, gecici } from './yardim.mjs';
import { arsivle, tumPlanMetni, ARSIV } from '../mdk-arsiv.mjs';

const PLAN = `# Başlık
Görev kod: m/a
Kurallar (tüm adımlar için):
- bir kural

## Epic 1 — Bir
- [x] 1. a
  - Kapı: \`true\`

## Faz 2 — İki
- [x] 2. b

## Epic 3 — Üç
- [x] 3. c
- [x] 4. d

## Epic 4 — Dört
- [x] 5. e
- [ ] 6. f

## Epic 5 — Beş
- [x] 7. g

## Epic 6 — Altı
- Durum: analiz

## Sonraki iyileştirmeler
- madde
`;

assert.equal(ARSIV, 'PLAN-gecmis.md');

// tut=2: son iki Epic bölümü (5 ve 6) yerinde kalır; açık olan (4) ve adımsız olan (6) hiç taşınmaz
{
  const r = arsivle(PLAN, { tut: 2 });
  assert.deepEqual(r.adlar, ['## Epic 1 — Bir', '## Faz 2 — İki', '## Epic 3 — Üç']);
  assert.equal(r.tasinan.length, 3);
  for (const s of ['# Başlık', 'Görev kod: m/a', '- bir kural', '## Epic 4 — Dört', '## Epic 5 — Beş', '## Epic 6 — Altı', '## Sonraki iyileştirmeler']) assert.ok(r.kalan.includes(s), s);
  for (const s of ['## Epic 1 — Bir', '## Faz 2 — İki', '## Epic 3 — Üç']) assert.ok(!r.kalan.includes(s), s);
  assert.ok(r.kalan.indexOf('## Epic 4') < r.kalan.indexOf('## Epic 5') && r.kalan.indexOf('## Epic 5') < r.kalan.indexOf('## Sonraki'));
  assert.ok(r.tasinan[0].includes('- [x] 1. a') && r.tasinan[0].includes('Kapı: `true`'));
}
// varsayılan tut 2
assert.deepEqual(arsivle(PLAN).adlar, ['## Epic 1 — Bir', '## Faz 2 — İki', '## Epic 3 — Üç']);
// tut=0: bitmiş her Epic taşınır, açık ve adımsız kalır
{
  const r = arsivle(PLAN, { tut: 0 });
  assert.deepEqual(r.adlar, ['## Epic 1 — Bir', '## Faz 2 — İki', '## Epic 3 — Üç', '## Epic 5 — Beş']);
  assert.ok(r.kalan.includes('## Epic 4 — Dört') && r.kalan.includes('## Epic 6 — Altı'));
}

// komut satırı: taşır, ikinci koşuda bir şey yapmaz; tumPlanMetni ikisini birleştirir
{
  const D = gecici();
  writeFileSync(join(D, 'PLAN.md'), PLAN);
  const kos = (...a) => spawnSync(process.execPath, [join(KOK, 'mdk-arsiv.mjs'), D, ...a], { encoding: 'utf8' });
  let r = kos();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /taşındı: 3 Epic/);
  const arsiv = readFileSync(join(D, ARSIV), 'utf8');
  assert.ok(arsiv.startsWith('# PLAN geçmişi'));
  assert.ok(arsiv.includes('## Epic 1 — Bir') && arsiv.includes('## Epic 3 — Üç'));
  const plan1 = readFileSync(join(D, 'PLAN.md'), 'utf8');
  assert.ok(!plan1.includes('## Epic 1 — Bir') && plan1.includes('## Epic 4 — Dört'));
  r = kos();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /taşınacak Epic yok/);
  assert.equal(readFileSync(join(D, 'PLAN.md'), 'utf8'), plan1);
  assert.equal(readFileSync(join(D, ARSIV), 'utf8'), arsiv);
  // --tut 0 ile Epic 5 de taşınır, arşivin sonuna eklenir
  r = kos('--tut', '0');
  assert.match(r.stdout, /taşındı: 1 Epic/);
  const arsiv2 = readFileSync(join(D, ARSIV), 'utf8');
  assert.ok(arsiv2.startsWith(arsiv) && arsiv2.includes('## Epic 5 — Beş'));
  const tum = tumPlanMetni(D);
  for (const s of ['## Epic 1 — Bir', '## Epic 4 — Dört', '## Epic 5 — Beş', 'Görev kod: m/a']) assert.ok(tum.includes(s), s);
  assert.ok(!tum.includes('# PLAN geçmişi'));
}
// arşiv yoksa tumPlanMetni yalnız PLAN.md; PLAN.md yoksa komut çıkış 4
{
  const D = gecici();
  writeFileSync(join(D, 'PLAN.md'), PLAN);
  assert.equal(tumPlanMetni(D), PLAN);
  const B = gecici();
  const r = spawnSync(process.execPath, [join(KOK, 'mdk-arsiv.mjs'), B], { encoding: 'utf8' });
  assert.equal(r.status, 4);
  assert.ok(!existsSync(join(B, ARSIV)));
}
console.log('mdk-arsiv: tamam');
