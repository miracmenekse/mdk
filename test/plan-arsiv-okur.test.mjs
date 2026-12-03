// Kapı: story 228 — arşive taşınan Epic'ler numaralamada ve panelde görünmeye devam eder
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, gecici, git, commit } from './yardim.mjs';
import { snapshot } from '../panel/durum.mjs';

const PLAN = `# Başlık
Görev kod: m/a

## Epic 9 — Açık
- Durum: gelistirme
- [ ] 12. iş
  - Kapı: \`true\`

## Sonraki iyileştirmeler
- madde
`;
const ARSIV = `# PLAN geçmişi (mdk-arsiv.mjs; bitmiş Epic'ler)

## Epic 11 — Eski
- [x] 10. a
- [x] 11. b
`;

const D = gecici();
git(D, 'init', '-q');
git(D, 'config', 'user.name', 't');
git(D, 'config', 'user.email', 't@t');
writeFileSync(join(D, 'PLAN.md'), PLAN);
writeFileSync(join(D, 'PLAN-gecmis.md'), ARSIV);
writeFileSync(join(D, 'is.txt'), 'is\n');
commit(D);

// panel: arşivdeki Epic ve adımları görünür, açık Epic de yerinde
{
  const s = snapshot(D);
  const eski = s.plan.kategoriler.find((k) => k.no === '11');
  assert.ok(eski, 'arşivdeki Epic 11 panelde yok');
  assert.equal(eski.adimlar.length, 2);
  assert.ok(s.plan.kategoriler.find((k) => k.no === '9'));
  assert.ok(!s.plan.kategoriler.some((k) => /PLAN geçmişi/.test(k.ad)));
}
// yeni Epic numarası arşivdeki en büyük numaradan devam eder; arşiv değişmez
{
  const r = spawnSync(process.execPath, [join(KOK, 'mdk-epic.mjs'), 'ac', 'Yeni', 'is.txt'], { cwd: D, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '12');
  assert.ok(readFileSync(join(D, 'PLAN.md'), 'utf8').includes('## Epic 12 — Yeni'));
  assert.equal(readFileSync(join(D, 'PLAN-gecmis.md'), 'utf8'), ARSIV);
}
// arşiv yoksa eski davranış
{
  const E = gecici();
  writeFileSync(join(E, 'PLAN.md'), PLAN);
  const s = snapshot(E);
  assert.deepEqual(s.plan.kategoriler.filter((k) => k.no).map((k) => k.no), ['9']);
}
console.log('plan-arsiv-okur: tamam');
