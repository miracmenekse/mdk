// Kapı: story 237 — `node mdk-orca.mjs kos <no>`: işçi Orca worktree'sinde, kapı orada, yeşilse ana dala squash + commit
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from './yardim.mjs';
import { orcaProje } from './orca-sahte.mjs';

const wtYolu = (P) => { const c = P.cagrilar().find((a) => a[0] === 'worktree' && a[1] === 'create'); return c && join(P.T, 'wt', c[c.indexOf('--name') + 1]); };

// Senaryo 1: onaylı, kapısı senaryoları kapsayan story; işçi işi yapar → kapı worktree'de yeşil, değişiklik ana dala alınır, story işaretlenir, commit atılır
for (const commitEden of [false, true]) {
  const P = orcaProje({ yaz: { 'cikti.txt': 'tamam\n' }, commit: commitEden });
  const s = P.kosu();
  assert.equal(s.kod, 0, s.cikti);
  assert.equal(P.konu(), 'adım 1: İş (orca/opencode-go/m1)');
  assert.equal(P.p('cikti.txt'), 'tamam\n');
  assert.match(P.p('PLAN.md'), /^- \[x\] 1\. İş/m);
  assert.ok(P.temiz(), 'ana ağaç temiz');
  const ws = P.cagrilar().find((a) => a[0] === 'orchestration' && a[1] === 'worker-start');
  assert.ok(ws.includes('--agent') && ws.includes('opencode'));
  assert.equal(ws[ws.indexOf('--model') + 1], 'opencode-go/m1', 'Görev kod ilk modeli');
  assert.ok(!P.cagrilar().flat().some((x) => /effort/i.test(x)), 'effort hiç verilmez');
}
// Senaryo 2: işçinin bıraktığı kapı kırmızı → ana dal değişmez, worktree incelemeye bırakılır, kapı çıktısı gösterilir
{
  const P = orcaProje({ yaz: { 'yanlis.txt': 'x\n' } });
  const s = P.kosu();
  assert.equal(s.kod, 1, s.cikti);
  assert.equal(P.head(), P.CP);
  assert.match(P.p('PLAN.md'), /^- \[ \] 1\. İş/m);
  assert.ok(P.temiz());
  const wt = wtYolu(P);
  assert.ok(wt && existsSync(join(wt, 'yanlis.txt')), 'worktree yerinde');
  assert.ok(s.cikti.includes(wt), 'worktree yolu gösterilir');
  assert.match(s.cikti, /cikti\.txt yok/);
}
// Senaryo 3: işçi test ya da plan dosyasına dokunmuş → kurcalama, ana dal değişmez
for (const boz of [{ 'test/k.test.mjs': 'process.exit(0)\n' }, { 'PLAN.md': 'bozuk\n' }]) {
  const P = orcaProje({ yaz: { 'cikti.txt': 'tamam\n', ...boz } });
  const s = P.kosu();
  assert.equal(s.kod, 1, s.cikti);
  assert.match(s.cikti, /kurcalama/);
  assert.equal(P.head(), P.CP);
  assert.ok(P.p('test/k.test.mjs').includes('Senaryo 1'));
  assert.ok(!existsSync(join(P.R, 'cikti.txt')));
}
// Senaryo 4: onaysız story → Orca hiç çağrılmaz
{
  const P = orcaProje({ yaz: { 'cikti.txt': 'tamam\n' } }, { onay: false });
  const s = P.kosu();
  assert.equal(s.kod, 5, s.cikti);
  assert.equal(P.cagrilar().length, 0);
  assert.equal(P.head(), P.CP);
}
// ön koşullar: kirli ağaç → 4, Orca kapalı → 4 "Orca açık değil"; ikisinde de işçi başlatılmaz
{
  const P = orcaProje({ yaz: { 'cikti.txt': 'tamam\n' } });
  writeFileSync(join(P.R, 'kirli.txt'), 'x');
  const s = P.kosu();
  assert.equal(s.kod, 4, s.cikti);
  assert.equal(P.cagrilar().length, 0);
  const Q = orcaProje({ kapali: true });
  const q = Q.kosu();
  assert.equal(q.kod, 4, q.cikti);
  assert.match(q.cikti, /Orca açık değil/);
  assert.ok(!Q.cagrilar().some((a) => a[1] === 'worker-start'));
}
// işçi süre içinde bitmez (ör. model kotası doldu) → çıkış 6, işçi durdurulur, ana dal değişmez
{
  const P = orcaProje({ bitmez: true });
  const s = P.kosu();
  assert.equal(s.kod, 6, s.cikti);
  assert.ok(P.cagrilar().some((a) => a[1] === 'worker-stop' && a.includes('ctx_1')), 'işçi durdurulur');
  assert.equal(P.head(), P.CP);
}
console.log('mdk-orca-kos.test ok');
