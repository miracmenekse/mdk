// Kapı: PLAN adım 340 — koruma kancası: Claude durum dosyalarına ve süreç komutlarına doğrudan dokunamaz.
// mdk-koruma.mjs: stdin'den Claude Code PreToolUse girdisi; yasak yol/komutta çıkış 2 + stderr neden, yoksa 0.
// uygulama/terminal.mjs kancaAyarYaz: PreToolUse'a `Edit|Write|MultiEdit|Bash` eşleşmeli mdk-koruma kancası.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { KOK, commit, depo, gecici, join, temizEnv } from './yardim.mjs';
import { terminalYoneticisi } from '../uygulama/terminal.mjs';

const KORUMA = join(KOK, 'mdk-koruma.mjs');
const R = gecici('koruma-');
const kanca = (tool_name, tool_input) => spawnSync(process.execPath, [KORUMA], { input: JSON.stringify({ hook_event_name: 'PreToolUse', cwd: R, tool_name, tool_input }), encoding: 'utf8', env: temizEnv() });
const reddet = (r, etiket) => { assert.equal(r.status, 2, `${etiket}: çıkış 2 (red)\n${r.stderr}`); assert.ok(r.stderr.trim(), `${etiket}: neden stderr'de`); };
const izin = (r, etiket) => assert.equal(r.status, 0, `${etiket}: izin verilmeli\n${r.stderr}`);

// Senaryo 1: PLAN.md, yapilacaklar.json ya da .mdk/olaylar.jsonl düzenleme → red, "mdk_plan_gonder kullan".
{
  const r = kanca('Edit', { file_path: join(R, 'PLAN.md'), old_string: 'a', new_string: 'b' });
  reddet(r, 'Senaryo 1 (Edit PLAN.md)');
  assert.match(r.stderr, /mdk_plan_gonder/, 'Senaryo 1: mdk_plan_gonder önerilmeli');
  reddet(kanca('Write', { file_path: join(R, 'yapilacaklar.json'), content: '[]' }), 'Senaryo 1 (Write yapilacaklar.json)');
  reddet(kanca('MultiEdit', { file_path: join(R, '.mdk', 'olaylar.jsonl'), edits: [] }), 'Senaryo 1 (MultiEdit olaylar)');
  reddet(kanca('Bash', { command: "sed -i '' 's/- \\[ \\] 5/- [x] 5/' PLAN.md" }), 'Senaryo 1 (Bash sed -i PLAN.md)');
  reddet(kanca('Bash', { command: 'echo x >> .mdk/olaylar.jsonl' }), 'Senaryo 1 (Bash yönlendirme)');
}

// Senaryo 2: süreç komutları ve tehlikeli git → red.
{
  reddet(kanca('Bash', { command: 'node mdk-epic.mjs gelistir 74' }), 'Senaryo 2 (gelistir)');
  reddet(kanca('Bash', { command: 'node ~/mdk/mdk-epic.mjs karar 74 onay' }), 'Senaryo 2 (karar)');
  reddet(kanca('Bash', { command: 'cd /x && node mdk-epic.mjs plan-onay 74 plan.md' }), 'Senaryo 2 (plan-onay)');
  reddet(kanca('Bash', { command: 'git cherry-pick abc123' }), 'Senaryo 2 (cherry-pick)');
  reddet(kanca('Bash', { command: 'git reset --hard HEAD~1' }), 'Senaryo 2 (reset --hard)');
}

// Senaryo 3: test dosyası yazma, mdk-epic durum, okuma → izin.
{
  izin(kanca('Write', { file_path: join(R, 'test', 'yeni.test.mjs'), content: '' }), 'Senaryo 3 (test yaz)');
  izin(kanca('Edit', { file_path: join(R, 'mdk-ornek.mjs'), old_string: 'a', new_string: 'b' }), 'Senaryo 3 (kod düzenle)');
  izin(kanca('Bash', { command: 'node mdk-epic.mjs durum' }), 'Senaryo 3 (durum)');
  izin(kanca('Bash', { command: 'grep -n "Epic 74" PLAN.md && cat yapilacaklar.json' }), 'Senaryo 3 (okuma)');
  izin(kanca('Bash', { command: 'git reset --soft HEAD' }), 'Senaryo 3 (reset --soft)');
  izin(kanca('Read', { file_path: join(R, 'PLAN.md') }), 'Senaryo 3 (Read)');
}

// Senaryo 4: oturum açılır → kanca ayarında PostToolUse'un yanında PreToolUse koruma kancası da bulunur.
{
  const P = depo({ 'PLAN.md': '# MDK\n\n## Epic 8 — A\n- Durum: analiz\n', 'epic/8/is.md': '# iş\n' });
  commit(P, 'ilk');
  const surecler = [];
  const pty = { spawn: (dosya, args) => { const s = { args, onData() {}, onExit() {}, write() {}, resize() {}, kill() {} }; surecler.push(s); return s; } };
  const y = terminalYoneticisi({ kok: P, pty, claude: '/c', mdkKok: KOK, kimlikUret: () => 'k1' });
  y.ac({ epic: 8, istem: 'planla' });
  const args = surecler[0].args;
  const ayar = JSON.parse(readFileSync(args[args.indexOf('--settings') + 1], 'utf8'));
  assert.ok(ayar.hooks?.PostToolUse?.length, 'Senaryo 4: PostToolUse duruyor');
  const koru = ayar.hooks?.PreToolUse?.find((g) => g.matcher === 'Edit|Write|MultiEdit|Bash');
  assert.ok(koru, 'Senaryo 4: PreToolUse Edit|Write|MultiEdit|Bash kancası');
  assert.match(koru.hooks?.[0]?.command ?? '', /mdk-koruma\.mjs/, 'Senaryo 4: koruma betiği');
  assert.ok(ayar.hooks.PreToolUse.some((g) => g.matcher === 'ExitPlanMode'), 'Senaryo 4: ExitPlanMode taslak kancası da duruyor');
  y.hepsiniDurdur();
}

console.log('mdk-koruma ok');
