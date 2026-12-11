// Kapı (PLAN adım 354): işçi worktree'si dalın "adım N kapısı:" commit'ini korur.
// mdk-isci, mdk/<no> dalında HEAD'den sonra "adım <no> kapısı:" ile başlayan commit'i bulur ve
// yeni worktree'ye cherry-pick eder; ana kopyada kapı dosyası zaten varsa hiçbir şey taşınmaz.
// mdk-isci.mjs dışa aktarılmış hazırlama işlevi sunmadığı için MDK_ISCI_YALNIZ_HAZIRLA=1 ile
// yalnız worktree hazırlanır ve alt süreç çıkar.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { KOK, commit, depo, gecici, git, join, kos, oku } from './yardim.mjs';

const ISCI = join(KOK, 'mdk-isci.mjs');
const PLAN = 'Yürütücü: opencode\nModeller: m1\n\n## K\n- [ ] 7. Yedi\n  - Kapı: `node -e "process.exit(0)"`\n';

// Geçici depo: ana dal kapı commit'inin gerisinde kalır. dalVar=false: mdk/7 dalı hiç yok.
// anaKapi=true: ana kopyada kapı dosyası zaten var. cakisma=true: ana dal ayrıca ilerler,
// cherry-pick çakışır. Kapı commit'i ayrıca ek/kanit.txt ekler; bu dosyanın worktree'ye
// gelmesi commit'in taşındığını, gelmemesi hiçbir şeyin taşınmadığını gösterir.
function kur({ anaKapi = false, dalVar = true, cakisma = false } = {}) {
  const T = gecici('isci-kapi-koru-');
  const R = join(T, 'proje');
  const dosyalar = { 'PLAN.md': PLAN };
  if (anaKapi) dosyalar['test/k7.test.mjs'] = '// ana kopya\n';
  if (cakisma) dosyalar['cakisma.txt'] = 'temel\n';
  depo(dosyalar, { R, dal: 'main' });
  const c0 = commit(R, 'c0');

  if (dalVar) {
    assert.equal(git(R, 'checkout', '-q', '-b', 'mdk/7').status, 0, 'Senaryo 1: mdk/7 dalı açılmalı');
    if (!anaKapi) {
      mkdirSync(join(R, 'test'), { recursive: true });
      writeFileSync(join(R, 'test/k7.test.mjs'), '// dal kapısı\n');
    }
    mkdirSync(join(R, 'ek'), { recursive: true });
    writeFileSync(join(R, 'ek/kanit.txt'), 'taşındı\n');
    if (cakisma) writeFileSync(join(R, 'cakisma.txt'), 'dal\n');
    git(R, 'add', '-A');
    const c = git(R, 'commit', '-qm', 'adım 7 kapısı: test/k7.test.mjs');
    assert.equal(c.status, 0, 'Senaryo 1: kapı commit\'i atılmalı: ' + c.stderr);
    assert.equal(git(R, 'checkout', '-q', 'main').status, 0, 'Senaryo 1: ana dala dönülmeli');
  }
  if (cakisma) {
    writeFileSync(join(R, 'cakisma.txt'), 'ana\n');
    commit(R, 'ana ilerledi');
  }
  writeFileSync(join(T, 'tuzak.mjs'), 'process.exit(3);\n');
  return { T, R, c0 };
}

const wtYol = (R) => join(R, '.mdk-log', 'wt', 'isci-7');
const hazirla = (O) => kos(ISCI, ['7'], {
  cwd: O.R,
  env: {
    MDK_ISCI_YALNIZ_HAZIRLA: '1',
    MDK_ADIM_BETIGI: join(O.T, 'tuzak.mjs'),
    MDK_KILIT: join(O.T, 'kilit'),
  },
});

// Senaryo 1: dalda kapı commit'i var, ana kopyada kapı dosyası yok → kapı dosyası yeni worktree'de bulunur.
{
  const O = kur();
  try {
    const son = hazirla(O);
    assert.equal(son.kod, 0, 'Senaryo 1: hazırlık çıkış 0 olmalı\n' + son.cikti);
    const wt = wtYol(O.R);
    assert.ok(existsSync(wt), 'Senaryo 1: worktree açılmalı');
    assert.ok(existsSync(join(wt, 'test/k7.test.mjs')), 'Senaryo 1: kapı dosyası yeni worktree\'de bulunmalı');
    assert.ok(existsSync(join(wt, 'ek/kanit.txt')), 'Senaryo 1: kapı commit\'i worktree\'ye uygulanmalı');
    assert.ok(!existsSync(join(O.R, 'test/k7.test.mjs')), 'Senaryo 1: kapı dosyası ana kopyaya taşınmamalı');
    assert.equal(git(O.R, 'rev-parse', 'HEAD').stdout.trim(), O.c0, 'Senaryo 1: ana dal HEAD değişmemeli');
  } finally {
    rmSync(O.T, { recursive: true, force: true });
  }
}

// Senaryo 1: ana kopyada kapı dosyası zaten varsa hiçbir şey taşınmaz.
{
  const O = kur({ anaKapi: true });
  try {
    const son = hazirla(O);
    assert.equal(son.kod, 0, 'Senaryo 1: hazırlık çıkış 0 olmalı\n' + son.cikti);
    const wt = wtYol(O.R);
    assert.ok(existsSync(wt), 'Senaryo 1: worktree açılmalı');
    assert.ok(existsSync(join(wt, 'test/k7.test.mjs')), 'Senaryo 1: ana kopyadaki kapı dosyası worktree\'de olmalı');
    assert.equal(oku(join(wt, 'test/k7.test.mjs')), '// ana kopya\n', 'Senaryo 1: ana kopyadaki kapı dosyası korunmalı');
    assert.ok(!existsSync(join(wt, 'ek/kanit.txt')), 'Senaryo 1: ana kopyada dosya varken kopyalama yapılmamalı');
    assert.ok(!existsSync(join(O.R, 'ek/kanit.txt')), 'Senaryo 1: ana kopyaya bir şey taşınmamalı');
    assert.equal(git(O.R, 'rev-parse', 'HEAD').stdout.trim(), O.c0, 'Senaryo 1: ana dal HEAD değişmemeli');
  } finally {
    rmSync(O.T, { recursive: true, force: true });
  }
}

// Senaryo 1: sınır — mdk/7 dalı yoksa kapı commit'i aranmaz, hazırlık yine worktree açar.
{
  const O = kur({ dalVar: false });
  try {
    const son = hazirla(O);
    assert.equal(son.kod, 0, 'Senaryo 1: dal yokken hazırlık çıkış 0 olmalı\n' + son.cikti);
    const wt = wtYol(O.R);
    assert.ok(existsSync(wt), 'Senaryo 1: dal yokken de worktree açılmalı');
    assert.ok(!existsSync(join(wt, 'test/k7.test.mjs')), 'Senaryo 1: dal yokken kapı dosyası bulunmamalı');
    assert.equal(git(O.R, 'rev-parse', 'HEAD').stdout.trim(), O.c0, 'Senaryo 1: ana dal HEAD değişmemeli');
  } finally {
    rmSync(O.T, { recursive: true, force: true });
  }
}

// Senaryo 1: hata — cherry-pick çakışırsa uyarı basılır ve worktree çakışmasız (temiz) bırakılır.
{
  const O = kur({ cakisma: true });
  try {
    const anaHead = git(O.R, 'rev-parse', 'HEAD').stdout.trim();
    const son = hazirla(O);
    assert.equal(son.kod, 0, 'Senaryo 1: çakışma hazırlığı durdurmamalı\n' + son.cikti);
    assert.match(son.cikti, /uyar[ıi]/i, 'Senaryo 1: çakışmada uyarı basılmalı');
    const wt = wtYol(O.R);
    assert.ok(existsSync(wt), 'Senaryo 1: çakışmada worktree bırakılmalı');
    assert.notEqual(git(wt, 'rev-parse', '-q', '--verify', 'CHERRY_PICK_HEAD').status, 0, 'Senaryo 1: cherry-pick temizlenmeli');
    assert.equal(git(wt, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 1: worktree temiz kalmalı');
    assert.ok(!existsSync(join(wt, 'test/k7.test.mjs')), 'Senaryo 1: çakışan kapı commit\'i uygulanmamalı');
    assert.ok(!existsSync(join(wt, 'ek/kanit.txt')), 'Senaryo 1: çakışan commit\'in diğer dosyaları da uygulanmamalı');
    assert.equal(git(O.R, 'rev-parse', 'HEAD').stdout.trim(), anaHead, 'Senaryo 1: ana dal HEAD değişmemeli');
  } finally {
    rmSync(O.T, { recursive: true, force: true });
  }
}

console.log('mdk-isci-kapi-koru.test ok');
