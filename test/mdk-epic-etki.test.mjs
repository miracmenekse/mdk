// Kapı: PLAN adım 353 — `mdk-epic.mjs etki <no> <yol>` Epic'e etki krokisini bağlar.
// Geçerli yol: Epic bloğuna `- Etki:` satırı yazılır ve `etki_eklendi` olayı günlüğe düşer.
// Geçersiz yol (etki/ dışı, .html değil ya da dosya yok): çıkış ≠ 0, PLAN.md değişmez.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { commit, depo, kos, KOK, oku } from './yardim.mjs';
import { olaylariOku } from '../mdk-olay.mjs';

const EPIC = join(KOK, 'mdk-epic.mjs');
const MOTOR = join(KOK, 'mdk-motor.mjs');
const PLAN = `# PLAN

## Epic 5 — Krokili
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;

// Geçici git deposu: Epic 5 planı, etki/k.html ve motor günlüğü ilk commit'te.
function kur(ek = {}) {
  const R = depo({ 'PLAN.md': PLAN, 'etki/k.html': '<!doctype html>\n<html></html>\n', ...ek });
  const m = kos(MOTOR, ['ilklendir'], { cwd: R });
  assert.equal(m.kod, 0, 'motor ilklendir çıkış 0 olmalı: ' + m.cikti);
  commit(R, 'ilk');
  return R;
}

function epicBlok(plan) {
  const bas = plan.indexOf('## Epic 5 —');
  assert.ok(bas >= 0, 'PLAN.md içinde Epic 5 bloğu olmalı');
  const son = plan.indexOf('\n## ', bas + 1);
  return son < 0 ? plan.slice(bas) : plan.slice(bas, son);
}

// Senaryo 1: geçerli yol → çıkış 0, Epic 5 bloğunda `- Etki:` satırı, `etki_eklendi` olayı.
{
  const R = kur();
  const r = kos(EPIC, ['etki', '5', 'etki/k.html'], { cwd: R });
  assert.equal(r.kod, 0, 'geçerli etki yolu çıkış 0 olmalı: ' + r.cikti);

  const plan = oku(join(R, 'PLAN.md'));
  assert.match(epicBlok(plan), /^\s*-\s+Etki:\s+etki\/k\.html\s*$/m, 'Epic 5 bloğunda `- Etki: etki/k.html` satırı olmalı');

  const olay = olaylariOku(R).olaylar.find((o) => o.tur === 'etki_eklendi');
  assert.ok(olay, '`.mdk/olaylar.jsonl` içine `etki_eklendi` olayı eklenmeli');
}

// Senaryo 2: `etki/` dışındaki yol (`../x.html`) → çıkış ≠ 0, PLAN.md değişmez.
{
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const r = kos(EPIC, ['etki', '5', '../x.html'], { cwd: R });
  assert.notEqual(r.kod, 0, 'etki/ dışındaki yol reddedilmeli: ' + r.cikti);
  assert.equal(oku(join(R, 'PLAN.md')), once, 'geçersiz yolda PLAN.md değişmemeli');
}

// Senaryo 2: `etki/` altında ama .html olmayan yol (`etki/k.txt`) → çıkış ≠ 0, PLAN.md değişmez.
{
  const R = kur({ 'etki/k.txt': 'metin\n' });
  const once = oku(join(R, 'PLAN.md'));
  const r = kos(EPIC, ['etki', '5', 'etki/k.txt'], { cwd: R });
  assert.notEqual(r.kod, 0, '.html olmayan yol reddedilmeli: ' + r.cikti);
  assert.equal(oku(join(R, 'PLAN.md')), once, 'geçersiz yolda PLAN.md değişmemeli');
}

// Senaryo 2: etki/ altında .html ama dosya yok (`etki/yok.html`) → çıkış ≠ 0, PLAN.md değişmez.
{
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const r = kos(EPIC, ['etki', '5', 'etki/yok.html'], { cwd: R });
  assert.notEqual(r.kod, 0, 'olmayan dosya reddedilmeli: ' + r.cikti);
  assert.equal(oku(join(R, 'PLAN.md')), once, 'geçersiz yolda PLAN.md değişmemeli');
}

console.log('mdk-epic-etki.test ok');
