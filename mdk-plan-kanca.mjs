#!/usr/bin/env node
// Claude Code PostToolUse · ExitPlanMode kancası (story 259): onaylanan plandaki story'leri
// `mdk-epic.mjs plan-onay` ile PLAN.md'ye Kabul onaylı yazar. Tek onay: kullanıcı planı onaylayınca yeter.
// Kullanım: node mdk-plan-kanca.mjs <epic>   (stdin: Claude Code kanca girdisi JSON)
// Yalnız Node yerleşikleri.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const burada = dirname(fileURLToPath(import.meta.url));

function bitir(kod, mesaj) {
  if (kod === 0) process.stdout.write(mesaj);
  else process.stderr.write(`${mesaj}\n`);
  process.exit(kod);
}

const epic = process.argv[2];
if (!epic) bitir(2, 'kullanım: node mdk-plan-kanca.mjs <epic>');

let girdi;
try {
  girdi = JSON.parse(readFileSync(0, 'utf8'));
} catch (e) {
  bitir(2, `Plan okunamadı: ${e.message}`);
}

const plan = girdi?.tool_input?.plan;
if (typeof plan !== 'string') bitir(2, 'Plan okunamadı: tool_input.plan metin değil');

const gecici = mkdtempSync(join(tmpdir(), 'mdk-plan-'));
let r;
try {
  const dosya = join(gecici, 'plan.md');
  writeFileSync(dosya, plan);
  r = spawnSync(process.execPath, [join(burada, 'mdk-epic.mjs'), 'plan-onay', epic, dosya], {
    cwd: girdi.cwd || process.cwd(),
    encoding: 'utf8',
  });
} finally {
  rmSync(gecici, { recursive: true, force: true });
}

if (r.status === 0) {
  const ozet = (r.stdout ?? '').match(/\d+ story yazıldı/)?.[0] ?? (r.stdout ?? '').trim();
  bitir(0, JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: `Plan onaylandı: ${ozet} PLAN.md'ye Kabul onaylı (mdk-epic plan-onay). Story'leri yeniden yazma; kapılarla ve koşuyla devam et.`,
    },
  }));
} else {
  const neden = (r.stderr ?? '').trim().slice(0, 500) || `çıkış ${r.status}`;
  bitir(2, `Plan onaylandı ama story'ler yazılamadı: ${neden}. Story'leri PLAN.md biçiminde (- [ ] N. + Kabul + Ne + Kapı) yeniden sun.`);
}
