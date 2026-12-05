// Kapı: story 248 — paketleme (macOS .dmg, Windows .exe) ve proje klasörü ayarı
// Gerçek paket üretimi elle denenir (Senaryo 1'in tam doğrulaması); burada paket ayarları ve ayar modülü sınanır.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, gecici } from './yardim.mjs';

const U = join(KOK, 'uygulama');
const pj = JSON.parse(readFileSync(join(U, 'package.json'), 'utf8'));
const { ayarOku, ayarYaz, projeGecerli } = await import('../uygulama/ayar.mjs');

// Senaryo 1: Mac'te paketleme komutu .dmg üretir (komut ve hedef tanımlı)
{
  assert.ok(pj.devDependencies?.['electron-builder'], 'electron-builder devDependency');
  assert.match(pj.scripts?.paket || '', /electron-builder/, 'paket betiği');
  assert.equal(pj.build?.mac?.target, 'dmg', 'macOS hedefi dmg');
  assert.ok(pj.build?.appId, 'appId');
}

// Senaryo 2: hem macOS hem Windows hedefi; MDK betikleri paketin içinden bulunur
{
  assert.equal(pj.build?.win?.target, 'nsis', 'Windows hedefi nsis (.exe kurulum)');
  const ek = JSON.stringify(pj.build?.extraResources || []);
  for (const parca of ['*.mjs', 'panel', 'esit']) assert.ok(ek.includes(parca), 'extraResources içerir: ' + parca);
  const ana = readFileSync(join(U, 'ana.mjs'), 'utf8');
  assert.match(ana, /resourcesPath/, 'paketliyken MDK betikleri process.resourcesPath altından bulunur');
}

// Senaryo 3: proje klasörü seçilmemişse seçme penceresi çıkar ve seçim hatırlanır
{
  const T = gecici('mdk-ayar-');
  const dosya = join(T, 'ayar.json');
  assert.equal(ayarOku(dosya).proje, null, 'ayar yokken proje null');
  writeFileSync(dosya, '{bozuk');
  assert.equal(ayarOku(dosya).proje, null, 'bozuk ayar düşürmez');
  const P = join(T, 'proje');
  mkdirSync(P);
  assert.equal(projeGecerli(P), false, 'PLAN.md olmayan klasör geçersiz');
  writeFileSync(join(P, 'PLAN.md'), '# x\n');
  assert.equal(projeGecerli(P), true);
  assert.equal(projeGecerli(join(T, 'yok')), false);
  ayarYaz(dosya, { proje: P });
  assert.equal(ayarOku(dosya).proje, P, 'seçim hatırlanır');
  const ana = readFileSync(join(U, 'ana.mjs'), 'utf8');
  assert.match(ana, /showOpenDialog/, 'seçilmemişse klasör seçme penceresi');
  assert.match(ana, /getPath\(\s*['"]userData['"]\s*\)/, 'ayar kullanıcı veri klasöründe');
}

console.log('uygulama-paket ok');
