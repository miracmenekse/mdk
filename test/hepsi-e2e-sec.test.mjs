// Kapı: story 296 — hızlı regresyonda gerçek Electron açan (E2E) testler yalnız uygulama/'ya dokunan story'de koşar.
// Geçici depoda gerçek hepsi.mjs, iki sahte E2E testi (biri yardımcıyla, biri doğrudan açar) ve bir normal test bulunur.
// Sahte testler pencere açmaz, yalnız koştuklarını bir dosyaya yazar.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, denetci, gecici } from './yardim.mjs';

const { vaka, kontrol, bitir } = denetci('hepsi-e2e-sec');
const T = gecici('mdk-e2e-sec-');
mkdirSync(join(T, 'test'), { recursive: true });
copyFileSync(join(KOK, 'test', 'hepsi.mjs'), join(T, 'test', 'hepsi.mjs'));

// Bu dosyanın kendisi E2E sayılmasın diye izler parçalı yazılır.
const YARDIMCI = 'electron' + 'Ac(';
const DOGRUDAN = 'spawn(' + 'ELECTRON';
const sahte = (ad, iz) => `// ${iz ? `${iz}{} sahte E2E` : 'normal test'}\nimport { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(join(T, `kostu-${ad}`))}, '1');\n`;
writeFileSync(join(T, 'test', 'e2e-yardimci.test.mjs'), sahte('yardimci', YARDIMCI));
writeFileSync(join(T, 'test', 'e2e-dogrudan.test.mjs'), sahte('dogrudan', DOGRUDAN));
writeFileSync(join(T, 'test', 'normal.test.mjs'), sahte('normal', ''));

const kostu = (ad) => existsSync(join(T, `kostu-${ad}`));
const temizle = () => { for (const a of ['yardimci', 'dogrudan', 'normal']) rmSync(join(T, `kostu-${a}`), { force: true }); };
function kos(env) {
  temizle();
  const e = { ...process.env, ...env };
  for (const k of ['HEPSI_HIZLI', 'HEPSI_YOLLAR']) if (!(k in env)) delete e[k];
  const r = spawnSync(process.execPath, [join(T, 'test', 'hepsi.mjs')], { cwd: T, env: e, encoding: 'utf8', timeout: 60000 });
  return { kod: r.status, cikti: (r.stdout || '') + (r.stderr || '') };
}

vaka('hızlı kip, yollar uygulama/ dışında: E2E atlanır, normal test koşar');
let r = kos({ HEPSI_HIZLI: '1', HEPSI_YOLLAR: 'panel/x.mjs' });
kontrol(r.kod === 0, 'çıkış 0', r.cikti);
kontrol(kostu('normal'), 'normal test koşmalı', r.cikti);
kontrol(!kostu('yardimci'), 'yardımcıyla açan E2E atlanmalı', r.cikti);
kontrol(!kostu('dogrudan'), 'doğrudan açan E2E atlanmalı', r.cikti);
kontrol(/atlandı \(e2e, ilgisiz\): test\/e2e-yardimci\.test\.mjs/.test(r.cikti), '"atlandı (e2e, ilgisiz)" basılmalı', r.cikti);

vaka('hızlı kip, yol yok: E2E atlanır');
r = kos({ HEPSI_HIZLI: '1' });
kontrol(r.kod === 0 && kostu('normal') && !kostu('yardimci') && !kostu('dogrudan'), 'yalnız normal test koşmalı', r.cikti);

vaka('hızlı kip, yollardan biri uygulama/ altında: E2E koşar');
r = kos({ HEPSI_HIZLI: '1', HEPSI_YOLLAR: 'panel/x.mjs,uygulama/ana.mjs' });
kontrol(r.kod === 0, 'çıkış 0', r.cikti);
kontrol(kostu('yardimci') && kostu('dogrudan') && kostu('normal'), 'üç test de koşmalı', r.cikti);

vaka('tam koşu: E2E her zaman koşar');
r = kos({});
kontrol(r.kod === 0 && kostu('yardimci') && kostu('dogrudan') && kostu('normal'), 'üç test de koşmalı', r.cikti);

rmSync(T, { recursive: true, force: true });
bitir();
