// Orca temel işlemleri: hazır mı, worktree aç, işçi başlat, bitişi bekle.
// Kullanım: node mdk-orca.mjs hazir   (hazırsa 0; değilse "Orca açık değil" + çıkış 4)
// Komut her çağrıda MDK_ORCA'dan okunur (.mjs ise node ile). Her çağrı --json; ok:false → hata nesnesi.
import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function komutCubugu() {
  const bin = process.env.MDK_ORCA || 'orca';
  return /\.m?js$/.test(bin) ? { cmd: process.execPath, on: [bin] } : { cmd: bin, on: [] };
}

// Tek Orca çağrısı; asla fırlatmaz. Dönüş: Orca'nın JSON zarfı ya da { ok:false, error }.
function orca(args, { zamanMs = 60000 } = {}) {
  const { cmd, on } = komutCubugu();
  return new Promise((coz) => {
    execFile(cmd, [...on, ...args, '--json'], { encoding: 'utf8', timeout: zamanMs, maxBuffer: 16 << 20 }, (hata, out, err) => {
      const metin = (out || '').trim();
      try {
        const veri = JSON.parse(metin);
        if (veri && typeof veri === 'object') return coz(veri);
      } catch { /* aşağıda hata nesnesi */ }
      const kod = hata && hata.killed ? 'timeout' : metin ? 'bad_output' : 'exec_failed';
      coz({ ok: false, error: { code: kod, message: (err || metin || (hata && hata.message) || 'Orca çıktısı JSON değil').slice(0, 500) } });
    });
  });
}

function hata(adim, r) {
  const e = new Error(`Orca ${adim} başarısız: ${r.error?.message || r.error?.code || 'bilinmeyen hata'}`);
  e.kod = r.error?.code;
  return e;
}

// Orca çalışıyor ve erişilebilir mi (yalnız status sorulur)
export async function orcaHazir() {
  const s = await orca(['status']);
  return s.ok === true && s.result?.runtime?.reachable === true;
}

// Depoyu kaydet (zaten kayıtlıysa sorun değil), sonra worktree aç → { yol, dal }
export async function worktreeAc({ depo, ad }) {
  const r = await orca(['repo', 'add', '--path', depo]);
  if (!r.ok && !/already/i.test(`${r.error?.code || ''} ${r.error?.message || ''}`)) throw hata('repo add', r);
  const w = await orca(['worktree', 'create', '--name', ad, '--repo', `path:${depo}`, '--setup', 'skip', '--no-parent']);
  if (!w.ok) throw hata('worktree create', w);
  return { yol: w.result.worktree.path, dal: w.result.worktree.branch };
}

// İşçiyi worktree'de başlat; spec geçici dosyadan iletilir. Effort bilerek verilmez.
export async function isciBaslat({ yol, ajan, model, spec }) {
  const dizin = mkdtempSync(join(tmpdir(), 'mdk-orca-spec-'));
  try {
    const dosya = join(dizin, 'spec.md');
    writeFileSync(dosya, spec, 'utf8');
    const r = await orca(['orchestration', 'worker-start', '--spec-file', dosya, '--worktree', `path:${yol}`, '--agent', ajan, '--model', model]);
    if (!r.ok) throw hata('worker-start', r);
    return { dispatchId: r.result.dispatchId, runId: r.result.runId };
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}

// worker_done gelene kadar bekle. Bitmezse ya da zaman aşımında fırlatmaz: { bitti:false }
export async function bitisiBekle({ runId, zamanMs = 600000 }) {
  const r = await orca(['orchestration', 'check', '--run', runId, '--wait', '--types', 'worker_done', '--timeout-ms', String(zamanMs)], { zamanMs: zamanMs + 30000 });
  if (!r.ok) return { bitti: false };
  const m = (r.result?.messages || []).find((x) => x.type === 'worker_done');
  if (!m) return { bitti: false };
  return { bitti: true, sonuc: m.payload?.outcome, dosyalar: m.payload?.filesModified || [] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv[2] === 'hazir') {
    if (await orcaHazir()) process.exit(0);
    console.log('Orca açık değil; `orca serve` ile başlat');
    process.exit(4);
  }
  console.log('Kullanım: node mdk-orca.mjs hazir');
  process.exit(1);
}
