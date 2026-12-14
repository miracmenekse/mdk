import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { cpus, homedir } from 'node:os';
import { join } from 'node:path';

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
  const sureSn = Number(beklerken ?? ortam.MDK_YUK_BEKLE ?? ortam.SURE ?? 600);
  const son = Date.now() + (Number.isFinite(sureSn) ? sureSn : 600) * 1000;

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
