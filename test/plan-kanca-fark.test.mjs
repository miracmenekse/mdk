// Kapı: PLAN adım 381 — onay kancası gönderilmiş planla ExitPlanMode planı farklıysa reddeder ve kaynağı söyler.
// Kullanım: node test/plan-kanca-fark.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { KOK, commit, depo, gecici, oku, temizEnv, writeFileSync } from './yardim.mjs';

const KANCA = join(KOK, 'mdk-plan-kanca.mjs');
const EPIC = join(KOK, 'mdk-epic.mjs');

const PLAN = `Yürütücü: opencode

## Epic 7 — Eski
- Durum: gelistirme

- [ ] 12. Açık story
  - Kapı: \`node -e "0"\`

## Epic 8 — Yeni iş
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;

const story = (no) => [
  `- [ ] ${no}. Story ${no} başlığı`,
  `  - Kabul: Verilen a${no}, olunca b, beklenen c`,
  `  - Ne: \`dosya${no}.mjs\` yazılır`,
  `  - Kapı: \`node test/s${no}.test.mjs\``,
].join('\n');

const planMetni = (govde, giris = '# Plan') => `${giris}\n\n## Story'ler\n\n${govde}\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n`;

const PLAN_A = planMetni(`${story(31)}\n\n${story(32)}`);
const PLAN_B = planMetni(story(41));
const PLAN_AYNI = planMetni(`${story(31)}\n\n${story(32)}`, '# Plan (açıklama değişti)');
const PLAN_B2 = planMetni(story(51));
const PLAN_STORYSIZ = '# Plan\n\nYalnız açıklama, story yok.\n';

function kur() {
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': '# iş\n' });
  commit(R, 'ilk');
  return R;
}

// Gönderim: geçici depoda doğrudan CLI (MCP gerekmez).
function gonder(R, plan) {
  const D = gecici('plan-fark-');
  const yol = join(D, 'plan.md');
  writeFileSync(yol, plan);
  return spawnSync(process.execPath, [EPIC, 'plan-gonder', '8', yol], { cwd: R, encoding: 'utf8', env: temizEnv() });
}

// ExitPlanMode PostToolUse kancası; plan null ise girdide plan metni/dosyası yok.
function kanca(R, plan) {
  const girdi = JSON.stringify({
    cwd: R, hook_event_name: 'PostToolUse', tool_name: 'ExitPlanMode',
    tool_input: plan === null ? {} : { plan }, tool_response: {},
  });
  return spawnSync(process.execPath, [KANCA, '8'], { cwd: R, input: girdi, encoding: 'utf8', env: temizEnv() });
}

const ek = (r) => JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
const epicBolum = (plan) => plan.slice(plan.indexOf('## Epic 8'), plan.indexOf('## Sonraki'));

// Senaryo 1: gönderilmiş plan A varken ExitPlanMode farklı story'li plan B ile onaylanır → çıkış 2, PLAN.md değişmez.
{
  const R = kur();
  const g = gonder(R, PLAN_A);
  assert.equal(g.status, 0, 'Senaryo 1: plan A gönderilebilmeli\n' + g.stderr);
  const once = oku(join(R, 'PLAN.md'));
  const r = kanca(R, PLAN_B);
  assert.equal(r.status, 2, 'Senaryo 1: farklı plan çıkış 2 ile reddedilmeli\n' + r.stdout + r.stderr);
  assert.equal(oku(join(R, 'PLAN.md')), once, 'Senaryo 1: red sonrası PLAN.md değişmemeli');
  assert.match(r.stderr, /farklı/, 'Senaryo 1: ileti farkı söylemeli\n' + r.stderr);
  assert.match(r.stderr, /mdk_plan_gonder/, 'Senaryo 1: yeniden gönderme yolu mdk_plan_gonder olmalı\n' + r.stderr);
  assert.match(r.stderr, /Planı onayla/, 'Senaryo 1: gönderilmiş planı onaylama yolu sunulmalı\n' + r.stderr);
  assert.match(r.stderr, /31/, 'Senaryo 1: gönderilmiş planın story numarası verilmeli\n' + r.stderr);
  assert.match(r.stderr, /41/, 'Senaryo 1: ExitPlanMode planının story numarası verilmeli\n' + r.stderr);
}

// Senaryo 2: aynı story blokları (açıklaması farklı) → çıkış 0, A yazılır, başarı kaynağı "gönderilmiş plan".
{
  const R = kur();
  const g = gonder(R, PLAN_A);
  assert.equal(g.status, 0, 'Senaryo 2: plan A gönderilebilmeli\n' + g.stderr);
  const r = kanca(R, PLAN_AYNI);
  assert.equal(r.status, 0, 'Senaryo 2: aynı story bloklu plan çıkış 0 vermeli\n' + r.stdout + r.stderr);
  const bolum = epicBolum(oku(join(R, 'PLAN.md')));
  assert.match(bolum, /^- \[ \] 31\. Story 31 başlığı$/m, 'Senaryo 2: A (gönderilmiş plan) yazılmalı');
  assert.match(bolum, /^- \[ \] 32\. Story 32 başlığı$/m, 'Senaryo 2: A ikinci story de yazılmalı');
  assert.match(ek(r), /gönderilmiş plan/, 'Senaryo 2: başarı iletisi kaynağı (gönderilmiş plan) söylemeli');
  assert.match(ek(r), /2 story/, 'Senaryo 2: yazılan "2 story" ifadesi kalmalı');
  assert.match(ek(r), /yeniden yazma/, 'Senaryo 2: "yeniden yazma" ifadesi kalmalı');
}

// Senaryo 3: bekleyen gönderim yokken ExitPlanMode planı B → çıkış 0, B yazılır, kaynak "ExitPlanMode planı".
{
  const R = kur();
  const r = kanca(R, PLAN_B2);
  assert.equal(r.status, 0, 'Senaryo 3: gönderim yokken ExitPlanMode planı çıkış 0 vermeli\n' + r.stdout + r.stderr);
  const bolum = epicBolum(oku(join(R, 'PLAN.md')));
  assert.match(bolum, /^- \[ \] 51\. Story 51 başlığı$/m, 'Senaryo 3: ExitPlanMode planı B yazılmalı');
  assert.match(ek(r), /ExitPlanMode planı/, 'Senaryo 3: başarı iletisi kaynağı (ExitPlanMode planı) söylemeli');
  assert.match(ek(r), /1 story/, 'Senaryo 3: yazılan "1 story" ifadesi kalmalı');
  assert.match(ek(r), /yeniden yazma/, 'Senaryo 3: "yeniden yazma" ifadesi kalmalı');
}

// Senaryo 4: gönderim beklerken ExitPlanMode planı boş → çıkış 0, A yazılır.
{
  const R = kur();
  const g = gonder(R, PLAN_A);
  assert.equal(g.status, 0, 'Senaryo 4: plan A gönderilebilmeli\n' + g.stderr);
  const r = kanca(R, null);
  assert.equal(r.status, 0, 'Senaryo 4: boş ExitPlanMode planında çıkış 0\n' + r.stdout + r.stderr);
  const bolum = epicBolum(oku(join(R, 'PLAN.md')));
  assert.match(bolum, /^- \[ \] 31\. Story 31 başlığı$/m, 'Senaryo 4: boş planda A (gönderilmiş plan) yazılmalı');
}

// Senaryo 4: gönderim beklerken ExitPlanMode planı story'siz → çıkış 0, A yazılır.
{
  const R = kur();
  const g = gonder(R, PLAN_A);
  assert.equal(g.status, 0, 'Senaryo 4: plan A gönderilebilmeli\n' + g.stderr);
  const r = kanca(R, PLAN_STORYSIZ);
  assert.equal(r.status, 0, 'Senaryo 4: story\'siz ExitPlanMode planında çıkış 0\n' + r.stdout + r.stderr);
  const bolum = epicBolum(oku(join(R, 'PLAN.md')));
  assert.match(bolum, /^- \[ \] 31\. Story 31 başlığı$/m, 'Senaryo 4: story\'siz planda A (gönderilmiş plan) yazılmalı');
}

console.log('plan-kanca-fark ok');
