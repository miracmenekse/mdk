// Kapı: story 234 — "Model politikası: sabit": tek model en çok 2 deneme, sonra güçlü (eskale) listesinin ilk modeli bir kez, sonra kodcu (çıkış 2)
import assert from 'node:assert/strict';
import { KOK, commit, depo, gecici, join, kos, oku, stub, writeFileSync } from './yardim.mjs';

const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;
const plan = (sabit) => [
  'Yürütücü: opencode',
  'Görev kod: m/k1, m/k2, m/k3',
  'Görev eskale: m/e1, m/e2',
  ...(sabit ? ['Model politikası: sabit'] : []),
  '', '## K', '- [ ] 1. İş', `  - Kapı: \`${VAR('cikti.txt')}\``, ''].join('\n');
const YUR = { varsayilan: 'cc', liste: [{ ad: 'cc', baslik: 'T', planlayici: ['claude', '-p', '{istem}'], roller: { kodcu: 'claude/ucuz', tasarimci: 'claude/tas' } }] };

function kosu(planMetni, govde) {
  const T = gecici(), R = join(T, 'repo');
  depo({ 'PLAN.md': planMetni }, { R }); commit(R);
  const OC = stub(T, govde);
  const yur = join(T, 'yur.json'); writeFileSync(yur, JSON.stringify(YUR));
  const s = kos(join(KOK, 'mdk-adim.mjs'), ['1'], { cwd: R, env: { STUB_DIR: T, MDK_OPENCODE: OC, MDK_YURUTUCULER: yur, POLL: '1', DENEME: '2', SURE: '30', MDK_KILIT: join(T, 'kilit') } });
  return { ...s, modeller: oku(join(T, 'modeller.log')).trim().split('\n').filter(Boolean).join(','), plan: oku(join(R, 'PLAN.md')) };
}

// Senaryo 1: sabit politika, ilk model iki denemede de geçemez → diğer kod modelleri denenmez, eskale listesinin yalnız ilk modeli bir kez
// Senaryo 2: güçlü model de geçemez → koşu biter, iş kodcuya devredilir (çıkış 2)
{
  const s = kosu(plan(true), '');
  assert.equal(s.modeller, 'm/k1,m/k1,m/e1', s.cikti);
  assert.equal(s.kod, 2, s.cikti);
  assert.match(s.plan, /^- \[ \] 1\./m);
}
// Senaryo 3: ilk model ikinci denemede geçer → story her zamanki gibi işaretlenir
{
  const s = kosu(plan(true), "if (n === 2) yaz('cikti.txt', 'x');");
  assert.equal(s.kod, 0, s.cikti);
  assert.equal(s.modeller, 'm/k1,m/k1');
  assert.match(s.plan, /^- \[x\] 1\./m);
}
// Senaryo 4: politika satırı yok → eski davranış (tüm kod modelleri sırayla, sonra tüm eskale modelleri)
{
  const s = kosu(plan(false), '');
  assert.equal(s.modeller, 'm/k1,m/k1,m/k2,m/k2,m/k3,m/k3,m/e1,m/e2', s.cikti);
  assert.equal(s.kod, 2, s.cikti);
}
console.log('sabit-model.test ok');
