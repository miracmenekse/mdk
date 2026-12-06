// Kapı: story 259 — tek onay terminalde: Claude Code'un plan onayından sonra (PostToolUse · ExitPlanMode)
// `mdk-plan-kanca.mjs <epic>` çalışır ve `mdk-epic.mjs plan-onay` ile story'leri Kabul onaylı yazar.
// Kullanım: node test/uygulama-plan-kanca.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, gecici, oku } from './yardim.mjs';
import { terminalYoneticisi } from '../uygulama/terminal.mjs';

const KANCA = join(KOK, 'mdk-plan-kanca.mjs');
const PLAN = `Kabul onayı: zorunlu

## Epic 7 — Eski
- Durum: gelistirme

- [x] 12. Bitmiş story
  - Kapı: \`true\`

## Epic 8 — Yeni iş
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;
const HAZIR = '# iş\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n';
const STORY = [
  '- [ ] 13. Story 13 başlığı',
  '  - Kabul: Verilen a, olunca b, beklenen c; Verilen d, olunca e, beklenen f',
  '  - Ne: `dosya13.mjs` yazılır',
  '  - Kapı: `node test/s13.test.mjs`',
].join('\n');
// Story 280: plan-onay geçerli bir sadelik öngörüsü ister
const ONGORU = '\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n';

// Claude Code'un PostToolUse kancasına verdiği girdi (stdin JSON)
const kancaGirdisi = (R, plan) => JSON.stringify({
  session_id: 'x', cwd: R, hook_event_name: 'PostToolUse', tool_name: 'ExitPlanMode',
  tool_input: { plan }, tool_response: {},
});
const kos = (R, plan) => spawnSync(process.execPath, [KANCA, '8'], { cwd: R, input: kancaGirdisi(R, plan), encoding: 'utf8' });

// Senaryo 1: onaylanan plandaki story'ler PLAN.md'ye Kabul onaylı yazılır, Claude'a sonuç bildirilir
{
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': HAZIR });
  commit(R, 'ilk');
  const r = kos(R, `# Plan\n\n## Story taslağı\n\n${STORY}\n${ONGORU}`);
  assert.equal(r.status, 0, 'çıkış 0\n' + r.stdout + r.stderr);
  const plan = oku(join(R, 'PLAN.md'));
  const bolum = plan.slice(plan.indexOf('## Epic 8'), plan.indexOf('## Sonraki'));
  assert.match(bolum, /^- \[ \] 13\. Story 13 başlığı$/m, 'story Epic 8 altında');
  assert.match(bolum, /- Kabul onayı: evet/, 'Kabul onaylı');
  assert.match(bolum, /- Durum: gelistirme/, 'Epic geliştirmeye geçti');
  const cikti = JSON.parse(r.stdout);
  assert.equal(cikti.hookSpecificOutput?.hookEventName, 'PostToolUse');
  assert.match(cikti.hookSpecificOutput?.additionalContext ?? '', /1 story/, 'Claude yazılan story sayısını görür');
  assert.match(cikti.hookSpecificOutput.additionalContext, /yeniden yazma/, 'story\'leri yeniden yazmaması söylenir');
}

// Gerçek etkileşimli Claude Code (2.1.337) planı tool_response'ta verir; tool_input boştur. Dosya yolu da yeter.
{
  for (const bicim of ['yanit', 'dosya']) {
    const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': HAZIR });
    commit(R, 'ilk');
    const metin = `# Plan\n\n${STORY}\n${ONGORU}`;
    const D = gecici('kanca-plan-');
    writeFileSync(join(D, 'plan.md'), metin);
    const yanit = bicim === 'yanit' ? { plan: metin, isAgent: false, filePath: join(D, 'yok.md') } : { filePath: join(D, 'plan.md') };
    const girdi = JSON.stringify({ cwd: R, hook_event_name: 'PostToolUse', tool_name: 'ExitPlanMode', tool_input: {}, tool_response: yanit });
    const r = spawnSync(process.execPath, [KANCA, '8'], { cwd: R, input: girdi, encoding: 'utf8' });
    assert.equal(r.status, 0, `${bicim}: çıkış 0\n` + r.stderr);
    assert.match(oku(join(R, 'PLAN.md')), /- \[ \] 13\. Story 13 başlığı[\s\S]*Kabul onayı: evet/, `${bicim}: story yazıldı`);
  }
}

// Senaryo 2: planda story yoksa PLAN.md değişmez ve Claude nedenini görür (çıkış 2: stderr Claude'a gider)
{
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': HAZIR });
  commit(R, 'ilk');
  const r = kos(R, '# Plan\n\nYalnız açıklama, story yok.\n');
  assert.equal(r.status, 2, 'çıkış 2');
  assert.match(r.stderr, /planda story yok/);
  assert.match(r.stderr, /PLAN\.md biçiminde/, 'nasıl düzelteceği söylenir');
  assert.equal(oku(join(R, 'PLAN.md')), PLAN, 'PLAN.md değişmedi');
}

// Bozuk girdi (plan yok) da çıkış 2 ve açıklama verir; çökmez
{
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': HAZIR });
  commit(R, 'ilk');
  const r = spawnSync(process.execPath, [KANCA, '8'], { cwd: R, input: '{bozuk', encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.ok(r.stderr.trim().length > 0);
}

// Terminal yöneticisi claude'u bu kancayla açar: --settings dosyasında PostToolUse · ExitPlanMode → mdk-plan-kanca.mjs <epic>
{
  const kok = gecici('kanca-terminal-');
  mkdirSync(join(kok, 'epic', '8'), { recursive: true });
  const surecler = [];
  const pty = { spawn: (dosya, args) => { const s = { args, onData() {}, onExit() {}, write() {}, resize() {}, kill() {} }; surecler.push(s); return s; } };
  const y = terminalYoneticisi({ kok, pty, claude: '/c', mdkKok: KOK, kimlikUret: () => 'k1' });
  y.ac({ epic: 8, istem: 'plan' });
  const a = surecler[0].args;
  assert.ok(a.includes('--settings'), '--settings verilir');
  const ayar = JSON.parse(readFileSync(a[a.indexOf('--settings') + 1], 'utf8'));
  const grup = ayar.hooks?.PostToolUse?.find((g) => g.matcher === 'ExitPlanMode');
  assert.ok(grup, 'ExitPlanMode kancası');
  const komut = grup.hooks[0].command;
  assert.equal(grup.hooks[0].type, 'command');
  assert.ok(komut.includes(KANCA) || komut.includes('mdk-plan-kanca.mjs'), 'kanca betiği: ' + komut);
  assert.match(komut, /\b8\b/, 'Epic no');
  // devamda da kanca vardır
  y.hepsiniDurdur();
  y.ac({ epic: 8, istem: 'x', devam: true });
  assert.ok(surecler.at(-1).args.includes('--settings'), 'devamda da kanca');
}

console.log('uygulama-plan-kanca ok');
