// Kapı: PLAN adım 339 — plan gönderme aracı: plan motora tipli bir taslak olarak gelir.
// mdk_plan_gonder { epic, plan } (MCP) → `mdk-epic.mjs plan-gonder <no> <dosya>`: doğrular, epic/<no>/plan-gonderilen.md
// yazar, plan_gonderildi { no, ozet: sha256 } olayı; Epic "onay_bekliyor", story'ler PLAN'a yazılmaz.
// Onay (ExitPlanMode kancası / plan-onay <no>): gönderilmiş plan (numara kaydırmalı) yazılır; özet değiştiyse red.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { KOK, commit, depo, git, join, oku, temizEnv, uyu, writeFileSync } from './yardim.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';

const KANCA = join(KOK, 'mdk-plan-kanca.mjs');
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
const story = (no, { kapi = true } = {}) => [
  `- [ ] ${no}. Story ${no} başlığı`,
  `  - Kabul: Verilen a${no}, olunca b, beklenen c`,
  `  - Ne: \`dosya${no}.mjs\` yazılır`,
  ...(kapi ? [`  - Kapı: \`node test/s${no}.test.mjs\``] : []),
].join('\n');
const planMetni = (govde) => `# Plan\n\n## Story'ler\n\n${govde}\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n`;
const epic8 = (R) => { const d = indirge(olaylariOku(R).olaylar).epicler; return Array.isArray(d) ? d.find((e) => e.no === 8) : d[8]; };

function kur() {
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': '# iş\n' });
  commit(R, 'ilk');
  return R;
}

// MCP istemcisi: tek araç çağrısı
async function mcpArac(R, ad, args) {
  const c = spawn(process.execPath, [join(KOK, 'mdk-mcp.mjs')], { cwd: R, env: temizEnv({ MDK_PROJE: R }), stdio: ['pipe', 'pipe', 'pipe'] });
  let tampon = '';
  c.stdout.on('data', (x) => (tampon += x));
  const gonder = (o) => c.stdin.write(JSON.stringify(o) + '\n');
  gonder({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } });
  gonder({ jsonrpc: '2.0', method: 'notifications/initialized' });
  gonder({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: ad, arguments: args } });
  const t0 = Date.now();
  let yanit = null;
  while (!yanit && Date.now() - t0 < 30000) {
    for (const s of tampon.split('\n')) { try { const o = JSON.parse(s); if (o.id === 2) yanit = o; } catch {} }
    if (!yanit) await uyu(30);
  }
  c.stdin.end(); c.kill();
  return yanit?.result;
}
const kanca = (R) => spawnSync(process.execPath, [KANCA, '8'], { cwd: R, input: JSON.stringify({ cwd: R, tool_input: { plan: 'ExitPlanMode metni (gönderilmiş plan varken kullanılmaz)' } }), encoding: 'utf8', env: temizEnv() });

// Senaryo 1: MCP ile mdk_plan_gonder → olay yazılır, Epic onay bekliyor, story'ler PLAN'a yazılmaz.
const R = kur();
{
  const r = await mcpArac(R, 'mdk_plan_gonder', { epic: 8, plan: planMetni(`${story(12)}\n\n${story(13)}`) });
  assert.ok(r && !r.isError, 'Senaryo 1: araç başarılı olmalı: ' + JSON.stringify(r));
  const olay = olaylariOku(R).olaylar.find((o) => o.tur === 'plan_gonderildi');
  assert.ok(olay && Number(olay.veri.no) === 8 && /^[0-9a-f]{64}$/.test(olay.veri.ozet), 'Senaryo 1: plan_gonderildi olayı (sha256 özetli)');
  assert.equal(epic8(R)?.durum, 'onay_bekliyor', 'Senaryo 1: Epic onay bekliyor');
  assert.doesNotMatch(oku(join(R, 'PLAN.md')), /Story 13 başlığı/, 'Senaryo 1: story PLAN\'a yazılmamalı');
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 1: ağaç temiz (gönderim commit\'lendi)');
}

// Senaryo 2: eksik Kapı → araç hatayla döner ve eksik alanı söyler.
{
  const R2 = kur();
  const r = await mcpArac(R2, 'mdk_plan_gonder', { epic: 8, plan: planMetni(story(20, { kapi: false })) });
  assert.ok(r?.isError, 'Senaryo 2: hata dönmeli');
  assert.match(r.content[0].text, /story 20: Kapı eksik/, 'Senaryo 2: eksik alan söylenmeli');
  assert.ok(!olaylariOku(R2).olaylar.some((o) => o.tur === 'plan_gonderildi'), 'Senaryo 2: olay yazılmamalı');
}

// Senaryo 3: ExitPlanMode kancası → gönderilmiş plan numara kaydırmalı yazılır, Epic geliştirmede.
{
  const r = kanca(R);
  assert.equal(r.status, 0, 'Senaryo 3: kanca çıkış 0\n' + r.stderr + r.stdout);
  const plan = oku(join(R, 'PLAN.md'));
  const bolum = plan.slice(plan.indexOf('## Epic 8'), plan.indexOf('## Sonraki'));
  assert.match(bolum, /^- \[ \] 14\. Story 12 başlığı$/m, 'Senaryo 3: çakışan 12 → 14 kaydırılmış');
  assert.match(bolum, /^- \[ \] 13\. Story 13 başlığı$/m, 'Senaryo 3: çakışmayan 13 aynen kalır');
  assert.doesNotMatch(bolum, /ExitPlanMode metni/, 'Senaryo 3: kanca metni değil gönderilmiş plan yazılmalı');
  assert.equal(epic8(R)?.durum, 'gelistirme', 'Senaryo 3: Epic geliştirmede');
}

// Senaryo 4: gönderildikten sonra plan değişti (özet farklı) → onay reddedilir, yeniden gönderme istenir.
{
  const R4 = kur();
  const r = await mcpArac(R4, 'mdk_plan_gonder', { epic: 8, plan: planMetni(story(30)) });
  assert.ok(r && !r.isError, 'Senaryo 4: gönderim başarılı');
  const yol = join(R4, 'epic', '8', 'plan-gonderilen.md');
  writeFileSync(yol, oku(yol).replace('Story 30 başlığı', 'Story 30 değişti'));
  const once = oku(join(R4, 'PLAN.md'));
  const k = kanca(R4);
  assert.notEqual(k.status, 0, 'Senaryo 4: onay reddedilmeli');
  assert.match(k.stderr, /yeniden gönder/, 'Senaryo 4: yeniden gönderme istenmeli\n' + k.stderr);
  assert.equal(oku(join(R4, 'PLAN.md')), once, 'Senaryo 4: PLAN değişmemeli');
  assert.equal(epic8(R4)?.durum, 'onay_bekliyor', 'Senaryo 4: Epic hâlâ onay bekliyor');
}

console.log('plan-gonder ok');
process.exit(0);
