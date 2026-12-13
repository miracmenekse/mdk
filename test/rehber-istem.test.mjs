// test/rehber-istem.test.mjs (adım 386): kapı ve kod görevine kendi rehberi isteme eklenir,
// rehberler opencode skill'i olarak ~/.config/opencode/skills/ altına kurulur.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { KOK, commit, depo, gecici, join, kos, oku, stub } from './yardim.mjs';

const RUNNER = join(KOK, 'mdk-adim.mjs');
const KAYNAK = (ad) => join(KOK, 'esit', `${ad}.SKILL.md`);

// YAML başlığını at: beklenen gövde istemde aynen geçmeli.
function govde(yol) {
  const s = readFileSync(yol, 'utf8');
  const m = s.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  return (m ? s.slice(m[0].length) : s).trim();
}
const KAPI_GOVDE = govde(KAYNAK('mdk-kapi'));
const KOD_GOVDE = govde(KAYNAK('mdk-kod'));

function kur(plan, dosyalar = {}) {
  const T = gecici('rehber-istem-');
  const R = join(T, 'repo');
  depo({ 'PLAN.md': plan, ...dosyalar }, { R });
  commit(R, 'ilk');
  return { T, R };
}

function kosu(T, R, OC, ek = {}) {
  return kos(RUNNER, ['1'], {
    cwd: R,
    env: {
      STUB_DIR: T,
      MDK_OPENCODE: OC,
      MDK_YURUTUCULER: join(T, 'yurutuculer.json'),
      MDK_ANA: '',
      POLL: '1',
      DENEME: '1',
      SURE: '30',
      ILK: '20',
      MDK_KILIT: join(T, 'kilit'),
      MDK_ONKONTROL_YOK: '1',
      ...ek,
    },
  });
}

const kapiPlan = `Yürütücü: opencode
Modeller: m/kod
Görev kod: m/kod
Görev kapi: m/kapi

## K
- [ ] 1. İş
  - Ne: yeni.test.mjs yaz
  - Kapı: \`node yeni.test.mjs\`
`;

const kodPlan = `Yürütücü: opencode
Modeller: m/kod
Görev kod: m/kod

## K
- [ ] 1. İş
  - Ne: cikti.txt yaz
  - Kabul: Verilen kod görevi, olunca istem kurulur, beklenen rehber
  - Kapı: \`node yeni.test.mjs\`
`;
const GECEN_KAPI = `import { existsSync } from 'node:fs';\nprocess.exit(existsSync('cikti.txt') ? 0 : 1);\n`;

// Senaryo 1: kapı üretim görevinin isteminde mdk-kapi rehberinin gövdesi (YAML'sız) geçer
{
  const { T, R } = kur(kapiPlan);
  const r = kosu(T, R, stub(T, ''));
  const istem = oku(join(T, 'istem-1.txt'));
  assert.ok(istem.length > 0, `Senaryo 1: kapı istemi kurulmalı: ${r.cikti}`);
  assert.ok(istem.includes(KAPI_GOVDE), 'Senaryo 1: istemde esit/mdk-kapi.SKILL.md gövdesi geçmeli');
  assert.ok(istem.includes('## Rehber'), 'Senaryo 1: istemde Rehber başlığı olmalı');
  assert.ok(!istem.includes('name: mdk-kapi'), 'Senaryo 1: YAML başlığı isteme girmemeli');
}

// Senaryo 2: kod görevinin isteminde mdk-kod rehberinin gövdesi geçer, kapı rehberi geçmez
{
  const { T, R } = kur(kodPlan, { 'yeni.test.mjs': GECEN_KAPI });
  const r = kosu(T, R, stub(T, "yaz('cikti.txt', 'x\\n');"));
  const istem = oku(join(T, 'istem-1.txt'));
  assert.ok(istem.length > 0, `Senaryo 2: kod istemi kurulmalı: ${r.cikti}`);
  assert.ok(istem.includes(KOD_GOVDE), 'Senaryo 2: istemde esit/mdk-kod.SKILL.md gövdesi geçmeli');
  assert.ok(!istem.includes(KAPI_GOVDE), 'Senaryo 2: kapı rehberi istemde olmamalı');
}

// Senaryo 3: MDK_REHBER=0 iken kapı ve kod istemlerinde hiçbir rehber metni geçmez
{
  const kap = kur(kapiPlan);
  const kapR = kosu(kap.T, kap.R, stub(kap.T, ''), { MDK_REHBER: '0' });
  const kapIstem = oku(join(kap.T, 'istem-1.txt'));
  assert.ok(kapIstem.length > 0, `Senaryo 3: kapı istemi kurulmalı: ${kapR.cikti}`);
  assert.ok(!kapIstem.includes(KAPI_GOVDE), 'Senaryo 3: kapı isteminde kapı rehberi olmamalı');
  assert.ok(!kapIstem.includes(KOD_GOVDE), 'Senaryo 3: kapı isteminde kod rehberi olmamalı');
  assert.ok(!kapIstem.includes('## Rehber'), 'Senaryo 3: kapı isteminde Rehber başlığı olmamalı');

  const kod = kur(kodPlan, { 'yeni.test.mjs': GECEN_KAPI });
  const kodR = kosu(kod.T, kod.R, stub(kod.T, "yaz('cikti.txt', 'x\\n');"), { MDK_REHBER: '0' });
  const kodIstem = oku(join(kod.T, 'istem-1.txt'));
  assert.ok(kodIstem.length > 0, `Senaryo 3: kod istemi kurulmalı: ${kodR.cikti}`);
  assert.ok(!kodIstem.includes(KAPI_GOVDE), 'Senaryo 3: kod isteminde kapı rehberi olmamalı');
  assert.ok(!kodIstem.includes(KOD_GOVDE), 'Senaryo 3: kod isteminde kod rehberi olmamalı');
  assert.ok(!kodIstem.includes('## Rehber'), 'Senaryo 3: kod isteminde Rehber başlığı olmamalı');
}

// Senaryo 4: geçici HOME ile mdk-esitle iki rehberi de opencode skill'i olarak kurar
{
  const ev = gecici('rehber-ev-');
  const r = kos(join(KOK, 'mdk-esitle.mjs'), [], { cwd: KOK, env: { HOME: ev, MDK_ESITLE_EV: '' } });
  assert.equal(r.kod, 0, `Senaryo 4: mdk-esitle.mjs çıkış 0 vermeli: ${r.cikti}`);
  const hedef = (ad) => join(ev, '.config', 'opencode', 'skills', ad, 'SKILL.md');
  assert.ok(existsSync(hedef('mdk-kapi')), 'Senaryo 4: ~/.config/opencode/skills/mdk-kapi/SKILL.md kurulmalı');
  assert.ok(existsSync(hedef('mdk-kod')), 'Senaryo 4: ~/.config/opencode/skills/mdk-kod/SKILL.md kurulmalı');
  assert.equal(oku(hedef('mdk-kapi')), oku(KAYNAK('mdk-kapi')), 'Senaryo 4: kurulan kapı rehberi esit kaynağıyla aynı olmalı');
  assert.equal(oku(hedef('mdk-kod')), oku(KAYNAK('mdk-kod')), 'Senaryo 4: kurulan kod rehberi esit kaynağıyla aynı olmalı');
}

console.log('rehber-istem.test ok');
