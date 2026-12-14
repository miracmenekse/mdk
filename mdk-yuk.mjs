import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { cpus, homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const UYU = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function yukTavani(env = process.env) {
  const ham = Number.parseInt(env?.MDK_YUK_TAVAN, 10);
  const tavan = Number.isInteger(ham) && ham > 0 ? ham : Math.max(1, Math.min(3, Math.floor(cpus().length / 2)));
  return tavan;
}

export function yukDizini(env = process.env) {
  const taban = env?.MDK_KILIT || join(homedir(), '.cache', 'mdk');
  return join(taban, 'yuk');
}

function oluMu(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return true;
  try {
    process.kill(pid, 0);
    return false;
  } catch (e) {
    return e.code === 'ESRCH';
  }
}

export function yukAl({ ad = 'yuk', dizin, tavan, beklerken } = {}) {
  const ortam = process.env;
  if (ortam.MDK_YUK_TUTULU === '1') return { birak() {} };

  const hedefDizin = dizin || yukDizini(ortam);
  const yuvaTavani = Number.isFinite(Number(tavan)) && Number(tavan) > 0 ? Number(tavan) : yukTavani(ortam);
  const haberVer = typeof beklerken === 'function' ? beklerken : null;
  const sureSn = Number(haberVer ? (ortam.MDK_YUK_BEKLE ?? ortam.SURE ?? 600) : (beklerken ?? ortam.MDK_YUK_BEKLE ?? ortam.SURE ?? 600));
  const son = Date.now() + (Number.isFinite(sureSn) ? sureSn : 600) * 1000;
  let haber = false;

  mkdirSync(hedefDizin, { recursive: true });

  for (;;) {
    for (let i = 0; i < yuvaTavani; i++) {
      const yol = join(hedefDizin, `${ad}-${i}.pid`);
      try {
        writeFileSync(yol, String(process.pid), { flag: 'wx' });
        return yuvaTut(yol);
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        let pid = NaN;
        try { pid = Number.parseInt(readFileSync(yol, 'utf8').trim(), 10); } catch { continue; }
        if (!oluMu(pid)) continue;
        let tekrar = NaN;
        try { tekrar = Number.parseInt(readFileSync(yol, 'utf8').trim(), 10); } catch { continue; }
        if (tekrar !== pid || !oluMu(tekrar)) continue;
        try { unlinkSync(yol); } catch {}
        i--;
      }
    }
    if (Date.now() >= son) throw new Error(`yük yuvası boş değil (${ad}, tavan ${yuvaTavani})`);
    if (haberVer && !haber) { haber = true; haberVer(); }
    UYU(Math.min(300, Math.max(10, son - Date.now())));
  }
}

function yuvaTut(yol) {
  let birakildi = false;
  const birak = () => {
    if (birakildi) return;
    birakildi = true;
    process.removeListener('exit', birak);
    try { unlinkSync(yol); } catch {}
  };
  process.on('exit', birak);
  return { birak };
}

const e2eKosar = (env) => env?.HEPSI_HIZLI !== '1'
  || String(env?.HEPSI_YOLLAR || '').split(',').some((y) => y.trim().replace(/^\.\//, '').startsWith('uygulama/'));

function testOrtami(env) {
  const t = { ...env, MDK_INCELE_OTO: '0' };
  for (const k of ['MDK_AB', 'MDK_REHBER', 'MDK_OZDENETIM']) delete t[k];
  return t;
}

export function regresyonKos({ kok = process.cwd(), hepsi, env = process.env, beklerken } = {}) {
  const tutulan = [];
  try {
    if (e2eKosar(env)) tutulan.push(yukAl({ ad: 'e2e', tavan: 1, beklerken }));
    tutulan.push(yukAl({ beklerken }));
  } catch (e) {
    tutulan.reverse().forEach((y) => y.birak());
    return { ok: false, metin: String((e && e.message) || e), kararsiz: [] };
  }
  try {
    const cenv = { ...env, MDK_YUK_TUTULU: '1' };
    const r = spawnSync(process.execPath, [hepsi], { cwd: kok, env: cenv, encoding: 'utf8', maxBuffer: 256 << 20 });
    let metin = (r.stdout || '') + (r.stderr || '');
    if (r.status === 0) return { ok: true, metin, kararsiz: [] };
    const dusen = [...metin.matchAll(/^BAŞARISIZ: (\S+)/gm)].map((m) => m[1]);
    if (!dusen.length) return { ok: false, metin, kararsiz: [] };
    const hala = dusen.filter((t) => spawnSync(process.execPath, [t], {
      cwd: kok, env: testOrtami(cenv), encoding: 'utf8', maxBuffer: 64 << 20,
    }).status !== 0);
    if (hala.length) return { ok: false, metin, kararsiz: [] };
    metin += dusen.map((t) => `KARARSIZ: ${t}`).join('\n') + '\n';
    return { ok: true, metin, kararsiz: dusen };
  } finally {
    tutulan.reverse().forEach((y) => y.birak());
  }
}
