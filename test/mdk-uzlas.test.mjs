// Kapı: PLAN adım 333 — koşu kaydı ve uzlaştırıcı: yarıda kalan koşu bulunur ve toparlanır.
// mdk-isci koşarken `.mdk-log/kosu/<no>.json` = { no, asama, pid, worktree, dal, nabiz } tutar, bitince siler.
// `uzlastir(kok, { canli })` (mdk-uzlas.mjs): süreci ölmüş kaydın worktree'sini siler, kaydı kaldırır ve
// story_yarida_kaldi olayını ("adım N: yarıda kaldı" commit'i) yazar → story yeniden "bekliyor". Yaşayana dokunmaz.
// Koşu yöneticisi (uygulama/kosu.mjs) açılışta `uzlas(kok)`'u bir kez çağırır.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, git, join, kos, kosArka, mkdirSync, oku, uyu, writeFileSync } from './yardim.mjs';
import { uzlastir } from '../mdk-uzlas.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';
import { kosuYoneticisi } from '../uygulama/kosu.mjs';

const ISCI = join(KOK, 'mdk-isci.mjs');
const PLAN = '## Epic 9 — Uzlaş\n- Durum: gelistirme\n\n- [ ] 7. Yedi\n  - Kapı: `node -e "0"`\n- [ ] 8. Sekiz\n  - Kapı: `node -e "0"`\n';
const kayitYolu = (R, no) => join(R, '.mdk-log', 'kosu', `${no}.json`);
const storyDurum = (R, no) => { const s = indirge(olaylariOku(R).olaylar).storyler; return (Array.isArray(s) ? s.find((x) => x.no === no) : s?.[no])?.durum; };

function kur() {
  const T = gecici('uzlas-'), R = join(T, 'proje');
  depo({ 'PLAN.md': PLAN }, { R });
  commit(R, 'c0');
  return { T, R };
}

// Senaryo 1: koşan story → kayıt aşama, pid, worktree, dal ve son nabzı gösterir; koşu bitince kayıt silinir.
{
  const { T, R } = kur();
  const betik = join(T, 'yavas-adim.mjs');
  const isaret = join(T, 'bitir');
  writeFileSync(betik, `import { existsSync } from 'node:fs';
const bitis = Date.now() + 20000;
while (!existsSync(${JSON.stringify(isaret)}) && Date.now() < bitis) await new Promise((r) => setTimeout(r, 50));
`);
  const kilit = join(T, 'kilit'); mkdirSync(kilit, { recursive: true });
  const cocuk = kosArka(ISCI, ['7'], { cwd: R, env: { MDK_ADIM_BETIGI: betik, MDK_KILIT: kilit } });
  let kayit = null;
  for (let i = 0; i < 200 && !kayit; i++) { await uyu(50); try { kayit = JSON.parse(oku(kayitYolu(R, 7))); } catch { kayit = null; } }
  assert.ok(kayit, 'Senaryo 1: koşu sırasında .mdk-log/kosu/7.json olmalı');
  assert.equal(Number(kayit.no), 7, 'Senaryo 1: no');
  assert.ok(typeof kayit.asama === 'string' && kayit.asama, 'Senaryo 1: aşama');
  assert.ok(Number.isInteger(kayit.pid) && kayit.pid > 0, 'Senaryo 1: pid');
  assert.ok(kayit.worktree && existsSync(kayit.worktree), 'Senaryo 1: worktree yolu var olmalı');
  assert.equal(kayit.dal, 'mdk/7', 'Senaryo 1: dal');
  assert.ok(Number.isFinite(kayit.nabiz) && Math.abs(Date.now() - kayit.nabiz) < 60000, 'Senaryo 1: son nabız (ms zaman damgası)');
  writeFileSync(isaret, '1');
  const r = await cocuk;
  assert.equal(r.kod, 0, 'Senaryo 1: işçi çıkış 0\n' + r.cikti);
  assert.ok(!existsSync(kayitYolu(R, 7)), 'Senaryo 1: koşu bitince kayıt silinmeli');
}

// Senaryo 2: süreci ölmüş kayıt → worktree silinir, "yarıda kaldı" olayı, story yeniden bekliyor; ağaç temiz.
{
  const { R } = kur();
  const wt = join(R, '.mdk-log', 'wt', 'isci-8');
  assert.equal(git(R, 'worktree', 'add', '-q', '-B', 'mdk/8', wt, 'HEAD').status, 0, 'Senaryo 2: hazırlık worktree');
  mkdirSync(join(R, '.mdk-log', 'kosu'), { recursive: true });
  writeFileSync(kayitYolu(R, 8), JSON.stringify({ no: 8, asama: 'kosu', pid: 999999, worktree: wt, dal: 'mdk/8', nabiz: Date.now() - 3600000 }));
  const sonuc = await uzlastir(R, { canli: () => false });
  assert.ok(!existsSync(wt), 'Senaryo 2: worktree silinmeli');
  assert.equal(git(R, 'worktree', 'list').stdout.trim().split('\n').length, 1, 'Senaryo 2: git worktree kaydı da kalkmalı');
  assert.ok(!existsSync(kayitYolu(R, 8)), 'Senaryo 2: koşu kaydı silinmeli');
  assert.ok(olaylariOku(R).olaylar.some((o) => o.tur === 'story_yarida_kaldi' && Number(o.veri?.no) === 8), 'Senaryo 2: story_yarida_kaldi olayı');
  assert.equal(storyDurum(R, 8), 'bekliyor', 'Senaryo 2: story yeniden bekliyor');
  assert.match(git(R, 'log', '-1', '--format=%s').stdout, /^adım 8: yarıda kaldı/, 'Senaryo 2: olay kendi commit\'inde');
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 2: ağaç temiz');
  assert.deepEqual((sonuc?.temizlenen || []).map(Number), [8], 'Senaryo 2: dönüşte temizlenen story listesi');
}

// Senaryo 3: yaşayan koşu → dokunulmaz.
{
  const { R } = kur();
  const wt = join(R, '.mdk-log', 'wt', 'isci-7');
  git(R, 'worktree', 'add', '-q', '-B', 'mdk/7', wt, 'HEAD');
  mkdirSync(join(R, '.mdk-log', 'kosu'), { recursive: true });
  const kayit = JSON.stringify({ no: 7, asama: 'kosu', pid: process.pid, worktree: wt, dal: 'mdk/7', nabiz: Date.now() });
  writeFileSync(kayitYolu(R, 7), kayit);
  const once = git(R, 'rev-parse', 'HEAD').stdout.trim();
  await uzlastir(R);
  assert.ok(existsSync(wt), 'Senaryo 3: yaşayan koşunun worktree\'si kalmalı');
  assert.equal(oku(kayitYolu(R, 7)), kayit, 'Senaryo 3: kayıt değişmemeli');
  assert.equal(git(R, 'rev-parse', 'HEAD').stdout.trim(), once, 'Senaryo 3: commit atılmamalı');
}

// Senaryo 4: uygulama açılır → koşu yöneticisi başlar, uzlaştırıcı bir kez çalışır.
{
  const { R } = kur();
  const cagri = [];
  kosuYoneticisi({ kok: R, mdkKok: KOK, uzlas: async (k) => { cagri.push(k); }, spawn: () => { throw new Error('koşu beklenmedi'); } });
  await uyu(50);
  assert.deepEqual(cagri, [R], 'Senaryo 4: uzlaştırıcı açılışta tam bir kez, proje köküyle çağrılmalı');
}

console.log('mdk-uzlas ok');
process.exit(0);
