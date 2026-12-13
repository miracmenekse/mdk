#!/usr/bin/env node
// Claude Code · ExitPlanMode kancası (story 259, adım 346).
// PreToolUse `--taslak`: plan metnini epic/<no>/plan-taslak.md'ye yazar (PLAN.md'ye dokunmaz).
// PostToolUse (kip yok): onaylanan plandaki story'leri `mdk-epic.mjs plan-onay` ile PLAN.md'ye Kabul onaylı yazar.
// Kullanım: node mdk-plan-kanca.mjs [--taslak] <epic>   (stdin: Claude Code kanca girdisi JSON)
// Yalnız Node yerleşikleri.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planStoryleri } from './mdk-plan-onay.mjs';

const burada = dirname(fileURLToPath(import.meta.url));

const argumanlar = process.argv.slice(2);
const taslakKipi = argumanlar[0] === '--taslak';

function bitir(kod, mesaj) {
  // Taslak kipi (PreToolUse) hiçbir zaman engellemez: çıkış 2 ExitPlanMode'u, yani plan onayını bloklar.
  if (taslakKipi && kod !== 0) { process.stderr.write(`${mesaj}\n`); process.exit(0); }
  if (kod === 0) process.stdout.write(mesaj);
  else process.stderr.write(`${mesaj}\n`);
  process.exit(kod);
}

const epic = taslakKipi ? argumanlar[1] : argumanlar[0];
if (!epic) bitir(2, 'kullanım: node mdk-plan-kanca.mjs [--taslak] <epic>');

let girdi;
try {
  girdi = JSON.parse(readFileSync(0, 'utf8'));
} catch (e) {
  bitir(2, `Plan okunamadı: ${e.message}`);
}

// Plan metni: etkileşimli Claude Code (2.1.337) onu tool_input'ta değil tool_response'ta verir (plan + filePath);
// SDK tool_input.plan verir. Sırayla: tool_input.plan → tool_response.plan → plan dosyası.
function planBul(g) {
  const yanit = g?.tool_response && typeof g.tool_response === 'object' ? g.tool_response : {};
  for (const aday of [g?.tool_input?.plan, yanit.plan]) if (typeof aday === 'string' && aday.trim()) return aday;
  for (const yol of [yanit.filePath, g?.tool_input?.planFilePath]) {
    if (typeof yol !== 'string') continue;
    try { return readFileSync(yol, 'utf8'); } catch { /* sıradaki */ }
  }
  return null;
}

const plan = planBul(girdi);
if (taslakKipi && plan === null) bitir(2, 'Plan okunamadı: kanca girdisinde plan metni ya da plan dosyası yok');

// Taslak kipi: planı epic/<no>/plan-taslak.md'ye yaz, plan-onay çağırma, PLAN.md'ye dokunma.
if (taslakKipi) {
  const kokDizin = girdi.cwd || process.cwd();
  const dizin = join(kokDizin, 'epic', String(epic));
  try {
    mkdirSync(dizin, { recursive: true });
    writeFileSync(join(dizin, 'plan-taslak.md'), plan);
  } catch (e) {
    bitir(2, `Plan taslağı yazılamadı: ${e.message}`);
  }
  process.exit(0);
}

// 381: Epic'in gönderilmiş planı (mdk_plan_gonder) onay bekliyorsa ExitPlanMode planı onunla karşılaştırılır.
// Aynı story bloklarıysa gönderilmiş plan, farklıysa reddedilir; story'siz/boş ExitPlanMode planında gönderilmiş plan onaylanır.
async function gonderimBekliyor(kok) {
  try {
    const { olaylariOku } = await import('./mdk-olay.mjs');
    const { indirge } = await import('./mdk-fsm.mjs');
    const ep = indirge(olaylariOku(kok).olaylar).epicler;
    const e = Array.isArray(ep) ? ep.find((x) => x.no === Number(epic)) : ep[Number(epic)];
    return Boolean(e?.planOzet);
  } catch { return false; }
}

const kokDizin = girdi.cwd || process.cwd();
const gonderimVar = await gonderimBekliyor(kokDizin);

// Gönderim yoksa plan metni zorunlu; gönderim bekliyorsa boş plan da kabul edilir (gönderilmiş plan onaylanır).
if (plan === null && !gonderimVar) bitir(2, 'Plan okunamadı: kanca girdisinde plan metni ya da plan dosyası yok');

let kaynak = 'ExitPlanMode planı';
if (gonderimVar) {
  kaynak = 'gönderilmiş plan';
  const exitStoryler = plan === null ? [] : planStoryleri(plan);
  if (exitStoryler.length) {
    let gonderilen = null;
    try { gonderilen = readFileSync(join(kokDizin, 'epic', String(epic), 'plan-gonderilen.md'), 'utf8'); } catch { /* okunamazsa karşılaştırma atlanır */ }
    if (gonderilen !== null) {
      const gonderilenStoryler = planStoryleri(gonderilen);
      const duz = (blok) => blok.replace(/\s+/g, ' ').trim();
      const a = gonderilenStoryler.map((s) => duz(s.blok));
      const b = exitStoryler.map((s) => duz(s.blok));
      if (a.length !== b.length || a.some((x, i) => x !== b[i])) {
        const aNo = gonderilenStoryler.map((s) => s.no).join(', ') || '—';
        const bNo = exitStoryler.map((s) => s.no).join(', ');
        bitir(2, `Plan farklı: gönderilmiş planın story'leri (${aNo}) ile ExitPlanMode planının story'leri (${bNo}) farklı. ExitPlanMode planını mdk_plan_gonder ile (ya da \`node mdk-epic.mjs plan-gonder ${epic} epic/${epic}/plan-taslak.md\`) yeniden gönder, ya da gönderilmiş planı uygulamada "Planı onayla" ile onayla.`);
      }
    }
  }
}

const gecici = mkdtempSync(join(tmpdir(), 'mdk-plan-'));
let r;
try {
  if (gonderimVar) {
    r = spawnSync(process.execPath, [join(burada, 'mdk-epic.mjs'), 'plan-onay', epic], { cwd: kokDizin, encoding: 'utf8' });
  } else {
  const dosya = join(gecici, 'plan.md');
  writeFileSync(dosya, plan);
  r = spawnSync(process.execPath, [join(burada, 'mdk-epic.mjs'), 'plan-onay', epic, dosya], {
    cwd: kokDizin,
    encoding: 'utf8',
  });
  }
} finally {
  rmSync(gecici, { recursive: true, force: true });
}

if (r.status === 0) {
  const ozet = (r.stdout ?? '').match(/\d+ story yazıldı/)?.[0] ?? (r.stdout ?? '').trim();
  bitir(0, JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: `Plan onaylandı (${kaynak}): ${ozet} PLAN.md'ye Kabul onaylı (mdk-epic plan-onay). Story'leri yeniden yazma; kapılarla ve koşuyla devam et.`,
    },
  }));
} else {
  const neden = (r.stderr ?? '').trim().slice(0, 500) || `çıkış ${r.status}`;
  bitir(2, `Plan onaylandı ama story'ler yazılamadı: ${neden}. Story'leri PLAN.md biçiminde (- [ ] N. + Kabul + Ne + Kapı) yeniden sun.`);
}
