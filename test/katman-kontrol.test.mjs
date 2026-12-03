// Kapı: story 229 — katman kontrolü: hazır çözüm aranmadan Epic geliştirmeye geçemez
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, gecici, git, commit } from './yardim.mjs';

const PLAN = `Yürütücü: opencode

## Epic 3 — İş
- Durum: tasarim
- [ ] 4. Bir şey
  - Kapı: \`true\`

## Sonraki iyileştirmeler
`;
function kur(is) {
  const D = gecici();
  git(D, 'init', '-q'); git(D, 'config', 'user.name', 't'); git(D, 'config', 'user.email', 't@t');
  writeFileSync(join(D, 'PLAN.md'), PLAN);
  if (is !== null) { mkdirSync(join(D, 'epic', '3'), { recursive: true }); writeFileSync(join(D, 'epic', '3', 'is.md'), is); }
  commit(D);
  return D;
}
const gelistir = (D) => spawnSync(process.execPath, [join(KOK, 'mdk-epic.mjs'), 'gelistir', '3'], { cwd: D, encoding: 'utf8' });
const red = (is, ad) => {
  const D = kur(is);
  const bas = git(D, 'rev-parse', 'HEAD').stdout;
  const r = gelistir(D);
  assert.equal(r.status, 1, `${ad}: ${r.stdout}`);
  assert.match(r.stderr, /Hazır çözüm/, ad);
  assert.equal(readFileSync(join(D, 'PLAN.md'), 'utf8'), PLAN, ad);
  assert.equal(git(D, 'rev-parse', 'HEAD').stdout, bas, ad);
};
red(null, 'is.md yok');
red('# İş\n\n## Amaç\nbir şey\n', 'bölüm yok');
red('# İş\n\n## Hazır çözüm\n\n## Kapsam\n- x\n', 'bölüm boş');
red('# İş\n\n## Hazır çözüm\n   \n', 'yalnız boşluk');

// dolu bölüm (büyük/küçük harf ve ### düzeyi farkı önemsiz) → geçer
for (const is of ['# İş\n\n## Hazır çözüm\n- Aranan: x; bulunan: yok\n', '# İş\n\n### hazır çözüm\nAider repomap alındı.\n## Kapsam\n']) {
  const D = kur(is);
  const r = gelistir(D);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(readFileSync(join(D, 'PLAN.md'), 'utf8').includes('- Durum: gelistirme'));
}
// kural planlayıcıdan bağımsız kaynakta da yazılı
assert.match(readFileSync(join(KOK, 'esit', 'planlayici.md'), 'utf8'), /Hazır çözüm/);
console.log('katman-kontrol: tamam');
