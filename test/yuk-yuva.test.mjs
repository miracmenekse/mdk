// Kapı: PLAN adım 395 — makine çapında yük yuvası (mdk-yuk.mjs).
// Senaryo 1: MDK_YUK_TAVAN=2 ve iki yuva canlı süreçlerde dolu; üçüncü süreç biri bırakana kadar bekler, sonra alır.
// Senaryo 2: Yuva dosyasındaki PID ölüyse yukAl o yuvayı hemen geri alır.
// Senaryo 3: MDK_YUK_TUTULU=1 beklemeden boş birak döner; yuvalar dolu ve MDK_YUK_BEKLE=1 ise ~1 sn sonra 'yük yuvası' içeren hata fırlatır.
// Senaryo 4: MDK_YUK_TAVAN yok/'x'/'0' iken yukTavani max(1, min(3, floor(os.cpus().length/2))) döner.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { KOK, gecici, join, oku, uyu } from './yardim.mjs';

let modul = null;
try { modul = await import('../mdk-yuk.mjs'); } catch {}
const yukAl = modul?.yukAl;
const yukTavani = modul?.yukTavani;
const YUK_ANAHTARLARI = ['MDK_YUK_TAVAN', 'MDK_YUK_BEKLE', 'MDK_YUK_TUTULU', 'SURE'];

const canli = (pid) => {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
};

function ortamla(ek, fn) {
  const eski = {};
  for (const k of YUK_ANAHTARLARI) { eski[k] = process.env[k]; delete process.env[k]; }
  for (const [k, v] of Object.entries(ek)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
  try { return fn(); } finally {
    for (const k of YUK_ANAHTARLARI) {
      if (eski[k] === undefined) delete process.env[k]; else process.env[k] = eski[k];
    }
  }
}

function cocukOrtam(ek = {}) {
  const env = { ...process.env };
  for (const k of [...YUK_ANAHTARLARI, 'MDK_KILIT']) delete env[k];
  return { ...env, MDK_YUK_MODUL: join(KOK, 'mdk-yuk.mjs'), ...ek };
}

function cocukBetik(D) {
  const yol = join(D, 'cocuk.mjs');
  if (!existsSync(yol)) writeFileSync(yol, `import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const E = process.env;
const uyu = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const modul = await import(pathToFileURL(E.MDK_YUK_MODUL).href);
if (typeof modul.yukAl !== 'function') { fs.writeFileSync(E.HATA, 'yukAl yok'); process.exit(8); }
if (E.STARTED) fs.writeFileSync(E.STARTED, String(Date.now()));
const sec = { ad: E.AD || 'yuk', dizin: E.DIZIN };
if (E.TAVAN) sec.tavan = Number(E.TAVAN);
let yuk;
try { yuk = modul.yukAl(sec); } catch (e) { fs.writeFileSync(E.HATA, String(e && e.message || e)); process.exit(7); }
if (E.READY) fs.writeFileSync(E.READY, String(process.pid));
if (E.ACQUIRED) fs.writeFileSync(E.ACQUIRED, String(Date.now()));
if (E.HOLD_FOR_RELEASE) {
  while (!fs.existsSync(E.HOLD_FOR_RELEASE)) uyu(50);
  if (E.RELEASED) fs.writeFileSync(E.RELEASED, String(Date.now()));
}
if (E.HOLD_MS) uyu(Number(E.HOLD_MS));
yuk.birak();
`);
  return yol;
}

function cocukBaslat(T, betik, ek) {
  const c = spawn(process.execPath, [betik], { cwd: T, env: cocukOrtam(ek), stdio: ['ignore', 'pipe', 'pipe'] });
  let cikti = '';
  c.stdout.on('data', (x) => (cikti += x));
  c.stderr.on('data', (x) => (cikti += x));
  const kapanma = new Promise((coz) => c.on('close', (kod) => coz({ kod, cikti })));
  return { c, kapanma, cikti: () => cikti };
}

async function bekleDosya(yol, ms = 5000) {
  const son = Date.now() + ms;
  while (Date.now() < son) {
    if (existsSync(yol)) return true;
    await uyu(25);
  }
  return existsSync(yol);
}

async function bitirCocuk(c, ms = 5000) {
  return Promise.race([c.kapanma, uyu(ms).then(() => null)]);
}

// Senaryo 1: MDK_YUK_TAVAN=2 ve iki yuva canlı süreçlerde dolu; üçüncü süreç biri bırakana kadar bekler, sonra alır.
{
  assert.equal(typeof yukAl, 'function', 'Senaryo 1: mdk-yuk.mjs yukAl dışa aktarmalı');
  const D = gecici('mdk-yuk-s1-');
  const betik = cocukBetik(D);
  const dizin = join(D, 'yuva');
  const cocuklar = [];
  try {
    const a = cocukBaslat(D, betik, {
      DIZIN: dizin, AD: 's1', MDK_YUK_TAVAN: '2', MDK_YUK_BEKLE: '10',
      READY: join(D, 'a.ready'), HOLD_FOR_RELEASE: join(D, 'a.git'), RELEASED: join(D, 'a.rel'),
      STARTED: join(D, 'a.started'), HATA: join(D, 'a.hata'),
    });
    cocuklar.push(a);
    assert.ok(await bekleDosya(join(D, 'a.ready')), 'Senaryo 1: birinci canlı süreç yuva almalı');

    const b = cocukBaslat(D, betik, {
      DIZIN: dizin, AD: 's1', MDK_YUK_TAVAN: '2', MDK_YUK_BEKLE: '10',
      READY: join(D, 'b.ready'), HOLD_FOR_RELEASE: join(D, 'b.git'), RELEASED: join(D, 'b.rel'),
      STARTED: join(D, 'b.started'), HATA: join(D, 'b.hata'),
    });
    cocuklar.push(b);
    assert.ok(await bekleDosya(join(D, 'b.ready')), 'Senaryo 1: ikinci canlı süreç ikinci yuvayı almalı');

    const pidDosyalari = readdirSync(dizin).filter((f) => /^s1-\d+\.pid$/.test(f));
    const pids = pidDosyalari.map((f) => Number(oku(join(dizin, f)).trim()));
    assert.equal(pidDosyalari.length, 2, 'Senaryo 1: iki yuva dosyası dolu olmalı');
    assert.ok(pids.every((p) => p > 0 && p !== process.pid && canli(p)), 'Senaryo 1: iki yuva da başka canlı süreçlerce dolu olmalı');

    const w = cocukBaslat(D, betik, {
      DIZIN: dizin, AD: 's1', MDK_YUK_TAVAN: '2', MDK_YUK_BEKLE: '10',
      STARTED: join(D, 'w.started'), ACQUIRED: join(D, 'w.acq'), HATA: join(D, 'w.hata'),
    });
    cocuklar.push(w);
    assert.ok(await bekleDosya(join(D, 'w.started')), 'Senaryo 1: üçüncü süreç başlamalı');
    await uyu(700);
    assert.equal(existsSync(join(D, 'w.acq')), false, 'Senaryo 1: yuvalar doluyken üçüncü süreç almamalı');

    writeFileSync(join(D, 'a.git'), 'birak');
    assert.ok(await bekleDosya(join(D, 'w.acq')), 'Senaryo 1: bir yuva bırakılınca üçüncü süreç almalı');
    assert.ok(await bekleDosya(join(D, 'a.rel')), 'Senaryo 1: birinci süreç bırakmayı tamamlamalı');
    const rel = Number(oku(join(D, 'a.rel')).trim());
    const acq = Number(oku(join(D, 'w.acq')).trim());
    assert.ok(acq >= rel, 'Senaryo 1: üçüncü süreç ancak bırakma sonrası almalı');

    const kw = await bitirCocuk(w);
    assert.ok(kw && kw.kod === 0, 'Senaryo 1: bekleyen süreç 0 ile kapanmalı' + (kw ? '' : ' (zaman aşımı)'));
    const ka = await bitirCocuk(a);
    assert.ok(ka && ka.kod === 0, 'Senaryo 1: birinci süreç 0 ile kapanmalı' + (ka ? '' : ' (zaman aşımı)'));

    writeFileSync(join(D, 'b.git'), 'birak');
    const kb = await bitirCocuk(b);
    assert.ok(kb && kb.kod === 0, 'Senaryo 1: ikinci süreç 0 ile kapanmalı' + (kb ? '' : ' (zaman aşımı)'));
  } finally {
    for (const c of cocuklar) { try { if (c.c.exitCode === null && c.c.signalCode === null) c.c.kill('SIGKILL'); } catch {} }
  }
}

// Senaryo 2: Yuva dosyasındaki PID ölüyse yukAl o yuvayı hemen geri alır.
{
  assert.equal(typeof yukAl, 'function', 'Senaryo 2: mdk-yuk.mjs yukAl dışa aktarmalı');
  const D = gecici('mdk-yuk-s2-');
  const dizin = join(D, 'yuva');
  mkdirSync(dizin, { recursive: true });
  const olcu = spawnSync(process.execPath, ['-e', '']);
  const oluPid = olcu.pid;
  assert.ok(Number.isInteger(oluPid) && oluPid > 0, 'Senaryo 2: kurulum: ölü PID alınabilmeli');
  assert.equal(canli(oluPid), false, 'Senaryo 2: kurulum: test PID ölü olmalı');
  writeFileSync(join(dizin, 'yuk-0.pid'), String(oluPid));

  const t0 = Date.now();
  let y2 = null, hata2 = null;
  try { y2 = ortamla({}, () => yukAl({ dizin, tavan: 1 })); } catch (e) { hata2 = e; }
  const ms2 = Date.now() - t0;
  assert.equal(hata2, null, 'Senaryo 2: ölü yuvalı dizinde yukAl hata vermemeli: ' + (hata2 && hata2.message || ''));
  assert.equal(typeof y2?.birak, 'function', 'Senaryo 2: yukAl { birak } döndürmeli');
  assert.ok(ms2 < 250, 'Senaryo 2: ölü yuva beklemeden hemen geri alınmalı (' + ms2 + ' ms)');
  assert.equal(oku(join(dizin, 'yuk-0.pid')).trim(), String(process.pid), 'Senaryo 2: yuva dosyası ölü PID yerine çağıranın PID’ini taşımalı');
  y2.birak();
  assert.equal(existsSync(join(dizin, 'yuk-0.pid')), false, 'Senaryo 2: birak yuva dosyasını silmeli');
}

// Senaryo 3: MDK_YUK_TUTULU=1 beklemeden boş birak döner; yuvalar dolu ve MDK_YUK_BEKLE=1 ise ~1 sn sonra 'yük yuvası' içeren hata fırlatır.
{
  assert.equal(typeof yukAl, 'function', 'Senaryo 3: mdk-yuk.mjs yukAl dışa aktarmalı');
  const D = gecici('mdk-yuk-s3-');

  const dA = join(D, 'tutulu');
  mkdirSync(dA, { recursive: true });
  writeFileSync(join(dA, 'yuk-0.pid'), String(process.pid));
  const tA = Date.now();
  let y3a = null, hata3a = null;
  try { y3a = ortamla({ MDK_YUK_TUTULU: '1', MDK_YUK_BEKLE: '1' }, () => yukAl({ dizin: dA, tavan: 1 })); } catch (e) { hata3a = e; }
  const ms3a = Date.now() - tA;
  assert.equal(hata3a, null, 'Senaryo 3: MDK_YUK_TUTULU=1 iken yukAl hata vermemeli: ' + (hata3a && hata3a.message || ''));
  assert.equal(typeof y3a?.birak, 'function', 'Senaryo 3: MDK_YUK_TUTULU=1 boş birak döndürmeli');
  assert.ok(ms3a < 500, 'Senaryo 3: MDK_YUK_TUTULU=1 beklemeden dönmeli (' + ms3a + ' ms)');
  assert.deepEqual(readdirSync(dA).sort(), ['yuk-0.pid'], 'Senaryo 3: MDK_YUK_TUTULU=1 yuva dosyası oluşturmamalı');
  y3a.birak();
  assert.deepEqual(readdirSync(dA).sort(), ['yuk-0.pid'], 'Senaryo 3: boş birak başka yuvanın dosyasını silmemeli');

  const dB = join(D, 'dolu');
  mkdirSync(dB, { recursive: true });
  writeFileSync(join(dB, 'yuk-0.pid'), String(process.pid));
  const tB = Date.now();
  let y3b = null, hata3b = null;
  try { y3b = ortamla({ MDK_YUK_BEKLE: '1' }, () => yukAl({ dizin: dB, tavan: 1 })); } catch (e) { hata3b = e; }
  const ms3b = Date.now() - tB;
  assert.ok(hata3b instanceof Error, 'Senaryo 3: yuvalar dolu ve MDK_YUK_BEKLE=1 iken hata fırlatmalı');
  assert.match(String(hata3b?.message), /yük yuvası/, 'Senaryo 3: hata mesajında yük yuvası geçmeli');
  assert.ok(ms3b >= 700 && ms3b < 3500, 'Senaryo 3: hata ~1 sn sonra gelmeli (' + ms3b + ' ms)');
}

// Senaryo 4: MDK_YUK_TAVAN yok/'x'/'0' iken yukTavani max(1, min(3, floor(os.cpus().length/2))) döner.
{
  assert.equal(typeof yukTavani, 'function', 'Senaryo 4: mdk-yuk.mjs yukTavani dışa aktarmalı');
  const beklenen = Math.max(1, Math.min(3, Math.floor(cpus().length / 2)));
  for (const [etiket, env] of [['yok', {}], ['x', { MDK_YUK_TAVAN: 'x' }], ['0', { MDK_YUK_TAVAN: '0' }]]) {
    assert.equal(yukTavani(env), beklenen, 'Senaryo 4: MDK_YUK_TAVAN ' + etiket + ' iken beklenen ' + beklenen);
  }
}

console.log('yuk-yuva ok');
