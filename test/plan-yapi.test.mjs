// Kapı: adım 346 — plan taslağı yakalanır ve yapılandırılmış olarak sunulur.
// Kullanım: node test/plan-yapi.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KOK, depo, commit, oku } from './yardim.mjs';
import { terminalYoneticisi } from '../uygulama/terminal.mjs';
import { baslat } from '../panel/sunucu.mjs';

const KANCA = join(KOK, 'mdk-plan-kanca.mjs');

const BASLIK = '# Epic 8 Plan Taslağı\n\nBu Epic, plan taslağının yapılandırılması bağlamını anlatır.\n\n';
const BAGLAM = '## Bağlam\nKullanıcı plan modunda planı sunar; bağlam metni burada.\n\n';
const HAZIR = '## Hazır çözüm\n- Aranan: mevcut plan ayrıştırıcı; bulunan: yalnız story listesi; neden yetmedi: yapı yok\n\n';
const STORY13 = [
  '- [ ] 13. Story 13 başlığı',
  '  - Kabul: Verilen plan modu açık, olunca ExitPlanMode çağrılır, beklenen taslak yazılır',
  '  - Ne: `panel/plan-yapi.mjs` içinde planYapisi yazılır',
  '  - Kapı: `node test/plan-yapi.test.mjs`',
].join('\n');
const STORY14 = [
  '- [ ] 14. Story 14 başlığı',
  '  - Kabul: Verilen plan onaylı, olunca plan.md okunur, beklenen onayli yapı döner',
  '  - Ne: `panel/sunucu.mjs` içinde uç eklenir',
  '  - Kapı: `node test/plan-yapi.test.mjs`',
].join('\n');
const PLAN_METNI = `${BASLIK}${BAGLAM}${HAZIR}## Story taslağı\n\n${STORY13}\n\n${STORY14}\n`;
const BEKLENEN_SENARYOLAR = [
  'Verilen plan modu açık, olunca ExitPlanMode çağrılır, beklenen taslak yazılır',
  'Verilen plan onaylı, olunca plan.md okunur, beklenen onayli yapı döner',
];

const kabulParcalari = (k) => (Array.isArray(k) ? k : k && typeof k === 'object' ? [k] : []);

function yapiDenetle(yapi, etiket) {
  assert.ok(yapi && typeof yapi === 'object', `${etiket}: yapı nesnesi gelmeli`);
  assert.equal(typeof yapi.baglam, 'string', `${etiket}: bağlam metni gelmeli`);
  assert.match(yapi.baglam, /bağlam/i, `${etiket}: bağlam metni plan bağlamını taşımalı`);
  assert.equal(typeof yapi.hazirCozum, 'string', `${etiket}: hazır çözüm gelmeli`);
  assert.match(yapi.hazirCozum, /Aranan/, `${etiket}: hazır çözüm arananı taşımalı`);
  assert.match(yapi.hazirCozum, /bulunan/, `${etiket}: hazır çözüm bulunanı taşımalı`);
  assert.ok(Array.isArray(yapi.senaryolar), `${etiket}: senaryolar dizi olmalı`);
  assert.deepEqual(yapi.senaryolar, BEKLENEN_SENARYOLAR, `${etiket}: senaryolar kabul parçaları olmalı`);
  assert.ok(Array.isArray(yapi.storyler), `${etiket}: story'ler dizi olmalı`);
  assert.equal(yapi.storyler.length, 2, `${etiket}: iki story çıkarılmalı`);

  const s13 = yapi.storyler.find((s) => s?.no === 13);
  assert.ok(s13, `${etiket}: story 13 çıkarılmalı`);
  assert.equal(s13.baslik, 'Story 13 başlığı', `${etiket}: story 13 başlığı`);
  const k13 = kabulParcalari(s13.kabul);
  assert.equal(k13.length, 1, `${etiket}: story 13 kabulü senaryoya ayrılmalı`);
  assert.equal(k13[0].verilen, 'plan modu açık', `${etiket}: 13 verilen`);
  assert.equal(k13[0].olunca, 'ExitPlanMode çağrılır', `${etiket}: 13 olunca`);
  assert.equal(k13[0].beklenen, 'taslak yazılır', `${etiket}: 13 beklenen`);
  assert.match(String(s13.ne), /plan-yapi\.mjs/, `${etiket}: story 13 ne`);
  assert.match(String(s13.kapi), /plan-yapi\.test\.mjs/, `${etiket}: story 13 kapı`);

  const s14 = yapi.storyler.find((s) => s?.no === 14);
  assert.ok(s14, `${etiket}: story 14 çıkarılmalı`);
  assert.equal(s14.baslik, 'Story 14 başlığı', `${etiket}: story 14 başlığı`);
  const k14 = kabulParcalari(s14.kabul);
  assert.equal(k14.length, 1, `${etiket}: story 14 kabulü senaryoya ayrılmalı`);
  assert.equal(k14[0].verilen, 'plan onaylı', `${etiket}: 14 verilen`);
  assert.equal(k14[0].olunca, 'plan.md okunur', `${etiket}: 14 olunca`);
  assert.equal(k14[0].beklenen, 'onayli yapı döner', `${etiket}: 14 beklenen`);
  assert.match(String(s14.ne), /sunucu\.mjs/, `${etiket}: story 14 ne`);
  assert.match(String(s14.kapi), /plan-yapi\.test\.mjs/, `${etiket}: story 14 kapı`);
}

// Senaryo 1: plan modunda ExitPlanMode → PreToolUse kancası; plan epic/<no>/plan-taslak.md'ye yazılır, PLAN.md değişmez
{
  const PLAN_MD = '# MDK\n\n## Epic 8 — Plan taslağı\n- Durum: analiz\n';
  const R = depo({ 'PLAN.md': PLAN_MD, 'epic/8/is.md': '# iş\n' });
  commit(R, 'ilk');

  const surecler = [];
  const pty = {
    spawn: (dosya, args) => {
      const s = { args, onData() {}, onExit() {}, write() {}, resize() {}, kill() {} };
      surecler.push(s);
      return s;
    },
  };
  const y = terminalYoneticisi({ kok: R, pty, claude: '/c', mdkKok: KOK, kimlikUret: () => 'k1' });
  y.ac({ epic: 8, istem: 'planı hazırla' });
  const args = surecler[0].args;
  assert.ok(args.includes('--permission-mode') && args[args.indexOf('--permission-mode') + 1] === 'plan', 'Senaryo 1: Claude plan modunda açılmalı');
  assert.ok(args.includes('--settings'), 'Senaryo 1: kanca ayarı verilmeli');
  const ayar = JSON.parse(readFileSync(args[args.indexOf('--settings') + 1], 'utf8'));
  const pre = ayar.hooks?.PreToolUse?.find((g) => g.matcher === 'ExitPlanMode');
  assert.ok(pre, 'Senaryo 1: PreToolUse ExitPlanMode kancası eklenmeli');
  assert.equal(pre.hooks?.[0]?.type, 'command', 'Senaryo 1: kanca komut tipi');
  const komut = pre.hooks?.[0]?.command ?? '';
  assert.match(komut, /mdk-plan-kanca\.mjs/, 'Senaryo 1: kanca betiği');
  assert.match(komut, /--taslak/, 'Senaryo 1: kanca taslak kipinde');
  assert.match(komut, /\b8\b/, 'Senaryo 1: kanca Epic numarasını taşımalı');
  y.hepsiniDurdur();

  const girdi = JSON.stringify({
    session_id: 'x',
    cwd: R,
    hook_event_name: 'PreToolUse',
    tool_name: 'ExitPlanMode',
    tool_input: { plan: PLAN_METNI },
  });
  const r = spawnSync(process.execPath, [KANCA, '--taslak', '8'], { cwd: R, input: girdi, encoding: 'utf8' });
  assert.equal(r.status, 0, 'Senaryo 1: kanca çıkış 0\n' + r.stdout + r.stderr);
  assert.equal(oku(join(R, 'epic/8/plan-taslak.md')), PLAN_METNI, 'Senaryo 1: plan metni taslağa yazılmalı');
  assert.equal(oku(join(R, 'PLAN.md')), PLAN_MD, 'Senaryo 1: PLAN.md değişmemeli');
}

// Senaryo 2: plan-taslak.md varsa /api/epic?no= taslak.yapi içinde bağlam, hazır çözüm, senaryolar ve story'leri verir
{
  const kok = mkdtempSync(join(tmpdir(), 'mdk-plan-yapi-'));
  mkdirSync(join(kok, 'epic', '8'), { recursive: true });
  writeFileSync(join(kok, 'PLAN.md'), '# MDK\n\n## Epic 8 — Plan taslağı\n- Durum: analiz\n');
  writeFileSync(join(kok, 'epic', '8', 'plan-taslak.md'), PLAN_METNI);
  const s = await baslat(kok, 0);
  try {
    const r = await fetch(`http://127.0.0.1:${s.port}/api/epic?no=8`);
    assert.equal(r.status, 200, 'Senaryo 2: /api/epic 200 dönmeli');
    const j = await r.json();
    assert.ok(j.taslak && typeof j.taslak === 'object', 'Senaryo 2: taslak nesnesi gelmeli');
    yapiDenetle(j.taslak.yapi, 'Senaryo 2');
  } finally {
    await s.kapat();
  }
}

// Senaryo 3: story'de Kapı eksikse yapı çıkarılır ve uyarilar "story N: Kapı eksik" içerir
{
  const { planYapisi } = await import('../panel/plan-yapi.mjs');
  const kapisiz = '# Plan\n\n## Story taslağı\n\n- [ ] 14. Kapısız story\n  - Kabul: Verilen x, olunca y, beklenen z\n  - Ne: `panel/plan-yapi.mjs`\n';
  const yapi = planYapisi(kapisiz);
  assert.ok(Array.isArray(yapi.uyarilar), 'Senaryo 3: uyarilar dizi olmalı');
  assert.ok(yapi.uyarilar.includes('story 14: Kapı eksik'), 'Senaryo 3: eksik Kapı uyarısı gelmeli');
}

// Senaryo 4: plan onaylı ve plan.md varsa /api/epic aynı biçimde onayli.yapi verir
{
  const kok = mkdtempSync(join(tmpdir(), 'mdk-plan-onayli-'));
  mkdirSync(join(kok, 'epic', '8'), { recursive: true });
  writeFileSync(join(kok, 'PLAN.md'), '# MDK\n\n## Epic 8 — Onaylı plan\n- Durum: gelistirme\n- Onay: evet\n');
  writeFileSync(join(kok, 'epic', '8', 'plan.md'), PLAN_METNI);
  const s = await baslat(kok, 0);
  try {
    const r = await fetch(`http://127.0.0.1:${s.port}/api/epic?no=8`);
    assert.equal(r.status, 200, 'Senaryo 4: /api/epic 200 dönmeli');
    const j = await r.json();
    assert.ok(j.onayli && typeof j.onayli === 'object', 'Senaryo 4: onayli nesnesi gelmeli');
    yapiDenetle(j.onayli.yapi, 'Senaryo 4');
  } finally {
    await s.kapat();
  }
}

console.log('plan-yapi ok');
