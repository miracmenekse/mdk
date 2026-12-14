// Kapı: PLAN adım 396 — regresyon yük yuvası içinde koşar; kararsız test tek tek yeniden denenir.
// Senaryo 1: MDK_YUK_TAVAN=1 iken iki süreçte eşzamanlı regresyonKos çağrıları aralıkları çakıştırmaz.
// Senaryo 2: MDK_YUK_TAVAN=3 ve HEPSI_YOLLAR='uygulama/x.mjs' iken e2e yuvası aralıkları çakıştırmaz.
// Senaryo 3: hepsi kırmızı ama test tek başına geçiyorsa ok true ve metinde KARARSIZ: test/a.test.mjs olur.
// Senaryo 4: test tek başına da kırmızıysa ok false ve metinde BAŞARISIZ: test/a.test.mjs olur.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { KOK, gecici, join, oku, uyu } from './yardim.mjs';

let modul = null;
try { modul = await import('../mdk-yuk.mjs'); } catch {}
const regresyonKos = modul?.regresyonKos;

const YUK_ANAHTARLARI = ['MDK_YUK_TAVAN', 'MDK_YUK_BEKLE', 'MDK_YUK_TUTULU', 'SURE', 'MDK_KILIT', 'HEPSI_HIZLI', 'HEPSI_YOLLAR'];
const ORTAM_ANAHTARLARI = [...YUK_ANAHTARLARI, 'MDK_INCELE_OTO', 'MDK_AB', 'MDK_REHBER', 'MDK_OZDENETIM'];

function cocukOrtam(ek = {}) {
  const env = { ...process.env };
  for (const k of ORTAM_ANAHTARLARI) delete env[k];
  return { ...env, MDK_YUK_MODUL: join(KOK, 'mdk-yuk.mjs'), ...ek };
}

async function ortamla(ek, fn) {
  const eski = {};
  for (const k of ORTAM_ANAHTARLARI) { eski[k] = process.env[k]; delete process.env[k]; }
  for (const [k, v] of Object.entries(ek)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
  try { return await fn(); } finally {
    for (const k of ORTAM_ANAHTARLARI) {
      if (eski[k] === undefined) delete process.env[k]; else process.env[k] = eski[k];
    }
  }
}

async function bekleDosya(yol, ms = 5000) {
  const son = Date.now() + ms;
  while (Date.now() < son) {
    if (existsSync(yol)) return true;
    await uyu(25);
  }
  return existsSync(yol);
}

function araliklar(olaylar) {
  const bas = new Map(), bit = new Map();
  for (const o of olaylar) {
    if (o.tip === 'baslangic') bas.set(o.pid, o.ts);
    else if (o.tip === 'bitis') bit.set(o.pid, o.ts);
  }
  return [...bas.entries()]
    .filter(([pid]) => bit.has(pid))
    .map(([pid, ts]) => ({ pid, baslangic: ts, bitis: bit.get(pid) }))
    .sort((a, b) => a.baslangic - b.baslangic);
}

async function esZamanliKos(D, ekEnv = {}) {
  const K = join(D, 'proje');
  mkdirSync(join(K, 'test'), { recursive: true });
  const Z = join(D, 'zaman.jsonl');
  writeFileSync(join(K, 'test', 'hepsi.mjs'), `import { appendFileSync } from 'node:fs';
const Z = ${JSON.stringify(Z)};
const tutulu = process.env.MDK_YUK_TUTULU ?? null;
const yaz = (tip) => appendFileSync(Z, JSON.stringify({ tip, pid: process.pid, ts: Date.now(), tutulu }) + '\\n');
yaz('baslangic');
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400);
yaz('bitis');
if (tutulu !== '1') process.exit(1);
`);
  const betik = join(D, 'cocuk.mjs');
  writeFileSync(betik, `import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const E = process.env;
const uyu = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const modul = await import(pathToFileURL(E.MDK_YUK_MODUL).href);
if (typeof modul.regresyonKos !== 'function') { fs.writeFileSync(E.HATA, 'regresyonKos yok'); process.exit(8); }
fs.writeFileSync(E.READY, String(process.pid));
while (!fs.existsSync(E.GIT)) uyu(20);
try {
  const r = await modul.regresyonKos({ kok: E.KOK, hepsi: 'test/hepsi.mjs', env: { ...process.env } });
  fs.writeFileSync(E.SONUC, JSON.stringify(r ?? null));
} catch (e) {
  fs.writeFileSync(E.HATA, String((e && e.stack) || e));
  process.exit(7);
}
`);
  const baslat = (ad) => {
    const c = spawn(process.execPath, [betik], {
      cwd: D,
      env: cocukOrtam({
        KOK: K,
        READY: join(D, ad + '.ready'),
        GIT: join(D, 'git'),
        SONUC: join(D, ad + '.sonuc'),
        HATA: join(D, ad + '.hata'),
        ...ekEnv,
      }),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let cikti = '';
    c.stdout.on('data', (x) => (cikti += x));
    c.stderr.on('data', (x) => (cikti += x));
    const kapanma = new Promise((coz) => c.on('close', (kod) => coz({ kod, cikti })));
    return { c, kapanma };
  };
  const a = baslat('a'), b = baslat('b');
  try {
    const ha = await bekleDosya(join(D, 'a.ready'));
    const hb = ha && await bekleDosya(join(D, 'b.ready'));
    if (!ha || !hb) {
      for (const x of [a, b]) { try { x.c.kill('SIGKILL'); } catch {} }
      const [ka, kb] = await Promise.all([a.kapanma, b.kapanma]);
      return {
        hazir: false,
        kodlar: [ka?.kod, kb?.kod],
        ciktilar: [ka?.cikti, kb?.cikti],
        hatalar: [oku(join(D, 'a.hata')), oku(join(D, 'b.hata'))],
        sonuclar: [null, null],
        olaylar: [],
      };
    }
    writeFileSync(join(D, 'git'), 'git');
    const [ka, kb] = await Promise.all([a.kapanma, b.kapanma]);
    const olaylar = oku(Z).split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const sonuclar = [join(D, 'a.sonuc'), join(D, 'b.sonuc')].map((y) => {
      try { return JSON.parse(oku(y)); } catch { return null; }
    });
    return {
      hazir: true,
      kodlar: [ka?.kod, kb?.kod],
      ciktilar: [ka?.cikti, kb?.cikti],
      hatalar: [oku(join(D, 'a.hata')), oku(join(D, 'b.hata'))],
      sonuclar,
      olaylar,
    };
  } finally {
    for (const x of [a, b]) { try { if (x.c.exitCode === null && x.c.signalCode === null) x.c.kill('SIGKILL'); } catch {} }
  }
}

// Senaryo 1: MDK_YUK_TAVAN=1 iken iki süreçte eşzamanlı regresyonKos çağrıları aralıkları çakıştırmaz.
{
  assert.equal(typeof regresyonKos, 'function', 'Senaryo 1: mdk-yuk.mjs regresyonKos dışa aktarmalı');
  const D = gecici('mdk-yuk-reg-s1-');
  const r = await esZamanliKos(D, {
    MDK_KILIT: join(D, 'kilit'),
    MDK_YUK_TAVAN: '1',
    HEPSI_HIZLI: '1',
  });
  assert.ok(r.hazir, 'Senaryo 1: iki çocuk süreç başlamalı: ' + JSON.stringify({ kodlar: r.kodlar, hatalar: r.hatalar, ciktilar: r.ciktilar }).slice(-500));
  for (let i = 0; i < 2; i++) {
    assert.equal(r.hatalar[i], '', 'Senaryo 1: çocuk süreç ' + (i + 1) + ' hata vermemeli: ' + r.hatalar[i]);
    assert.equal(r.kodlar[i], 0, 'Senaryo 1: çocuk süreç ' + (i + 1) + ' 0 ile kapanmalı: ' + r.ciktilar[i]);
    assert.equal(r.sonuclar[i]?.ok, true, 'Senaryo 1: regresyonKos ' + (i + 1) + ' ok true dönmeli: ' + JSON.stringify(r.sonuclar[i]));
  }
  const eksikTutulu = r.olaylar.filter((o) => o.tutulu !== '1');
  assert.equal(eksikTutulu.length, 0, 'Senaryo 1: hepsi çocuklarına MDK_YUK_TUTULU=1 verilmeli: ' + JSON.stringify(eksikTutulu));
  const ar = araliklar(r.olaylar);
  assert.equal(ar.length, 2, 'Senaryo 1: iki hepsi koşusu başlangıç-bitiş kaydetmeli: ' + JSON.stringify(r.olaylar));
  assert.ok(ar.every((x) => Number.isFinite(x.baslangic) && Number.isFinite(x.bitis) && x.bitis > x.baslangic), 'Senaryo 1: her aralıkta bitiş başlangıçtan sonra olmalı: ' + JSON.stringify(ar));
  assert.ok(ar[1].baslangic >= ar[0].bitis, 'Senaryo 1: MDK_YUK_TAVAN=1 iken iki aralık çakışmamalı: ' + JSON.stringify(ar));
}

// Senaryo 2: MDK_YUK_TAVAN=3 ve HEPSI_YOLLAR='uygulama/x.mjs' iken e2e yuvası aralıkları çakıştırmaz.
{
  assert.equal(typeof regresyonKos, 'function', 'Senaryo 2: mdk-yuk.mjs regresyonKos dışa aktarmalı');
  const D = gecici('mdk-yuk-reg-s2-');
  const r = await esZamanliKos(D, {
    MDK_KILIT: join(D, 'kilit'),
    MDK_YUK_TAVAN: '3',
    HEPSI_HIZLI: '1',
    HEPSI_YOLLAR: 'uygulama/x.mjs',
  });
  assert.ok(r.hazir, 'Senaryo 2: iki çocuk süreç başlamalı: ' + JSON.stringify({ kodlar: r.kodlar, hatalar: r.hatalar, ciktilar: r.ciktilar }).slice(-500));
  for (let i = 0; i < 2; i++) {
    assert.equal(r.hatalar[i], '', 'Senaryo 2: çocuk süreç ' + (i + 1) + ' hata vermemeli: ' + r.hatalar[i]);
    assert.equal(r.kodlar[i], 0, 'Senaryo 2: çocuk süreç ' + (i + 1) + ' 0 ile kapanmalı: ' + r.ciktilar[i]);
    assert.equal(r.sonuclar[i]?.ok, true, 'Senaryo 2: regresyonKos ' + (i + 1) + ' ok true dönmeli: ' + JSON.stringify(r.sonuclar[i]));
  }
  const ar = araliklar(r.olaylar);
  assert.equal(ar.length, 2, 'Senaryo 2: iki hepsi koşusu başlangıç-bitiş kaydetmeli: ' + JSON.stringify(r.olaylar));
  assert.ok(ar.every((x) => Number.isFinite(x.baslangic) && Number.isFinite(x.bitis) && x.bitis > x.baslangic), 'Senaryo 2: her aralıkta bitiş başlangıçtan sonra olmalı: ' + JSON.stringify(ar));
  assert.ok(ar[1].baslangic >= ar[0].bitis, 'Senaryo 2: e2e yuvası yüzünden iki aralık çakışmamalı: ' + JSON.stringify(ar));
}

// Senaryo 3: hepsi kırmızı ama test tek başına geçiyorsa ok true ve metinde KARARSIZ: test/a.test.mjs olur.
{
  assert.equal(typeof regresyonKos, 'function', 'Senaryo 3: mdk-yuk.mjs regresyonKos dışa aktarmalı');
  const D = gecici('mdk-yuk-reg-s3-');
  const K = join(D, 'proje');
  mkdirSync(join(K, 'test'), { recursive: true });
  writeFileSync(join(K, 'test', 'hepsi.mjs'), "console.log('BAŞARISIZ: test/a.test.mjs');\nprocess.exit(1);\n");
  writeFileSync(join(K, 'test', 'a.test.mjs'), `for (const k of ['MDK_AB', 'MDK_REHBER', 'MDK_OZDENETIM']) if (k in process.env) process.exit(1);
if (process.env.MDK_INCELE_OTO !== '0') process.exit(1);
process.exit(0);
`);
  const r = await ortamla({
    MDK_KILIT: join(D, 'kilit'),
    HEPSI_HIZLI: '1',
    MDK_INCELE_OTO: '1',
    MDK_AB: '1',
    MDK_REHBER: '1',
    MDK_OZDENETIM: '1',
  }, () => regresyonKos({ kok: K, hepsi: 'test/hepsi.mjs', env: { ...process.env } }));
  assert.equal(r?.ok, true, 'Senaryo 3: tek başına geçen kararsız testte ok true olmalı: ' + JSON.stringify(r));
  assert.ok(String(r?.metin ?? '').includes('KARARSIZ: test/a.test.mjs'), 'Senaryo 3: metin KARARSIZ: test/a.test.mjs içermeli: ' + String(r?.metin ?? '').slice(-300));
  assert.ok(Array.isArray(r?.kararsiz) && r.kararsiz.includes('test/a.test.mjs'), 'Senaryo 3: kararsiz listesi test/a.test.mjs içermeli: ' + JSON.stringify(r?.kararsiz));
}

// Senaryo 4: test tek başına da kırmızıysa ok false ve metinde BAŞARISIZ: test/a.test.mjs olur.
{
  assert.equal(typeof regresyonKos, 'function', 'Senaryo 4: mdk-yuk.mjs regresyonKos dışa aktarmalı');
  const D = gecici('mdk-yuk-reg-s4-');
  const K = join(D, 'proje');
  mkdirSync(join(K, 'test'), { recursive: true });
  writeFileSync(join(K, 'test', 'hepsi.mjs'), "console.log('BAŞARISIZ: test/a.test.mjs');\nprocess.exit(1);\n");
  writeFileSync(join(K, 'test', 'a.test.mjs'), 'process.exit(1);\n');
  const r = await ortamla({
    MDK_KILIT: join(D, 'kilit'),
    HEPSI_HIZLI: '1',
  }, () => regresyonKos({ kok: K, hepsi: 'test/hepsi.mjs', env: { ...process.env } }));
  assert.equal(r?.ok, false, 'Senaryo 4: tek başına da kırmızı testte ok false olmalı: ' + JSON.stringify(r));
  assert.ok(String(r?.metin ?? '').includes('BAŞARISIZ: test/a.test.mjs'), 'Senaryo 4: metin BAŞARISIZ: test/a.test.mjs içermeli: ' + String(r?.metin ?? '').slice(-300));
}

console.log('yuk-regresyon ok');
