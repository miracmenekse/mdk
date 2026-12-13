// Kapı (adım 377): modeller tükenince en iyi denemenin yaması geri alınır, ağaç temiz kalır.
// Sahte opencode kalıbı (STUB_DIR, MDK_OPENCODE, test/hepsi.mjs) mdk-adim testindeki gibidir.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, git, join, kos, mkdirSync, oku, stub, writeFileSync } from './yardim.mjs';

const RUNNER = join(KOK, 'mdk-adim.mjs');
// kapılar bash'siz de çalışsın: node -e
const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;
const KAPI = `  - Kapı: \`${VAR('cikti.txt')}\``;
const plan = (m, adim) => `Yürütücü: opencode\nModeller: ${m}\n\n## K\n- [ ] 1. İş\n${adim}\n`;
const temiz = (R) => git(R, 'status', '--porcelain').stdout === '';

// tek koşu: geçici depo + sahte opencode + regresyon kapısı; ağa çıkmaz
function kosuYap({ govde, hepsi, deneme = 1 }) {
  const T = gecici();
  const R = join(T, 'repo');
  depo({ 'PLAN.md': plan('m/a', KAPI) }, { R });
  const OC = stub(T, govde);
  mkdirSync(join(R, 'test'), { recursive: true });
  writeFileSync(join(R, 'test/hepsi.mjs'), `import fs from 'node:fs';\n${hepsi}\n`);
  commit(R);
  const SON = kos(RUNNER, ['1'], {
    cwd: R,
    env: { STUB_DIR: T, MDK_OPENCODE: OC, POLL: '1', DENEME: String(deneme), SURE: '30', MDK_KILIT: join(T, 'kilit') },
  });
  return { T, R, SON };
}

const hatalar = [];
const senaryo = (n, fn) => {
  try { fn(); } catch (e) { hatalar.push(e); console.error(e.message); }
};

// Senaryo 1: tek model + tek deneme, kapıyı geçip regresyonu bozar; modeller tükenir,
// çıkış 2 olur, yama ağaçta kalmaz (çalışma kopyası temiz) ve adım işaretsiz kalır.
senaryo(1, () => {
  const { R, SON } = kosuYap({
    govde: "yaz('cikti.txt', 'x\\n'); yaz('bozuk.txt', 'x');",
    hepsi: "if (fs.existsSync('bozuk.txt')) { console.log('BAŞARISIZ: panel/denge.test.mjs'); process.exit(1); }",
    deneme: 1,
  });
  assert.equal(SON.kod, 2, 'Senaryo 1: modeller tükenince çıkış 2');
  assert.equal(temiz(R), true, 'Senaryo 1: çalışma kopyası temiz');
  assert.equal(existsSync(join(R, 'bozuk.txt')), false, 'Senaryo 1: en iyi yama ağaçta kalmaz');
  assert.equal(existsSync(join(R, 'cikti.txt')), false, 'Senaryo 1: deneme çıktısı ağaçta kalmaz');
  assert.match(oku(join(R, 'PLAN.md')), /^- \[ \] 1\./m, 'Senaryo 1: adım işaretsiz');
});

// Senaryo 2: iki deneme; ilki regresyonu bozar, ikincisi bozanı siler; koşu sürer,
// ikinci deneme birincinin işi üzerinde başlar ve çıkış 0 olur.
senaryo(2, () => {
  const { T, R, SON } = kosuYap({
    govde: "yaz('cikti.txt', 'x\\n'); if (fs.existsSync('bozuk.txt')) { yaz(D + '/gordu.txt', '1'); fs.rmSync('bozuk.txt', { force: true }); } else yaz('bozuk.txt', 'x');",
    hepsi: "if (fs.existsSync('bozuk.txt')) { console.log('BAŞARISIZ: panel/denge.test.mjs'); process.exit(1); }",
    deneme: 2,
  });
  assert.equal(SON.kod, 0, 'Senaryo 2: koşu sürer ve çıkış 0');
  assert.equal(oku(join(T, 'gordu.txt')), '1', 'Senaryo 2: ikinci deneme birincinin işi üzerinde başlar');
  assert.match(oku(join(T, 'istem-2.txt')), /üzerinden devam/, 'Senaryo 2: ikinci istem önceki işin üzerinden devam der');
  assert.equal(existsSync(join(R, 'bozuk.txt')), false, 'Senaryo 2: ikinci deneme bozanı siler');
  assert.equal(temiz(R), true, 'Senaryo 2: başarılı koşudan sonra ağaç temiz');
});

if (hatalar.length) throw new Error(hatalar[0].message);
console.log('eskale-temiz: tamam');
