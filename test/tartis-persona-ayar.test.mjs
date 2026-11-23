// Kapı (adım 229): Tartışma ve çözümün yalnız seçili personalarla, ağırlığa göre üretilmesi
// Kullanım: node test/tartis-persona-ayar.test.mjs

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SCRIPT = resolve('epic-tartis.mjs');
const PERSONALAR = [
  { ad: 'Ürün Sahibi', optimize: 'değer', korluk: 'kör1', soru: 'soru1' },
  { ad: 'Mühendis', optimize: 'teknik', korluk: 'kör2', soru: 'soru2' },
  { ad: 'Eleştirmen', optimize: 'risk', korluk: 'kör3', soru: 'soru3' },
];

function fakeYaz(dir) {
  const p = join(dir, 'fake-opencode.mjs');
  writeFileSync(
    p,
    `#!/usr/bin/env node
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.env.STUB_DIR;
const args = process.argv.slice(2);
let model = '';
for (let i = 0; i < args.length; i++) if (args[i] === '-m') model = args[i + 1];
const istem = args.length ? args[args.length - 1] : '';
const cfile = join(dir, 'counter');
const lfile = join(dir, 'counter.lock');
while (true) {
  try {
    mkdirSync(lfile);
    break;
  } catch {
    const start = Date.now();
    while (Date.now() - start < 2) {}
  }
}
let n = 0;
try { n = parseInt(readFileSync(cfile, 'utf8'), 10) || 0; } catch {}
n += 1;
writeFileSync(cfile, String(n));
appendFileSync(join(dir, 'calls.log'), JSON.stringify({ model, istem, sira: n }) + '\\n');
try { rmdirSync(lfile); } catch {}
console.log(JSON.stringify({ type: 'text', part: { text: 'YANIT ' + n } }));
`
  );
  chmodSync(p, 0o755);
}

function hazirla(dir, isIcerik = 'Örnek iş 7', planIcerik = null) {
  mkdirSync(join(dir, 'persona'), { recursive: true });
  mkdirSync(join(dir, 'epic', '7'), { recursive: true });
  writeFileSync(
    join(dir, 'PLAN.md'),
    planIcerik || 'Görev persona: m/bir, m/iki\n\n## Epic 7 — İş\n- [ ] 1. Adım\n  - Kapı: `true`\n'
  );
  writeFileSync(join(dir, 'persona', 'takim.json'), JSON.stringify({ personalar: PERSONALAR }, null, 2));
  if (isIcerik !== null) writeFileSync(join(dir, 'epic', '7', 'is.md'), isIcerik);
  fakeYaz(dir);
}

function kos(dir, args, extra) {
  const env = { ...process.env, MDK_OPENCODE: join(dir, 'fake-opencode.mjs'), STUB_DIR: dir, EPIC_SURE: '10' };
  if (extra) Object.assign(env, extra);
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: dir, env, encoding: 'utf8', timeout: 30000 });
}

function cagrilari(dir) {
  const p = join(dir, 'calls.log');
  if (!existsSync(p)) return [];
  return readFileSync(p, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

// =============================================================================
// Vaka 1: hayir işaretli persona turlara girmez; agir işaretli persona 3 kat
//         ağırlık alır; kırmızı kapı ve kota riskleri bastırılamaz;
//         tartisma.json ayarları ve filtrelenmiş personaları kaydeder.
// =============================================================================
{
  const d = mkdtempSync(join(tmpdir(), 'tartis-ayar-1-'));
  const plan = `Görev persona: m/bir, m/iki

## Epic 7 — Persona Ayar Testi
- Personalar: Ürün Sahibi=agir, Eleştirmen=hayir
- [ ] 1. Adım
  - Kapı: \`true\`
`;
  hazirla(d, 'İş içeriği 7', plan);
  const r = kos(d, ['7']);
  assert.equal(r.status, 0, `epic-tartis çıkış kodu 0 olmalı:\nstderr: ${r.stderr}\nstdout: ${r.stdout}`);

  const ciktiYolu = join(d, 'epic', '7', 'tartisma.json');
  assert.ok(existsSync(ciktiYolu), 'epic/7/tartisma.json dosyası oluşturulmalı');
  const tj = JSON.parse(readFileSync(ciktiYolu, 'utf8'));

  assert.equal(tj.durum, 'bitti', 'tartışma başarıyla tamamlanmalı');

  // (1.1) tartisma.json hangi personaların hariç, hangilerinin ağırlıklı olduğunu kaydeder
  assert.ok(tj.personaAyar, 'tartisma.json içinde personaAyar nesnesi yer almalı');
  assert.equal(tj.personaAyar['Ürün Sahibi'], 'agir', 'Ürün Sahibi agir olarak kaydedilmeli');
  assert.equal(tj.personaAyar['Eleştirmen'], 'hayir', 'Eleştirmen hayir olarak kaydedilmeli');

  // (1.2) hayir işaretli persona değerlendirme, tartışma ve uzlaşı turlarına hiç girmez
  assert.equal(tj.personalar.length, 2, 'hayir işaretli persona tj.personalar listesinden çıkarılmalı');
  assert.ok(!tj.personalar.some((p) => p.ad === 'Eleştirmen'), 'Eleştirmen tj.personalar içinde bulunmamalı');
  assert.deepEqual(
    tj.personalar.map((p) => p.ad).sort(),
    ['Mühendis', 'Ürün Sahibi'],
    'personalar listesinde sadece Mühendis ve Ürün Sahibi kalmalı'
  );

  // Tur 1 mesajları
  assert.equal(tj.turlar[0].mesajlar.length, 2, 'Tur 1 değerlendirme yalnız seçili 2 personadan oluşmalı');
  assert.ok(!tj.turlar[0].mesajlar.some((m) => m.persona === 'Eleştirmen'), 'Tur 1 mesajlarında Eleştirmen olmamalı');

  // Tur 2 mesajları
  assert.equal(tj.turlar[1].mesajlar.length, 2, 'Tur 2 tartışma yalnız seçili 2 personadan oluşmalı');
  assert.ok(!tj.turlar[1].mesajlar.some((m) => m.persona === 'Eleştirmen'), 'Tur 2 mesajlarında Eleştirmen olmamalı');

  // Çağrılar doğrulaması
  const calls = cagrilari(d);
  assert.equal(calls.length, 5, '2 değerlendirme + 2 tartışma + 1 uzlaşı = toplam 5 çağrı olmalı');

  // Tur 1 çağrıları
  const tur1Calls = calls.filter((c) => c.istem.includes('Bağımsız ilk görüş'));
  assert.equal(tur1Calls.length, 2, 'Tur 1 için tam 2 çağrı yapılmalı');
  assert.ok(!tur1Calls.some((c) => c.istem.includes('Eleştirmen')), 'Tur 1 istemlerinde Eleştirmen çağrısı olmamalı');

  // Tur 2 çağrıları
  const tur2Calls = calls.filter((c) => c.istem.includes('katıldığın'));
  assert.equal(tur2Calls.length, 2, 'Tur 2 için tam 2 çağrı yapılmalı');
  assert.ok(!tur2Calls.some((c) => c.istem.includes('Sen "Eleştirmen" personasısın')), 'Tur 2 istemlerinde Eleştirmen olmamalı');

  // Tur 3 çağrısı (Uzlaşı)
  const tur3Calls = calls.filter((c) => c.istem.includes('## Tahmini story listesi') || c.istem.includes('Tarafsız moderatörsün'));
  assert.equal(tur3Calls.length, 1, 'Tur 3 için tam 1 çağrı yapılmalı');
  const tur3 = tur3Calls[0];

  // (1.3) agir işaretli personaların görüşü uzlaşıda 3 kat ağırlıkla değerlendirilir
  assert.ok(tur3.istem.includes('Ürün Sahibi'), 'Tur 3 istemi agir persona olan Ürün Sahibi adını içermeli');
  assert.ok(
    tur3.istem.includes('3 kat') || tur3.istem.includes('×3') || tur3.istem.includes('çarpan: 3'),
    'Tur 3 isteminde agir persona için 3 kat ağırlık vurgulanmalı'
  );

  // (1.4) kırmızı kapı ve kota riskleri yine hiçbir ağırlıkla bastırılamaz (emniyet kuralı)
  assert.ok(
    tur3.istem.includes('kırmızı kapı') || tur3.istem.includes('red gate'),
    'Tur 3 isteminde kırmızı kapı emniyet kuralı yer almalı'
  );
  assert.ok(
    tur3.istem.includes('kota') || tur3.istem.includes('model'),
    'Tur 3 isteminde kota/model yetersizliği kuralı yer almalı'
  );
  assert.ok(
    tur3.istem.includes('bastırılamaz'),
    'Tur 3 isteminde hiçbir ağırlıkla bastırılamaz emniyet cümlesi yer almalı'
  );

  // Tur 3 moderatör persona adlarında hariç tutulan persona olmamalı
  assert.ok(
    !tur3.istem.includes('Eleştirmen'),
    'Tur 3 isteminde hariç tutulan Eleştirmen personası aktif listelerde geçmemeli'
  );
}

// =============================================================================
// Vaka 2: Birden fazla persona ağırlıklı (agir) olduğunda çoklu ağırlık ve emniyet
// =============================================================================
{
  const d = mkdtempSync(join(tmpdir(), 'tartis-ayar-2-'));
  const plan = `Görev persona: m/bir, m/iki

## Epic 7 — Çoklu Ağırlık Testi
- Personalar: Ürün Sahibi=agir, Mühendis=agir
- [ ] 1. Adım
  - Kapı: \`true\`
`;
  hazirla(d, 'İş içeriği 7', plan);
  const r = kos(d, ['7']);
  assert.equal(r.status, 0, `epic-tartis çıkış kodu 0 olmalı:\nstderr: ${r.stderr}`);

  const tj = JSON.parse(readFileSync(join(d, 'epic', '7', 'tartisma.json'), 'utf8'));
  assert.equal(tj.durum, 'bitti');
  assert.equal(tj.personalar.length, 3, 'hayir olmadığı için 3 persona da katılmalı');
  assert.deepEqual(tj.personaAyar, { 'Ürün Sahibi': 'agir', 'Mühendis': 'agir' });

  const calls = cagrilari(d);
  const tur3Calls = calls.filter((c) => c.istem.includes('## Tahmini story listesi') || c.istem.includes('Tarafsız moderatörsün'));
  assert.equal(tur3Calls.length, 1);
  const tur3 = tur3Calls[0];

  assert.ok(tur3.istem.includes('Ürün Sahibi'), 'Tur 3 istemi Ürün Sahibi ağırlığını içermeli');
  assert.ok(tur3.istem.includes('Mühendis'), 'Tur 3 istemi Mühendis ağırlığını içermeli');
  assert.ok(
    tur3.istem.includes('3 kat') || tur3.istem.includes('×3') || tur3.istem.includes('çarpan: 3'),
    'Tur 3 isteminde çoklu ağırlık için 3 kat çarpanı yer almalı'
  );
  assert.ok(tur3.istem.includes('bastırılamaz'), 'Tur 3 isteminde mutlak emniyet kuralı yer almalı');
}

// =============================================================================
// Vaka 3: Sınır durumu: Çalışacak persona ikiden azsa tartışma başlamaz ve nedeni yazılır
// =============================================================================
// 3a. 3 personadan 2'si hayir (kalan: 1 persona < 2)
{
  const d = mkdtempSync(join(tmpdir(), 'tartis-ayar-3a-'));
  const plan = `Görev persona: m/bir, m/iki

## Epic 7 — Yetersiz Persona
- Personalar: Mühendis=hayir, Eleştirmen=hayir
- [ ] 1. Adım
  - Kapı: \`true\`
`;
  hazirla(d, 'İş içeriği 7', plan);
  const r = kos(d, ['7']);

  // cik2 çağrıldığı için çıkış kodu 2 olmalı (ya da non-zero)
  assert.equal(r.status, 2, 'çalışacak persona 2\'den az olduğunda çıkış kodu 2 olmalı');

  // Nedeni yazılmalı
  const cikti = `${r.stderr}\n${r.stdout}`.toLowerCase();
  assert.ok(
    cikti.includes('persona') && (cikti.includes('2') || cikti.includes('az') || cikti.includes('yetersiz')),
    `hata iletisinde neden belirtilmeli: "${r.stderr.trim()}"`
  );

  // Tartışma başlamamalı: opencode/model çağrısı yapılmamalı
  const calls = cagrilari(d);
  assert.equal(calls.length, 0, 'çalışacak persona 2\'den azsa tartışma başlamamalı ve çağrı yapılmamalı');
}

// 3b. Tüm personalar hayir (kalan: 0 persona < 2)
{
  const d = mkdtempSync(join(tmpdir(), 'tartis-ayar-3b-'));
  const plan = `Görev persona: m/bir, m/iki

## Epic 7 — Sıfır Persona
- Personalar: Ürün Sahibi=hayir, Mühendis=hayir, Eleştirmen=hayir
- [ ] 1. Adım
  - Kapı: \`true\`
`;
  hazirla(d, 'İş içeriği 7', plan);
  const r = kos(d, ['7']);

  assert.equal(r.status, 2, 'tüm personalar hariç tutulduğunda çıkış kodu 2 olmalı');
  const calls = cagrilari(d);
  assert.equal(calls.length, 0, 'tartışma başlamamalı ve çağrı yapılmamalı');
}

// =============================================================================
// Vaka 4: Ayar yoksa mevcut davranış (ve tek Odak-persona) aynen sürer
// =============================================================================
// 4a. Ayar yokken varsayılan davranış
{
  const d = mkdtempSync(join(tmpdir(), 'tartis-ayar-4a-'));
  const plan = `Görev persona: m/bir, m/iki

## Epic 7 — Ayarsız Epic
- [ ] 1. Adım
  - Kapı: \`true\`
`;
  hazirla(d, 'İş içeriği 7', plan);
  const r = kos(d, ['7']);
  assert.equal(r.status, 0, `ayar yokken çıkış kodu 0 olmalı:\nstderr: ${r.stderr}`);

  const tj = JSON.parse(readFileSync(join(d, 'epic', '7', 'tartisma.json'), 'utf8'));
  assert.equal(tj.durum, 'bitti');
  assert.equal(tj.personalar.length, 3, 'ayar yokken tüm personalar katılmalı');
  assert.ok(!tj.personaAyar, 'ayar yokken personaAyar null veya tanımsız olmalı');
  assert.equal(tj.odak, null, 'odak belirlenmemiş olmalı');

  const calls = cagrilari(d);
  assert.equal(calls.length, 7, 'ayar yokken 3 persona için olağan 7 çağrı yapılmalı');
}

// 4b. Tek Odak-persona ayarı aynen korunmalı
{
  const d = mkdtempSync(join(tmpdir(), 'tartis-ayar-4b-'));
  const plan = `Görev persona: m/bir, m/iki

## Epic 7 — Odak Persona
- Odak-persona: Mühendis
- [ ] 1. Adım
  - Kapı: \`true\`
`;
  hazirla(d, 'İş içeriği 7', plan);
  const r = kos(d, ['7']);
  assert.equal(r.status, 0, `odak persona ile çıkış kodu 0 olmalı:\nstderr: ${r.stderr}`);

  const tj = JSON.parse(readFileSync(join(d, 'epic', '7', 'tartisma.json'), 'utf8'));
  assert.equal(tj.durum, 'bitti');
  assert.equal(tj.personalar.length, 3, 'odak ayarında personalar filtrelenmez, hepsi katılır');
  assert.ok(tj.odak, 'tj.odak nesnesi bulunmalı');
  assert.equal(tj.odak.ad, 'Mühendis');
  assert.equal(tj.odak.carpan, 3);

  const calls = cagrilari(d);
  const tur3Calls = calls.filter((c) => c.istem.includes('## Tahmini story listesi') || c.istem.includes('Tarafsız moderatörsün'));
  assert.equal(tur3Calls.length, 1);
  const tur3 = tur3Calls[0];
  assert.ok(tur3.istem.includes('Mühendis'), 'Tur 3 isteminde odak persona geçmeli');
  assert.ok(
    tur3.istem.includes('3 kat') || tur3.istem.includes('×3') || tur3.istem.includes('çarpan: 3'),
    'Tur 3 isteminde 3 kat çarpan geçmeli'
  );
  assert.ok(tur3.istem.includes('bastırılamaz'), 'Tur 3 isteminde emniyet kuralı yer almalı');
}

// =============================================================================
// Vaka 5: CLI üzerinden --personalar argümanı verilmesi (isteğe bağlı CLI desteği)
// =============================================================================
{
  const d = mkdtempSync(join(tmpdir(), 'tartis-ayar-5-'));
  const plan = `Görev persona: m/bir, m/iki

## Epic 7 — CLI Persona Testi
- [ ] 1. Adım
  - Kapı: \`true\`
`;
  hazirla(d, 'İş içeriği 7', plan);
  const r = kos(d, ['7', '--personalar', 'Ürün Sahibi=agir,Eleştirmen=hayir']);
  // CLI argümanı uygulanmışsa tam doğrula
  if (r.status === 0) {
    const tj = JSON.parse(readFileSync(join(d, 'epic', '7', 'tartisma.json'), 'utf8'));
    assert.equal(tj.durum, 'bitti');
    assert.equal(tj.personalar.length, 2, 'CLI --personalar ile hayir persona elenmeli');
    assert.ok(!tj.personalar.some((p) => p.ad === 'Eleştirmen'));
    assert.ok(tj.personaAyar, 'tj.personaAyar yazılmalı');
    assert.equal(tj.personaAyar['Ürün Sahibi'], 'agir');
    assert.equal(tj.personaAyar['Eleştirmen'], 'hayir');
  }
}

console.log('tartis-persona-ayar.test ok');
