// Kapı: story 236 — mdk-orca.mjs temel işlemleri (sahte orca: MDK_ORCA). Effort hiç verilmez.
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { KOK, gecici, join, kos, oku } from './yardim.mjs';
import { orcaSahte, ayarla } from './orca-sahte.mjs';

const D = gecici('mdk-orca-');
process.env.STUB_DIR = D;
process.env.MDK_ORCA = orcaSahte(D);
const { orcaHazir, worktreeAc, isciBaslat, bitisiBekle, koordinator } = await import('../mdk-orca.mjs');
const cagrilar = () => oku(join(D, 'orca.log')).split('\n').filter(Boolean).map((s) => JSON.parse(s));
const sifirla = (o = {}) => { ayarla(D, o); rmSync(join(D, 'orca.log'), { force: true }); };
const hepsi = () => cagrilar().flat();

// Senaryo 1: Orca çalışmıyor → "Orca açık değil; orca serve ile başlat", hiçbir şey değişmez (yalnız durum sorulur)
{
  sifirla({ kapali: true });
  assert.equal(await orcaHazir(), false);
  const s = kos(join(KOK, 'mdk-orca.mjs'), ['hazir'], { cwd: D, env: { STUB_DIR: D, MDK_ORCA: process.env.MDK_ORCA } });
  assert.equal(s.kod, 4, s.cikti);
  assert.match(s.cikti, /Orca açık değil/);
  assert.match(s.cikti, /orca serve/);
  assert.ok(cagrilar().every((a) => a[0] === 'status'), 'yalnız status çağrılır');
  sifirla();
  assert.equal(await orcaHazir(), true);
  assert.ok(cagrilar()[0].includes('--json'));
  const s2 = kos(join(KOK, 'mdk-orca.mjs'), ['hazir'], { cwd: D, env: { STUB_DIR: D, MDK_ORCA: process.env.MDK_ORCA } });
  assert.equal(s2.kod, 0, s2.cikti);
}
// Senaryo 2: Orca hazır → worktree açılır; depo bir kez kaydedilir ("zaten var" hatası yok sayılır); yol ve dal döner
{
  const { depo, commit } = await import('./yardim.mjs');
  const R = depo({ 'a.txt': 'a' }); commit(R);
  sifirla({ repoVar: true });
  const w = await worktreeAc({ depo: R, ad: 'mdk-9-1' });
  assert.equal(w.yol, join(D, 'wt', 'mdk-9-1'));
  assert.equal(w.dal, 't/mdk-9-1');
  assert.equal(oku(join(w.yol, 'a.txt')), 'a');
  const c = cagrilar();
  assert.equal(c.filter((a) => a[0] === 'repo' && a[1] === 'add').length, 1);
  assert.ok(c[0].includes('--path') && c[0].includes(R));
  const wc = c.find((a) => a[0] === 'worktree' && a[1] === 'create');
  for (const x of ['--name', 'mdk-9-1', '--repo', `path:${R}`, '--setup', 'skip', '--no-parent', '--json']) assert.ok(wc.includes(x), `worktree create ${x}`);
  // koordinatör terminali: depoda bir kez açılır, sonra yeniden kullanılır
  const h1 = await koordinator(R), h2 = await koordinator(R);
  assert.equal(h1, h2);
  assert.equal(cagrilar().filter((a) => a[0] === 'terminal' && a[1] === 'create').length, 1);
}
// Senaryo 3: worktree ve model → işçi başlatılır; model iletilir, effort hiç verilmez
{
  sifirla();
  const yol = join(D, 'wt', 'mdk-9-1');
  const i = await isciBaslat({ yol, ajan: 'opencode', model: 'opencode-go/deepseek-v4.1-flash', spec: 'İş: `a` yaz\n- Kabul: x', kimden: 'term_k1' });
  assert.deepEqual({ dispatchId: i.dispatchId, runId: i.runId }, { dispatchId: 'ctx_1', runId: 'run_1' });
  const a = cagrilar().find((x) => x[0] === 'orchestration' && x[1] === 'worker-start');
  for (const x of ['--from', 'term_k1', '--worktree', `path:${yol}`, '--agent', 'opencode', '--model', 'opencode-go/deepseek-v4.1-flash', '--json']) assert.ok(a.includes(x), `worker-start ${x}`);
  assert.equal(oku(join(D, 'spec.txt')), 'İş: `a` yaz\n- Kabul: x', 'spec aynen iletilir');
  assert.ok(!hepsi().some((x) => /effort/i.test(x)), 'effort hiç verilmez');
}
// Senaryo 4: işçi bitti mesajı → sonuç ve değişen dosyalar okunur
{
  sifirla({ yaz: { 'ok.txt': 'tamam' } });
  const b = await bitisiBekle({ runId: 'run_1', zamanMs: 5000 });
  assert.deepEqual(b, { bitti: true, sonuc: 'succeeded', dosyalar: ['ok.txt'] });
  const a = cagrilar().find((x) => x[0] === 'orchestration' && x[1] === 'check');
  for (const x of ['--run', 'run_1', '--wait', '--timeout-ms', '5000', '--json']) assert.ok(a.includes(x), `check ${x}`);
}
// Senaryo 5: süre dolar → "işçi bitmedi" ({ bitti: false }), hata fırlatmaz
{
  sifirla({ bitmez: true });
  assert.equal((await bitisiBekle({ runId: 'run_1', zamanMs: 10 })).bitti, false);
  sifirla({ zamanAsimi: true });
  assert.equal((await bitisiBekle({ runId: 'run_1', zamanMs: 10 })).bitti, false);
}
console.log('mdk-orca.test ok');
