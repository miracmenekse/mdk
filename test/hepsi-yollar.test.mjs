// Kapı: story 297 — koşturucu, story'nin Ne: yollarını hızlı regresyona HEPSI_YOLLAR ile iletir.
// Geçici depoda sahte test/hepsi.mjs aldığı HEPSI_HIZLI ve HEPSI_YOLLAR'ı dosyaya yazar; mdk-adim sahte opencode ile koşar.
import { KOK, commit, denetci, depo, gecici, join, kos, mkdirSync, oku, stub, writeFileSync } from './yardim.mjs';

const RUNNER = join(KOK, 'mdk-adim.mjs');
const { vaka, kontrol, bitir } = denetci('hepsi-yollar');
const KAPI = `  - Kapı: \`node -e "process.exit(require('fs').existsSync('cikti.txt')?0:1)"\``;

function kosu(ne) {
  const T = gecici();
  const R = join(T, 'repo');
  const plan = `Yürütücü: opencode\nModeller: m/a\n\n## K\n- [ ] 1. İş\n  - Kabul: Verilen x, olunca y, beklenen z\n  - Ne: ${ne}\n${KAPI}\n`;
  depo({ 'PLAN.md': plan }, { R });
  mkdirSync(join(R, 'test'), { recursive: true });
  const KAYIT = join(T, 'yollar.log');
  writeFileSync(join(R, 'test', 'hepsi.mjs'), `import fs from 'node:fs';\nfs.appendFileSync(${JSON.stringify(KAYIT)}, JSON.stringify({ hizli: process.env.HEPSI_HIZLI ?? null, yollar: process.env.HEPSI_YOLLAR ?? null }) + '\\n');\n`);
  commit(R);
  const OC = stub(T, "yaz('cikti.txt', 'x\\n');");
  const r = kos(RUNNER, ['1'], { cwd: R, env: { STUB_DIR: T, MDK_OPENCODE: OC, POLL: '1', DENEME: '1', SURE: '30', MDK_KILIT: join(T, 'kilit'), HEPSI_YOLLAR: 'disaridan/sizan.mjs' } });
  const kayitlar = oku(KAYIT).split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return { r, kayitlar };
}

// Senaryo 1: yollar regresyona iletilir
vaka('Ne: satırında uygulama/ yolu var: regresyon HEPSI_YOLLAR ile bu yolları alır');
let { r, kayitlar } = kosu('`uygulama/ana.mjs:1-64` ve `panel/x.mjs:3-9` değişir.');
kontrol(r.kod === 0, `mdk-adim çıkış 0 (gelen ${r.kod})`, r.cikti);
kontrol(kayitlar.length >= 1, 'hızlı regresyon en az bir kez koşmalı', r.cikti);
kontrol(kayitlar.every((k) => k.hizli === '1'), 'regresyon hızlı kipte koşmalı', JSON.stringify(kayitlar));
kontrol(kayitlar.every((k) => k.yollar === 'uygulama/ana.mjs,panel/x.mjs'), 'HEPSI_YOLLAR story yollarını virgülle taşımalı', JSON.stringify(kayitlar));

// Senaryo 1 (devam): yol yoksa HEPSI_YOLLAR boş
vaka('Ne: satırında yol yok: HEPSI_YOLLAR boş kalır (dışarıdan sızmaz)');
({ r, kayitlar } = kosu('bir şey yap'));
kontrol(r.kod === 0, `mdk-adim çıkış 0 (gelen ${r.kod})`, r.cikti);
kontrol(kayitlar.length >= 1, 'hızlı regresyon en az bir kez koşmalı', r.cikti);
kontrol(kayitlar.every((k) => !k.yollar), 'HEPSI_YOLLAR boş olmalı', JSON.stringify(kayitlar));

bitir();
