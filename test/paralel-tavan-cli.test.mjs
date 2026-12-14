// Kapı: PLAN adım 397 — CLI mdk-paralel.mjs kayan havuzla MDK_PARALEL_TAVAN'a uyar.
// MDK_PARALEL_TAVAN=1 iken iki story sırayla koşar (aralıklar çakışmaz); 'x' iken varsayılan 5 ile paralel koşar.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { KOK, commit, depo, gecici, git, join, kos, oku, stub } from './yardim.mjs';

const RUNNER = join(KOK, 'mdk-paralel.mjs');
const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;

function kur(ad) {
  const T = gecici(ad);
  const R = join(T, 'proje');
  stub(T, `
    const bas = Date.now();
    await uyu(3);
    for (const m of ISTEM.matchAll(/YAZ:(\\S+)/g)) { const [f, i] = m[1].split('='); yaz(f, i + '\\n'); }
    fs.writeFileSync(D + '/zaman-' + process.pid + '.json', JSON.stringify({ bas, bit: Date.now() }));
  `);
  depo({
    'PLAN.md': `Yürütücü: opencode\nModeller: m/a, m/b\n\n## K\n- [ ] 1. Bir\n  - Ne: YAZ:a.txt=A\n  - Kapı: \`${VAR('a.txt')}\`\n\n- [ ] 2. İki\n  - Ne: YAZ:b.txt=B\n  - Kapı: \`${VAR('b.txt')}\`\n`,
  }, { R, dal: 'main' });
  commit(R);
  return { T, R };
}

function kosu(T, R, tavan) {
  return kos(RUNNER, ['1', '2'], {
    cwd: R,
    env: {
      STUB_DIR: T,
      MDK_OPENCODE: join(T, 'opencode.mjs'),
      MDK_KILIT: join(T, 'kilit'),
      MDK_KILIT_BEKLE: '1',
      MDK_ONKONTROL_YOK: '1',
      POLL: '1',
      DENEME: '1',
      SURE: '30',
      MDK_PARALEL_TAVAN: tavan,
    },
  });
}

function araliklar(T) {
  return readdirSync(T)
    .filter((f) => /^zaman-\d+\.json$/.test(f))
    .map((f) => JSON.parse(oku(join(T, f))))
    .sort((a, b) => a.bas - b.bas);
}

// Senaryo 1
{
  const { T, R } = kur('paralel-tavan-1-');
  const SON = kosu(T, R, '1');
  const ar = araliklar(T);
  assert.equal(SON.kod, 0, `Senaryo 1: MDK_PARALEL_TAVAN=1 koşusunda çıkış 0 olmalı\n${SON.cikti}`);
  assert.equal(ar.length, 2, 'Senaryo 1: iki opencode koşusu kaydedilmeli');
  const [birinci, ikinci] = ar;
  assert.ok(birinci.bit <= ikinci.bas, `Senaryo 1: MDK_PARALEL_TAVAN=1 iken iki koşu aralığı çakışmamalı (${JSON.stringify(ar)})`);
  assert.equal(oku(join(R, 'a.txt')), 'A\n', 'Senaryo 1: birinci story ana dala alınmalı');
  assert.equal(oku(join(R, 'b.txt')), 'B\n', 'Senaryo 1: ikinci story ana dala alınmalı');
  assert.equal(git(R, 'branch', '--show-current').stdout.trim(), 'main', 'Senaryo 1: ana dal main kalmalı');
  assert.ok(/^- \[x\] 1\./m.test(oku(join(R, 'PLAN.md'))) && /^- \[x\] 2\./m.test(oku(join(R, 'PLAN.md'))), 'Senaryo 1: iki story de ana dalda [x] işaretlenmeli');
}

// Senaryo 2
{
  const { T, R } = kur('paralel-tavan-2-');
  const SON = kosu(T, R, 'x');
  const ar = araliklar(T);
  assert.equal(SON.kod, 0, `Senaryo 2: MDK_PARALEL_TAVAN='x' koşusunda çıkış 0 olmalı\n${SON.cikti}`);
  assert.equal(ar.length, 2, 'Senaryo 2: iki opencode koşusu kaydedilmeli');
  const [birinci, ikinci] = ar;
  assert.ok(birinci.bas < ikinci.bit && ikinci.bas < birinci.bit, `Senaryo 2: MDK_PARALEL_TAVAN='x' iken iki story aynı anda başlamalı (aralıklar çakışmalı: ${JSON.stringify(ar)})`);
}
