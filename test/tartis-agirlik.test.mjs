// Kapı (adım 367): epic-tartis ağırlıklı ve kısa tartışma
// Kullanım: node test/tartis-agirlik.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SCRIPT = resolve('epic-tartis.mjs');

const PERSONALAR = [
  { ad: 'A', optimize: 'değer', korluk: 'kör1', soru: 'soru1' },
  { ad: 'B', optimize: 'teknik', korluk: 'kör2', soru: 'soru2' },
  { ad: 'C', optimize: 'risk', korluk: 'kör3', soru: 'soru3' },
];

const UZUN_PERSONALAR = [
  { ad: 'Ürün Sahibi', optimize: 'değer', korluk: 'kör1', soru: 'soru1' },
  { ad: 'Mühendis', optimize: 'teknik', korluk: 'kör2', soru: 'soru2' },
  { ad: 'Eleştirmen', optimize: 'risk', korluk: 'kör3', soru: 'soru3' },
];

function stubYaz(dir) {
  const p = join(dir, 'fake-opencode.mjs');
  writeFileSync(p, `#!/usr/bin/env node
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
const args = process.argv.slice(2);
let model = '';
for (let i = 0; i < args.length; i++) if (args[i] === '-m') model = args[i + 1];
const istem = args.length ? args[args.length - 1] : '';
appendFileSync(join(process.env.STUB_DIR, 'calls.log'), JSON.stringify({ model: model, istem: istem }) + '\\n');
console.log(JSON.stringify({ type: 'text', part: { text: 'YANIT' } }));
`);
  chmodSync(p, 0o755);
}

function hazirla(personalik) {
  const d = mkdtempSync(join(tmpdir(), 'tartis-agirlik-'));
  mkdirSync(join(d, 'persona'), { recursive: true });
  mkdirSync(join(d, 'epic', '7'), { recursive: true });
  writeFileSync(join(d, 'PLAN.md'), 'Görev persona: m/bir, m/iki\n\n- [ ] 1. İş\n');
  writeFileSync(join(d, 'persona', 'takim.json'), JSON.stringify({ personalar: personalik }, null, 2));
  writeFileSync(join(d, 'epic', '7', 'is.md'), 'is icerigi 7');
  stubYaz(d);
  return d;
}

function kos(dir, args) {
  const env = { ...process.env, MDK_OPENCODE: join(dir, 'fake-opencode.mjs'), STUB_DIR: dir, EPIC_SURE: '10' };
  return spawnSync(process.execPath, [SCRIPT, '7', ...args], {
    cwd: dir,
    env: env,
    encoding: 'utf8',
    timeout: 30000,
  });
}

function cagrilari(dir) {
  const p = join(dir, 'calls.log');
  if (!existsSync(p)) return [];
  return readFileSync(p, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(function (l) { return JSON.parse(l); });
}

function tartismaOku(dir) {
  return JSON.parse(readFileSync(join(dir, 'epic', '7', 'tartisma.json'), 'utf8'));
}

// Senaryo 1: --agirlik "A=2,B=1,C=0" -> C hiç çağrılmaz, personalar A carpan 2 yuzde 67, B carpan 1 yuzde 33
{
  const d = hazirla(PERSONALAR);
  const r = kos(d, ['--agirlik', 'A=2,B=1,C=0']);
  assert.equal(r.status, 0, `Senaryo 1: beklenen çıkış 0, gelen ${r.status}: ${r.stderr}\n${r.stdout}`);

  const cagrilar = cagrilari(d);
  assert.ok(cagrilar.length > 0, 'Senaryo 1: en az bir çağrı yapılmalı');
  assert.ok(
    !cagrilar.some((c) => c.istem.includes('Sen "C" personasısın')),
    'Senaryo 1: ×0 ağırlıklı C personası hiç çağrılmamalı'
  );

  const tj = tartismaOku(d);
  const A = tj.personalar.find((p) => p.ad === 'A');
  const B = tj.personalar.find((p) => p.ad === 'B');
  assert.ok(A, 'Senaryo 1: personalar alanında A bulunmalı');
  assert.ok(B, 'Senaryo 1: personalar alanında B bulunmalı');
  assert.equal(A.carpan, 2, 'Senaryo 1: A için carpan 2 olmalı');
  assert.equal(A.yuzde, 67, 'Senaryo 1: A için yuzde 67 olmalı');
  assert.equal(B.carpan, 1, 'Senaryo 1: B için carpan 1 olmalı');
  assert.equal(B.yuzde, 33, 'Senaryo 1: B için yuzde 33 olmalı');
  assert.ok(!tj.personalar.some((p) => p.ad === 'C'), 'Senaryo 1: ×0 ağırlıklı C personalar alanında olmamalı');
}

// Senaryo 2: Ağırlık bayrağı yok -> tüm personalar carpan 1, yuzde toplamı tam 100
{
  const d = hazirla(PERSONALAR);
  const r = kos(d, []);
  assert.equal(r.status, 0, `Senaryo 2: beklenen çıkış 0, gelen ${r.status}: ${r.stderr}\n${r.stdout}`);

  const tj = tartismaOku(d);
  assert.equal(tj.personalar.length, 3, 'Senaryo 2: üç persona da personalar alanında olmalı');
  for (const p of tj.personalar) {
    assert.equal(p.carpan, 1, `Senaryo 2: ${p.ad} için carpan 1 olmalı`);
  }
  const toplam = tj.personalar.reduce((t, p) => t + p.yuzde, 0);
  assert.equal(toplam, 100, 'Senaryo 2: yuzde değerlerinin toplamı tam 100 olmalı');
}

// Senaryo 3: --odak A -> A carpan 3, diğerleri carpan 1 ve odak.carpan 3 korunur
{
  const d = hazirla(PERSONALAR);
  const r = kos(d, ['--odak', 'A']);
  assert.equal(r.status, 0, `Senaryo 3: beklenen çıkış 0, gelen ${r.status}: ${r.stderr}\n${r.stdout}`);

  const tj = tartismaOku(d);
  assert.ok(tj.odak, 'Senaryo 3: odak alanı korunmalı');
  assert.equal(tj.odak.ad, 'A', 'Senaryo 3: odak.ad A olmalı');
  assert.equal(tj.odak.carpan, 3, 'Senaryo 3: odak.carpan 3 korunmalı');

  const A = tj.personalar.find((p) => p.ad === 'A');
  assert.ok(A, 'Senaryo 3: personalar alanında A bulunmalı');
  assert.equal(A.carpan, 3, 'Senaryo 3: odak A için carpan 3 olmalı');
  for (const ad of ['B', 'C']) {
    const p = tj.personalar.find((x) => x.ad === ad);
    assert.ok(p, `Senaryo 3: personalar alanında ${ad} bulunmalı`);
    assert.equal(p.carpan, 1, `Senaryo 3: ${ad} için carpan 1 olmalı`);
  }
}

// Senaryo 4: Ağırlıklı koşuda tur 3 istemi yüzde/çarpan satırları, yeni başlıklar ve emniyet kuralı içerir; UI/UX etkisi içermez
{
  const d = hazirla(UZUN_PERSONALAR);
  const r = kos(d, ['--agirlik', 'Ürün Sahibi=2,Mühendis=1,Eleştirmen=1']);
  assert.equal(r.status, 0, `Senaryo 4: beklenen çıkış 0, gelen ${r.status}: ${r.stderr}\n${r.stdout}`);

  const cagrilar = cagrilari(d);
  assert.ok(cagrilar.length > 0, 'Senaryo 4: en az bir çağrı yapılmalı');
  const tur3Istem = cagrilar[cagrilar.length - 1].istem;

  const satirlar = tur3Istem.split('\n');
  for (const [ad, carpan] of [['Ürün Sahibi', 2], ['Mühendis', 1], ['Eleştirmen', 1]]) {
    const satir = satirlar.find((x) => x.includes(ad) && /%\d+ \(×\d+\)/.test(x));
    assert.ok(satir, `Senaryo 4: tur 3 isteminde "${ad}" için "%NN (×N)" satırı olmalı`);
    assert.ok(satir.includes(`(×${carpan})`), `Senaryo 4: "${ad}" satırında çarpan ×${carpan} olmalı`);
  }
  assert.ok(tur3Istem.includes('## Sentez'), 'Senaryo 4: tur 3 istemi "## Sentez" başlığını içermeli');
  assert.ok(tur3Istem.includes('## Kritik cümleler'), 'Senaryo 4: tur 3 istemi "## Kritik cümleler" başlığını içermeli');
  assert.ok(tur3Istem.includes('## Tahmini story listesi'), 'Senaryo 4: tur 3 istemi "## Tahmini story listesi" başlığını içermeli');
  assert.ok(/emniyet/i.test(tur3Istem), 'Senaryo 4: tur 3 istemi emniyet kuralını içermeli');
  assert.ok(!tur3Istem.includes('## UI/UX etkisi'), 'Senaryo 4: tur 3 istemi "## UI/UX etkisi" içermemeli');
}

// Senaryo 5: Herhangi bir koşuda tur 1 ve tur 2 "En çok 60 kelime" içerir; tur 1'de yüzde/çarpan geçmez
{
  const d = hazirla(PERSONALAR);
  const r = kos(d, ['--agirlik', 'A=2,B=1,C=1']);
  assert.equal(r.status, 0, `Senaryo 5: beklenen çıkış 0, gelen ${r.status}: ${r.stderr}\n${r.stdout}`);

  const cagrilar = cagrilari(d);
  const tur1Calls = cagrilar.filter((c) => c.istem.includes('Bağımsız ilk görüş'));
  const tur2Calls = cagrilar.filter((c) => c.istem.includes('katıldığın'));
  assert.ok(tur1Calls.length > 0, 'Senaryo 5: tur 1 istemleri kurulmalı');
  assert.ok(tur2Calls.length > 0, 'Senaryo 5: tur 2 istemleri kurulmalı');

  for (const c of tur1Calls) {
    assert.ok(c.istem.includes('En çok 60 kelime'), 'Senaryo 5: tur 1 isteminde "En çok 60 kelime" geçmeli');
    assert.ok(!c.istem.includes('yüzde'), 'Senaryo 5: tur 1 isteminde yüzde geçmemeli');
    assert.ok(!c.istem.includes('çarpan'), 'Senaryo 5: tur 1 isteminde çarpan geçmemeli');
    assert.ok(!/%\d/.test(c.istem), 'Senaryo 5: tur 1 isteminde yüzde değeri geçmemeli');
    assert.ok(!/×\d/.test(c.istem), 'Senaryo 5: tur 1 isteminde çarpan değeri geçmemeli');
  }
  for (const c of tur2Calls) {
    assert.ok(c.istem.includes('En çok 60 kelime'), 'Senaryo 5: tur 2 isteminde "En çok 60 kelime" geçmeli');
  }
}

// Senaryo 6: ×0 dışında tek persona bırakan --agirlik -> çıkış 2 ve "en az 2 persona" iletisi
{
  const d = hazirla(PERSONALAR);
  const r = kos(d, ['--agirlik', 'A=1,B=0,C=0']);
  assert.equal(r.status, 2, `Senaryo 6: beklenen çıkış 2, gelen ${r.status}: ${r.stderr}\n${r.stdout}`);
  assert.ok(
    `${r.stderr}\n${r.stdout}`.includes('en az 2 persona'),
    `Senaryo 6: "en az 2 persona" iletisi olmalı: ${r.stderr}${r.stdout}`
  );
}

console.log('tartis-agirlik.test ok');
