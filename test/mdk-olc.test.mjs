// Kapı: story 230 — yürütücü token ölçümü (mdk-olc.mjs), Epic 56 önce/sonra karşılaştırması için
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, gecici } from './yardim.mjs';
import { olc, medyan } from '../mdk-olc.mjs';

const adim = (input, read, output) => JSON.stringify({ type: 'step_finish', part: { type: 'step-finish', tokens: { input, output, cache: { read, write: 0 } } } });
const arac = (tool, input) => JSON.stringify({ type: 'tool_use', part: { type: 'tool', tool, state: { input } } });
const LOG1 = [
  JSON.stringify({ type: 'step_start', part: {} }),
  arac('read', { filePath: '/x/PLAN.md' }),
  adim(1000, 0, 50),
  arac('bash', { command: 'grep -n 5 PLAN.md' }),
  arac('read', { filePath: '/x/a.mjs' }),
  'bozuk satır {',
  adim(200, 1100, 30),
].join('\n');

{
  const r = olc(LOG1);
  assert.equal(r.tur, 2);
  assert.equal(r.ilkGirdi, 1000);
  assert.equal(r.toplam, 1000 + 50 + 200 + 1100 + 30);
  assert.equal(r.planOkuma, 2);
  assert.deepEqual(r.araclar, { read: 2, bash: 1 });
}
assert.deepEqual(olc(''), { tur: 0, ilkGirdi: null, toplam: 0, planOkuma: 0, araclar: {} });
assert.equal(medyan([5, 1, 3]), 3);
assert.equal(medyan([4, 1, 3, 2]), 3);
assert.equal(medyan([]), null);

// komut satırı: yalnız step_finish içeren adim*.jsonl dosyaları sayılır; --son N en yeni N dosya
{
  const D = gecici();
  const L = join(D, '.mdk-log');
  mkdirSync(L);
  writeFileSync(join(L, 'adim5-100.jsonl'), LOG1);
  writeFileSync(join(L, 'adim6-200.jsonl'), [adim(10, 0, 0)].join('\n'));
  writeFileSync(join(L, 'adim7-300.jsonl'), [adim(30, 0, 0), adim(0, 30, 0), adim(0, 60, 0)].join('\n'));
  writeFileSync(join(L, 'adim8-400.jsonl'), JSON.stringify({ event: 'init' }));
  writeFileSync(join(L, 'hakem5-1.jsonl'), adim(9999, 0, 0));
  const kos = (...a) => spawnSync(process.execPath, [join(KOK, 'mdk-olc.mjs'), D, ...a], { encoding: 'utf8' });
  let r = kos();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /adim5-100\.jsonl/);
  assert.doesNotMatch(r.stdout, /adim8-400|hakem5/);
  assert.match(r.stdout, /medyan: tur 2 · ilk girdi 30 · toplam 120 · PLAN okuyan %33 \(n=3\)/);
  r = kos('--son', '1');
  assert.match(r.stdout, /n=1\)/);
  assert.match(r.stdout, /adim7-300\.jsonl/);
  // kayıt yoksa çıkış 0 ve açıklama
  r = spawnSync(process.execPath, [join(KOK, 'mdk-olc.mjs'), gecici()], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /ölçülecek kayıt yok/);
}
console.log('mdk-olc: tamam');
