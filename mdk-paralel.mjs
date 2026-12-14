// Kullanım (proje kökünde): mdk-paralel.mjs <no> <no>...
// Her story'yi `mdk-isci.mjs` ile kendi worktree'sinde (dal mdk/<no>) paralel koşturur; geçenleri numara sırasıyla
// işçinin birleştiricisiyle (`mdk-isci.mjs birlestir <no>`: kilit, kirli ana kopyaya dokunmama, motor olayı) ana dala alır.
// Çıkış: 0 hepsi işlendi | 2 en az bir story geçmedi (geçenler işlendi) | 9 çakışma | 10 birleştirmeye hazır
//        (ana kopyada çakışan commit edilmemiş iş var; `node mdk-isci.mjs birlestir` ile alınır) | 4 argüman yok
import { readFileSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const SELF = dirname(fileURLToPath(import.meta.url));
const ISCI = join(SELF, 'mdk-isci.mjs');
const yaz = (s) => writeSync(1, s + '\n');
const hata = (s, kod) => { writeSync(2, s + '\n'); process.exit(kod); };
const git = (...a) => spawnSync('git', a, { encoding: 'utf8', maxBuffer: 256 << 20 });
const oku = (y) => { try { return readFileSync(y, 'utf8'); } catch { return ''; } };

const args = process.argv.slice(2);
if (!args.length || !args.every((a) => /^\d+$/.test(a))) hata('kullanım: mdk-paralel.mjs <no> <no>...', 4);
const kok = git('rev-parse', '--show-toplevel');
if (kok.status !== 0) hata('git deposu değil', 4);
const ANA = kok.stdout.trim();
process.chdir(ANA);

const NOS = [...new Set(args)].sort((a, b) => Number(a) - Number(b));
const metrikSatirlari = () => oku(join(ANA, 'metrikler.jsonl')).split('\n').filter(Boolean);
const M0 = metrikSatirlari().length;
const RC = {}, SN = {}, MOD = {}, CP = {};

const tavanHam = process.env.MDK_PARALEL_TAVAN;
const tavan = /^[1-9]\d*$/.test(tavanHam ?? '') ? Number(tavanHam) : 5;

// 1) koşu: her story kendi işçisinde; geçen story birleştirilmeden bekletilir (sıra numaraya göre olsun)
let sira = 0;
const isciKos = (n) => new Promise((coz) => {
  const t0 = Date.now();
  const c = spawn(process.execPath, [ISCI, n], { cwd: ANA, env: { ...process.env, MDK_ISCI_BEKLET: '1' }, stdio: 'ignore' });
  c.on('error', () => { RC[n] = 4; SN[n] = 0; coz(); });
  c.on('exit', (k) => { RC[n] = k ?? 4; SN[n] = Math.round((Date.now() - t0) / 1000); coz(); });
});
const isci = async () => {
  while (sira < NOS.length) await isciKos(NOS[sira++]);
};
await Promise.all(Array.from({ length: Math.min(tavan, NOS.length) }, isci));

const yeni = metrikSatirlari().slice(M0);
for (const n of NOS) {
  const s = yeni.filter((l) => l.includes(`"adim":${n},`)).pop();
  let m = '-'; try { m = JSON.parse(s).model || '-'; } catch {}
  MOD[n] = m;
}

// 2) birleştirme: numara sırasıyla, tek birleştirici; çakışmada dur
let CAKISMA = '', HAZIR = false;
for (const n of NOS) {
  if (RC[n] !== 0) continue;
  const r = spawnSync(process.execPath, [ISCI, 'birlestir', n], { cwd: ANA, env: process.env, encoding: 'utf8' });
  const k = r.status ?? 4;
  if (k === 0) CP[n] = 'alındı';
  else if (k === 10) { CP[n] = 'birleştirmeye hazır'; HAZIR = true; }
  else if (k === 9) { CP[n] = 'çakıştı'; CAKISMA = n; break; }
  else CP[n] = `birleştirilemedi (${k})`;
}

const sonuc = (k) => ({ 0: 'geçti', 2: 'eskale', 4: 'ön koşul', 6: 'sağlayıcı', 8: 'kilitli', 10: 'birleştirmeye hazır' }[k] ?? `hata ${k}`);
yaz('| adım | model | sonuç | sn |');
yaz('|---|---|---|---|');
for (const n of NOS) {
  let s = sonuc(RC[n]);
  if (RC[n] === 0 && !CP[n]) s += ', işlenmedi';
  if (CP[n]) s += `, ana dala ${CP[n]}`;
  yaz(`| ${n} | ${MOD[n]} | ${s} | ${SN[n]} |`);
}
if (CAKISMA) hata(`ÇAKIŞMA: adım ${CAKISMA} (dal mdk/${CAKISMA}) ana dala alınamadı; sonraki adımlar işlenmedi`, 9);
if (HAZIR) { yaz('ana kopyada commit edilmemiş iş var: geçenler birleştirmeye hazır (node mdk-isci.mjs birlestir)'); process.exit(10); }
process.exit(NOS.every((n) => RC[n] === 0 && CP[n] === 'alındı') ? 0 : 2);
