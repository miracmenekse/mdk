// Kapı: PLAN adım 394 — test penceresi nöbetçiyle açılır: onu açan süreç nasıl ölürse ölsün pencere kapanır.
// Yalnız POSIX'te koşar; Windows'ta atlanır (agacOldur Windows'ta taskkill /T /F kullanır, burada sınanmaz).
// Kullanım: node test/nobetci.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { KOK, WIN, gecici, oku, uyu } from './yardim.mjs';

const mod = await import('../mdk-nobetci.mjs').catch(() => null);
const nobetciBaslat = mod?.nobetciBaslat;
const canli = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

const COCUK = `import { spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const D = process.argv[2];
const torun = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
torun.unref();
writeFileSync(join(D, 'pidler.json'), JSON.stringify({ cocuk: process.pid, torun: torun.pid }));
setInterval(() => { if (existsSync(join(D, 'cik'))) process.exit(0); }, 50);
`;

const EBEVEYN = `import { spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const D = process.argv[2];
const modul = process.argv[3];
const cocuk = spawn(process.execPath, [join(D, 'cocuk.mjs'), D], { detached: true, stdio: 'ignore' });
cocuk.unref();
let hazir = false;
for (let i = 0; i < 200 && !hazir; i++) {
  hazir = existsSync(join(D, 'pidler.json'));
  if (!hazir) await new Promise((r) => setTimeout(r, 25));
}
if (!hazir) { console.error('pidler yazılmadı'); process.exit(1); }
const { nobetciBaslat } = await import(modul);
const nobetci = nobetciBaslat({ ebeveyn: process.pid, cocuk: cocuk.pid, aralik: 100 });
writeFileSync(join(D, 'durum.json'), JSON.stringify({ ebeveyn: process.pid, cocuk: cocuk.pid, nobetci }));
setInterval(() => {}, 1000);
`;

const bekle = async (kosul, ms) => {
  const son = Date.now() + ms;
  while (Date.now() < son) {
    if (kosul()) return true;
    await uyu(25);
  }
  return kosul();
};

async function hazirla() {
  const D = gecici('mdk-nobetci-');
  writeFileSync(join(D, 'cocuk.mjs'), COCUK);
  writeFileSync(join(D, 'ebeveyn.mjs'), EBEVEYN);
  const modulUrl = pathToFileURL(join(KOK, 'mdk-nobetci.mjs')).href;
  const ebeveyn = spawn(process.execPath, [join(D, 'ebeveyn.mjs'), D, modulUrl], { stdio: 'ignore' });
  const hazir = await bekle(() => oku(join(D, 'durum.json')) !== '' && oku(join(D, 'pidler.json')) !== '', 4000);
  if (!hazir) {
    try { ebeveyn.kill('SIGKILL'); } catch {}
    return { D, ebeveyn, durum: null, pidler: null };
  }
  return { D, ebeveyn, durum: JSON.parse(oku(join(D, 'durum.json'))), pidler: JSON.parse(oku(join(D, 'pidler.json'))) };
}

async function temizle(pidler) {
  for (const p of pidler) {
    if (!p) continue;
    try { process.kill(-p, 'SIGKILL'); } catch {}
    try { process.kill(p, 'SIGKILL'); } catch {}
  }
  await uyu(50);
}

if (WIN) {
  console.log('nobetci: Windows\'ta atlanır');
  process.exit(0);
}

// Senaryo 1: ebeveyn SIGKILL ile öldürülür; 5 sn içinde çocuk ve torun yaşamaz.
{
  assert.equal(typeof nobetciBaslat, 'function', 'Senaryo 1: nobetciBaslat dışa açık olmalı');
  const H = await hazirla();
  try {
    assert.ok(H.durum, 'Senaryo 1: ebeveyn nöbetçiyi başlatmalı');
    assert.ok(canli(H.durum.cocuk) && canli(H.pidler.torun), 'Senaryo 1: başlangıçta çocuk ve torun yaşamalı');
    process.kill(H.durum.ebeveyn, 'SIGKILL');
    const oldu = await bekle(() => !canli(H.durum.cocuk) && !canli(H.pidler.torun), 5000);
    assert.ok(oldu, 'Senaryo 1: ebeveyn SIGKILL sonrası 5 sn içinde çocuk ve torun ölmeli');
  } finally {
    await temizle([H.durum?.ebeveyn, H.durum?.cocuk, H.pidler?.torun, H.durum?.nobetci, H.ebeveyn.pid]);
  }
}

// Senaryo 2: çocuk kendiliğinden çıkar; 5 sn içinde nöbetçi süreci de çıkar.
{
  assert.equal(typeof nobetciBaslat, 'function', 'Senaryo 2: nobetciBaslat dışa açık olmalı');
  const H = await hazirla();
  try {
    assert.ok(H.durum, 'Senaryo 2: ebeveyn nöbetçiyi başlatmalı');
    writeFileSync(join(H.D, 'cik'), '1');
    const cikti = await bekle(() => !canli(H.durum.nobetci), 5000);
    assert.ok(cikti, 'Senaryo 2: çocuk kendiliğinden çıkınca nöbetçi 5 sn içinde çıkmalı');
  } finally {
    await temizle([H.durum?.ebeveyn, H.durum?.cocuk, H.pidler?.torun, H.durum?.nobetci, H.ebeveyn.pid]);
  }
}

// Senaryo 3: ebeveyn yaşamaya devam eder; 3 sn sonra çocuk hâlâ yaşar.
{
  assert.equal(typeof nobetciBaslat, 'function', 'Senaryo 3: nobetciBaslat dışa açık olmalı');
  const H = await hazirla();
  try {
    assert.ok(H.durum, 'Senaryo 3: ebeveyn nöbetçiyi başlatmalı');
    await uyu(3000);
    assert.ok(canli(H.durum.cocuk), 'Senaryo 3: ebeveyn yaşarken 3 sn sonra çocuk hâlâ yaşamalı');
  } finally {
    await temizle([H.durum?.ebeveyn, H.durum?.cocuk, H.pidler?.torun, H.durum?.nobetci, H.ebeveyn.pid]);
  }
}

console.log('nobetci ok');
