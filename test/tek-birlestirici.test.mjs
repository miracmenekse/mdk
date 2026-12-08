// Kapı: PLAN adım 331 — tek birleştirme yolu: CLI (mdk-paralel) ve Epic dağıtıcı da işçinin birleştiricisini kullanır.
// mdk-paralel her story'yi `mdk-isci.mjs` ile koşturur (worktree, kilit, kirli ana kopyaya dokunmama, çıkış 10),
// geçenleri numara sırasıyla işçinin birleştiricisiyle ana dala alır. Yok sayılan bağ listesi tek yerde:
// `.mdk/bagla.json` (dizi), yoksa mdk-isci'deki varsayılan.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, git, join, kos, mkdirSync, oku, readFileSync, stub, writeFileSync } from './yardim.mjs';
import { readdirSync } from 'node:fs';

const PARALEL = join(KOK, 'mdk-paralel.mjs');
const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;

function kur() {
  const T = gecici('tek-bir-'), R = join(T, 'proje');
  stub(T, "for (const m of ISTEM.matchAll(/YAZ:([^ `\\n]+)/g)) { const [f, i] = m[1].split('='); yaz(f, i + '\\n'); }");
  depo({
    'PLAN.md': `Yürütücü: opencode\nModeller: m/a, m/b\n\n## Epic 9 — Tek\n- Durum: gelistirme\n\n- [ ] 1. Bir\n  - Ne: YAZ:a.txt=A\n  - Kapı: \`${VAR('a.txt')}\`\n\n- [ ] 2. İki\n  - Ne: YAZ:b.txt=B\n  - Kapı: \`${VAR('b.txt')}\`\n`,
    '.mdk/bagla.json': JSON.stringify(['ozel-bag']),
  }, { R, dal: 'main' });
  commit(R, 'c0');
  mkdirSync(join(R, 'ozel-bag'), { recursive: true });
  writeFileSync(join(R, 'ozel-bag', 'x.txt'), 'x');
  const env = { STUB_DIR: T, MDK_OPENCODE: join(T, 'opencode.mjs'), MDK_KILIT: join(T, 'kilit'), MDK_KILIT_BEKLE: '1', MDK_ONKONTROL_YOK: '1', POLL: '1', DENEME: '1', SURE: '30', MDK_HAKEM: '0' };
  return { T, R, kos: () => kos(PARALEL, ['1', '2'], { cwd: R, env }) };
}

// Senaryo 1: iki bağımsız story → işçiyle koşar ve ana dala alınır; ilgisiz kirli dosyaya dokunulmaz.
{
  const P = kur();
  writeFileSync(join(P.R, 'kullanici.txt'), 'yarım iş\n'); // ilgisiz, commit edilmemiş
  const r = P.kos();
  assert.equal(r.kod, 0, 'Senaryo 1: çıkış 0\n' + r.cikti);
  assert.equal(oku(join(P.R, 'a.txt')), 'A\n', 'Senaryo 1: story 1 ana dalda');
  assert.equal(oku(join(P.R, 'b.txt')), 'B\n', 'Senaryo 1: story 2 ana dalda');
  assert.match(oku(join(P.R, 'PLAN.md')), /^- \[x\] 1\./m, 'Senaryo 1: [x] 1');
  assert.match(oku(join(P.R, 'PLAN.md')), /^- \[x\] 2\./m, 'Senaryo 1: [x] 2');
  assert.equal(oku(join(P.R, 'kullanici.txt')), 'yarım iş\n', 'Senaryo 1: kullanıcının commit edilmemiş dosyasına dokunulmamalı');
  for (const n of [1, 2]) assert.ok(existsSync(join(P.R, '.mdk-log', `isci-${n}.log`)), `Senaryo 1: story ${n} mdk-isci ile koşmalı (isci-${n}.log)`);
  assert.equal(git(P.R, 'worktree', 'list').stdout.trim().split('\n').length, 1, 'Senaryo 1: worktree kalmamalı');
  // Senaryo 3: .mdk/bagla.json'daki bağ yok sayılanlara eklenir (tek kaynak)
  const ex = oku(join(P.R, '.git', 'info', 'exclude'));
  assert.match(ex, /^\/ozel-bag$/m, 'Senaryo 3: .mdk/bagla.json\'daki bağ info/exclude\'a yazılmalı');
}

// Senaryo 1 (kirli PLAN): ana kopyada commit edilmemiş PLAN.md değişikliği → işçi kuralı: çıkış 10, hiçbir şey alınmaz,
// kullanıcının değişikliği korunur, story'ler birleştirmeye hazır kuyruğunda bekler.
{
  const P = kur();
  const plan = oku(join(P.R, 'PLAN.md')) + '\n<!-- kullanıcı notu -->\n';
  writeFileSync(join(P.R, 'PLAN.md'), plan);
  const once = git(P.R, 'rev-parse', 'HEAD').stdout.trim();
  const r = P.kos();
  assert.equal(r.kod, 10, 'Senaryo 1: kirli PLAN.md ile çıkış 10 (birleştirmeye hazır)\n' + r.cikti);
  assert.equal(git(P.R, 'rev-parse', 'HEAD').stdout.trim(), once, 'Senaryo 1: ana dala hiçbir şey alınmamalı');
  assert.equal(oku(join(P.R, 'PLAN.md')), plan, 'Senaryo 1: kullanıcının PLAN.md değişikliği korunmalı');
  const bekleyen = JSON.parse(oku(join(P.R, '.mdk-log', 'birlesim-bekliyor.json')) || '[]').map((x) => Number(x.no)).sort();
  assert.deepEqual(bekleyen, [1, 2], 'Senaryo 1: iki story birleştirmeye hazır kuyruğunda');
}

// Senaryo 2: Epic dağıtıcı (mdk-dagit birlestir) işçiyle aynı birleştirme kilidini kullanır.
{
  const dagit = readFileSync(join(KOK, 'mdk-dagit.mjs'), 'utf8');
  const isci = readFileSync(join(KOK, 'mdk-isci.mjs'), 'utf8');
  for (const [ad, src] of [['mdk-dagit', dagit], ['mdk-isci', isci]]) {
    assert.match(src, /kilitAl\([^)]*'birlestir'\)/, `Senaryo 2: ${ad} 'birlestir' kilidini almalı`);
    assert.match(src, /MDK_KILIT/, `Senaryo 2: ${ad} kilit dizinini MDK_KILIT'ten almalı`);
  }
  const paralel = readFileSync(join(KOK, 'mdk-paralel.mjs'), 'utf8');
  assert.doesNotMatch(paralel, /cherry-pick/, 'Senaryo 2: mdk-paralel kendi birleştirmesini (cherry-pick) yapmamalı');
  assert.doesNotMatch(paralel, /worktree', 'add'/, 'Senaryo 2: mdk-paralel kendi worktree\'sini açmamalı');
}

// Senaryo 3: varsayılan bağ listesi kaynakta tek yerde.
{
  const dosyalar = readdirSync(KOK).filter((f) => /^mdk-.*\.mjs$/.test(f));
  const tanimlayan = dosyalar.filter((f) => /'uygulama\/node_modules'/.test(readFileSync(join(KOK, f), 'utf8')));
  assert.deepEqual(tanimlayan, ['mdk-isci.mjs'], 'Senaryo 3: varsayılan bağ listesi yalnız mdk-isci.mjs\'te: ' + tanimlayan.join(', '));
}

console.log('tek-birlestirici ok');
