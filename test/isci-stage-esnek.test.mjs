// Kapı: PLAN adım 392 — işçi birleştirmesi ilgisiz stage'li işi saklayıp geri yükler,
// yalnız çakışan kirli yollarda ve üstveri yollarında durup engeli tek satırda söyler.
import assert from 'node:assert/strict';
import { readdirSync, rmSync, statSync } from 'node:fs';
import {
  KOK, commit, depo, gecici, git, join, kos, mkdirSync, oku,
  readFileSync, writeFileSync,
} from './yardim.mjs';

const ISCI = join(KOK, 'mdk-isci.mjs');
const PLAN = `Yürütücü: opencode
Modeller: m1

## Epic 9 — Dokuz
- Durum: gelistirme

- [ ] 7. Yedi
  - Kapı: \`node -e "process.exit(0)"\`
`;

function sahteBetik(T) {
  const yol = join(T, 'sahte-adim.mjs');
  writeFileSync(yol, `import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
writeFileSync('yeni.txt', 'yeni\\n');
spawnSync('git', ['add', '-A']);
spawnSync('git', ['commit', '-qm', 'isci ' + process.argv[2]]);
`);
  return yol;
}

function kur(ek = {}) {
  const T = gecici('isci-esnek-');
  const R = join(T, 'proje');
  depo({ 'PLAN.md': PLAN, ...ek }, { R });
  commit(R, 'c0');
  const kilit = join(T, 'kilit');
  mkdirSync(kilit, { recursive: true });
  return { T, R, kilit, betik: sahteBetik(T) };
}

const calistir = (O) => kos(ISCI, ['7'], {
  cwd: O.R,
  env: { MDK_ADIM_BETIGI: O.betik, MDK_KILIT: O.kilit },
});

// ana kopyadaki kullanıcı dosyalarının bayt bayt fotoğrafı (çalışma zamanı çıktıları hariç)
function anlik(R) {
  const out = {};
  const atla = new Set(['.git', '.mdk-log', 'node_modules', 'metrikler.jsonl', 'durum.json']);
  const gez = (alt) => {
    for (const ad of readdirSync(join(R, alt)).sort()) {
      if (!alt && atla.has(ad)) continue;
      const rel = alt ? `${alt}/${ad}` : ad;
      const tam = join(R, rel);
      if (statSync(tam).isDirectory()) gez(rel);
      else out[rel] = readFileSync(tam).toString('base64');
    }
  };
  gez('');
  return out;
}
const ayni = (a, b) => {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
};
const bekleyen = (R) => {
  try { return JSON.parse(oku(join(R, '.mdk-log', 'birlesim-bekliyor.json'))); } catch { return []; }
};
const ciktiSatirlari = (r) => r.cikti.split(/\r?\n/);

const hatalar = [];
function vaka(fn) {
  try { fn(); } catch (e) { hatalar.push(e); console.log(e.message); }
}

// Senaryo 1: dalla ilgisiz stage'li iş saklanır, birleştirme yapılır, stage aynen geri yüklenir.
vaka(() => {
  const O = kur();
  writeFileSync(join(O.R, 'baska.txt'), 'baska\n');
  git(O.R, 'add', 'baska.txt');
  const oncekiBlob = git(O.R, 'rev-parse', ':baska.txt').stdout.trim();
  const cp = git(O.R, 'rev-parse', 'HEAD').stdout.trim();
  assert.equal(git(O.R, 'diff', '--cached', '--name-only').stdout.trim(), 'baska.txt', 'Senaryo 1: önkoşul baska.txt stage\'li olmalı');
  const r = calistir(O);
  assert.equal(r.kod, 0, 'Senaryo 1: ilgisiz stage\'li işle işçi çıkış 0 olmalı\n' + r.cikti);
  assert.equal(git(O.R, 'show', 'HEAD:yeni.txt').stdout, 'yeni\n', 'Senaryo 1: dalın yeni.txt\'i HEAD\'de olmalı');
  const yeniCommitler = git(O.R, 'rev-list', `${cp}..HEAD`).stdout.split('\n').filter(Boolean);
  assert.ok(yeniCommitler.length > 0, 'Senaryo 1: yeni commit oluşmalı');
  for (const sha of yeniCommitler) {
    const dosyalar = git(O.R, 'show', '--name-only', '--format=', sha).stdout.split('\n').filter(Boolean);
    assert.ok(!dosyalar.includes('baska.txt'), `Senaryo 1: yeni commit ${sha} baska.txt içermemeli`);
  }
  assert.equal(git(O.R, 'diff', '--cached', '--name-only').stdout.trim(), 'baska.txt', 'Senaryo 1: git diff --cached --name-only hâlâ baska.txt vermeli');
  assert.equal(git(O.R, 'rev-parse', ':baska.txt').stdout.trim(), oncekiBlob, 'Senaryo 1: stage\'deki blob koşu öncesiyle aynı olmalı');
  const uyari = ciktiSatirlari(r).filter((l) => l === 'UYARI: ana kopyada ilgisiz commit edilmemiş iş var (baska.txt), dokunulmadı');
  assert.equal(uyari.length, 1, 'Senaryo 1: çıktıda tek satır UYARI olmalı\n' + r.cikti);
});

// Senaryo 2: dalın değiştirdiği yeni.txt ana kopyada stage'li → çıkış 10, engel tek satırda ve kayıtta.
vaka(() => {
  const O = kur();
  writeFileSync(join(O.R, 'yeni.txt'), 'benim\n');
  git(O.R, 'add', 'yeni.txt');
  const once = anlik(O.R);
  const r = calistir(O);
  assert.equal(r.kod, 10, 'Senaryo 2: çakışan stage\'li yolda çıkış 10 olmalı\n' + r.cikti);
  const satirlar = ciktiSatirlari(r);
  assert.ok(
    satirlar.some((l) => l.includes('yeni.txt') && l.includes('commit et ya da geri al, sonra: node mdk-isci.mjs birlestir 7')),
    'Senaryo 2: çıktıda tek satırda yeni.txt engeli ve birlestir 7 çözümü olmalı\n' + r.cikti,
  );
  const kayit = bekleyen(O.R).find((x) => Number(x?.no) === 7);
  assert.ok(kayit, 'Senaryo 2: birlesim-bekliyor.json içinde 7 kaydı olmalı');
  assert.deepEqual(kayit.engel, ['yeni.txt'], 'Senaryo 2: 7 kaydının engeli ["yeni.txt"] olmalı');
  assert.ok(ayni(once, anlik(O.R)), 'Senaryo 2: ana kopya dosyaları bayt bayt aynı kalmalı');
});

// Senaryo 3: stage'li PLAN.md dal dokunmasa da engeldir.
vaka(() => {
  const O = kur();
  writeFileSync(join(O.R, 'PLAN.md'), PLAN + '\n- not: kullanıcı değişikliği\n');
  git(O.R, 'add', 'PLAN.md');
  const r = calistir(O);
  assert.equal(r.kod, 10, 'Senaryo 3: stage\'li PLAN.md ile çıkış 10 olmalı\n' + r.cikti);
  const kayit = bekleyen(O.R).find((x) => Number(x?.no) === 7);
  assert.ok(kayit, 'Senaryo 3: stage\'li PLAN.md için 7 kaydı olmalı');
  assert.ok(Array.isArray(kayit.engel) && kayit.engel.includes('PLAN.md'), 'Senaryo 3: stage\'li PLAN.md engel listesinde olmalı');
});

// Senaryo 3: kirli (stage'siz) PLAN.md dal dokunmasa da engeldir.
vaka(() => {
  const O = kur();
  writeFileSync(join(O.R, 'PLAN.md'), PLAN + '\n- not: kirli\n');
  const r = calistir(O);
  assert.equal(r.kod, 10, 'Senaryo 3: kirli PLAN.md ile çıkış 10 olmalı\n' + r.cikti);
  const kayit = bekleyen(O.R).find((x) => Number(x?.no) === 7);
  assert.ok(kayit, 'Senaryo 3: kirli PLAN.md için 7 kaydı olmalı');
  assert.ok(Array.isArray(kayit.engel) && kayit.engel.includes('PLAN.md'), 'Senaryo 3: kirli PLAN.md engel listesinde olmalı');
});

// Senaryo 4: stage'deki ilgisiz silme ve yeni ekleme birleştirme sonrası aynen korunur.
vaka(() => {
  const O = kur({ 'eski.txt': 'eski\n' });
  rmSync(join(O.R, 'eski.txt'));
  git(O.R, 'add', 'eski.txt');
  writeFileSync(join(O.R, 'taslak.txt'), 'taslak\n');
  git(O.R, 'add', 'taslak.txt');
  const once = git(O.R, 'diff', '--cached', '--name-status').stdout;
  assert.ok(/^D\teski\.txt$/m.test(once) && /^A\ttaslak\.txt$/m.test(once), 'Senaryo 4: önkoşul D eski.txt ve A taslak.txt stage\'de olmalı');
  const r = calistir(O);
  assert.equal(r.kod, 0, 'Senaryo 4: ilgisiz silme/ekleme stage\'iyle çıkış 0 olmalı\n' + r.cikti);
  assert.equal(git(O.R, 'diff', '--cached', '--name-status').stdout, once, 'Senaryo 4: git diff --cached --name-status koşu öncesiyle aynı olmalı');
  assert.equal(oku(join(O.R, 'taslak.txt')), 'taslak\n', 'Senaryo 4: taslak.txt içeriği korunmalı');
  assert.equal(git(O.R, 'show', ':taslak.txt').stdout, 'taslak\n', 'Senaryo 4: taslak.txt stage\'deki içeriği korunmalı');
  assert.equal(git(O.R, 'show', 'HEAD:yeni.txt').stdout, 'yeni\n', 'Senaryo 4: dalın yeni.txt\'i HEAD\'de olmalı');
});

if (hatalar.length) {
  console.log(`${hatalar.length} vaka başarısız`);
  throw hatalar[0];
}
console.log('isci-stage-esnek ok');
