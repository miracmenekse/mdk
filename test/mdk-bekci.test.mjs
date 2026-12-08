// Kapı: PLAN adım 324 — bekçi: izdüşüm kayması, değişmez ihlali, sahipsiz koşu ve YZ payı.
// mdk-bekci.mjs süreç olarak başlatılır; her senaryo gerçek geçici projelerde çalıştırılarak sınanır.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { depo, commit, git, kos, temizEnv, KOK } from './yardim.mjs';

const BEKCI = join(KOK, 'mdk-bekci.mjs');

// Yolun ara dizinlerini kurup dosyayı yazar.
const yaz = (R, ad, icerik) => {
  const yol = join(R, ad);
  mkdirSync(dirname(yol), { recursive: true });
  writeFileSync(yol, icerik);
};

// Olay günlüğü satırları; okuyucu seq ve anahtar ister.
const olay = (seq, tur, varlik, veri, aktor, anahtar) => ({
  seq,
  ts: 1_700_000_000_000 + seq,
  tur,
  varlik,
  veri,
  aktor,
  anahtar,
});

const olaylariYaz = (R, olaylar) =>
  yaz(R, '.mdk/olaylar.jsonl', olaylar.map((x) => JSON.stringify(x)).join('\n') + '\n');

// stdout'u ayrı döndüren koşturucu (--json çıktısı stderr ile karışmasın).
const kosStdout = (R, args = []) => {
  const r = spawnSync(process.execPath, [BEKCI, ...args], { cwd: R, env: temizEnv(), encoding: 'utf8' });
  return { kod: r.status, stdout: r.stdout || '', stderr: r.stderr || '', cikti: (r.stdout || '') + (r.stderr || '') };
};

const planTamam = `# PLAN

## Epic 1 — Birinci
- Durum: gelistirme
- [x] 10. Birinci story
  - Kabul: birinci
  - Kapı: node test/a.test.mjs
`;

const panoBekliyor = [
  { id: 5, baslik: 'Epic 1 panosu', not: '', durum: 'bekliyor', epic: 1, ts: '2026-01-01T00:00:00.000Z' },
];

// Epic bitmiş (tüm story'ler geçti) ama panodaki madde hâlâ "bekliyor".
const bitenEpicAmaPanoBekliyor = () => {
  const R = depo({
    'PLAN.md': planTamam,
    'yapilacaklar.json': JSON.stringify(panoBekliyor, null, 2),
  });
  olaylariYaz(R, [
    olay(1, 'epic_acildi', 'epic', { no: 1, storyler: [10], pano: 5 }, 'goc', 'goc:epic:1'),
    olay(2, 'story_basladi', 'story', { no: 10 }, 'kod', 'story_basladi:10'),
    olay(3, 'story_gecti', 'story', { no: 10 }, 'kod', 'story_gecti:10'),
  ]);
  commit(R, 'başlangıç');
  return R;
};

// Senaryo 1: Epic bitti ama pano "bekliyor" → bekçi fark satırı basar, çıkış 1 olur, dosya değişmez.
{
  const R = bitenEpicAmaPanoBekliyor();
  const onceHead = git(R, 'rev-parse', 'HEAD').stdout.trim();
  const r = kos(BEKCI, [], { cwd: R });

  assert.equal(r.kod, 1, `bulgu varken bekçi çıkış 1 vermeli: ${r.cikti}`);
  assert.match(r.cikti, /fark|kayma/i, 'fark satırı basılmalı');
  assert.match(r.cikti, /\b5\b/, 'fark 5 numaralı pano maddesini adlandırmalı');
  assert.match(r.cikti, /bekliyor/i, 'fark eski durumu göstermeli');
  assert.match(r.cikti, /bitti/i, 'fark beklenen yeni durumu (bitti) söylemeli');

  const pano = JSON.parse(readFileSync(join(R, 'yapilacaklar.json'), 'utf8'));
  assert.equal(pano.find((x) => x.id === 5)?.durum, 'bekliyor', '--duzelt yokken pano değişmemeli');
  assert.equal(git(R, 'rev-parse', 'HEAD').stdout.trim(), onceHead, '--duzelt yokken commit atılmamalı');
}

// Senaryo 2: Aynı durum --duzelt ile çalışır → motor düzeltir, tek commit atılır, tekrar koşu çıkış 0 olur.
{
  const R = bitenEpicAmaPanoBekliyor();
  const onceSayi = Number(git(R, 'rev-list', '--count', 'HEAD').stdout.trim());

  kos(BEKCI, ['--duzelt'], { cwd: R });

  const pano = JSON.parse(readFileSync(join(R, 'yapilacaklar.json'), 'utf8'));
  assert.equal(pano.find((x) => x.id === 5)?.durum, 'bitti', '--duzelt panodaki maddeyi bitti yapmalı');

  const sonraSayi = Number(git(R, 'rev-list', '--count', 'HEAD').stdout.trim());
  assert.equal(sonraSayi - onceSayi, 1, '--duzelt tam olarak tek commit atmalı');

  const tekrar = kos(BEKCI, [], { cwd: R });
  assert.equal(tekrar.kod, 0, `düzeltmeden sonra temiz koşu çıkış 0 olmalı: ${tekrar.cikti}`);
}

// Senaryo 3: "gelistirme" durumunda story'si olmayan Epic → değişmez ihlali adıyla söylenir.
{
  const R = depo({
    'PLAN.md': `# PLAN

## Epic 7 — Storysuz Epic
- Durum: gelistirme
`,
  });
  olaylariYaz(R, [
    olay(1, 'epic_acildi', 'epic', { no: 7, storyler: [], pano: null }, 'goc', 'goc:epic:7'),
    olay(2, 'plan_onaylandi', 'epic', { no: 7 }, 'insan', 'plan_onaylandi:7'),
  ]);
  commit(R, 'başlangıç');

  const r = kos(BEKCI, [], { cwd: R });

  assert.equal(r.kod, 1, `değişmez ihlalinde çıkış 1 olmalı: ${r.cikti}`);
  assert.match(r.cikti, /ihlal|değişmez/i, 'bulgu değişmez ihlali olarak söylenmeli');
  assert.match(r.cikti, /(Epic\s*7|Storysuz Epic)/, 'ihlal Epic adıyla söylenmeli');
  assert.match(r.cikti, /story/i, 'ihlalde story eksikliği geçmeli');
  assert.match(r.cikti, /yok|eksik|olmadan/i, 'story yokluğu söylenmeli');
}

// Senaryo 4: PLAN ve arşivde aynı numaralı iki story → ikisi de adıyla söylenir.
{
  const R = depo({
    'PLAN.md': `# PLAN

## Epic 1 — Birinci
- [ ] 500. Plandaki kopya
  - Kabul: bir
  - Kapı: node test/a.test.mjs
`,
    'PLAN-gecmis.md': `# PLAN geçmişi (test)

## Epic 9 — Eski
- [x] 500. Arşivdeki kopya
  - Kabul: iki
  - Kapı: node test/b.test.mjs
`,
  });
  commit(R, 'başlangıç');

  const r = kos(BEKCI, [], { cwd: R });

  assert.equal(r.kod, 1, `çakışan story numarasında çıkış 1 olmalı: ${r.cikti}`);
  assert.match(r.cikti, /500/, 'çakışan story numarası söylenmeli');
  assert.ok(r.cikti.includes('Plandaki kopya'), 'PLAN tarafındaki story adıyla söylenmeli');
  assert.ok(r.cikti.includes('Arşivdeki kopya'), 'arşiv tarafındaki story adıyla söylenmeli');
}

// Senaryo 5: .mdk-log/wt/ altında koşan süreci olmayan bir worktree → "sahipsiz koşu" uyarısı çıkar.
{
  const R = depo({ 'PLAN.md': '# PLAN\n' });
  commit(R, 'başlangıç');

  // Ölmüş bir süreç numarası: kısa süreli çocuk süreç bitti, pid'i artık yaşamıyor.
  const olu = spawnSync(process.execPath, ['-e', ''], { encoding: 'utf8' });
  const wt = join(R, '.mdk-log', 'wt', `adim-4242-${olu.pid}`);
  mkdirSync(dirname(wt), { recursive: true });
  const ac = git(R, 'worktree', 'add', '--detach', wt, 'HEAD');
  assert.equal(ac.status, 0, `worktree kurulmalı: ${ac.stderr}`);

  const r = kos(BEKCI, [], { cwd: R });

  assert.match(r.cikti, /sahipsiz koşu/i, 'koşan süreci olmayan worktree "sahipsiz koşu" uyarısı vermeli');
}

// Senaryo 6: Olaylarda aktörler kod 8, insan 1, yz 1 → --json çıktısında yzPayi 0.1 olur.
{
  const olaylar = [];
  for (let i = 1; i <= 10; i++) {
    const aktor = i <= 8 ? 'kod' : i === 9 ? 'insan' : 'yz';
    olaylar.push(olay(i, 'epic_acildi', 'epic', { no: i, storyler: [], pano: null }, aktor, `goc:epic:${i}`));
  }
  const plan = ['# PLAN', ''];
  for (let i = 1; i <= 10; i++) plan.push(`## Epic ${i} — E${i}`, '- Durum: analiz', '');
  const R = depo({ 'PLAN.md': plan.join('\n') });
  olaylariYaz(R, olaylar);
  commit(R, 'başlangıç');

  const r = kosStdout(R, ['--json']);
  let sonuc;
  try {
    sonuc = JSON.parse(r.stdout);
  } catch {
    assert.fail(`--json geçerli JSON basmalı: ${r.stdout}${r.stderr}`);
  }

  assert.equal(sonuc.yzPayi, 0.1, `yzPayi 0.1 olmalı, gelen: ${sonuc.yzPayi}`);
}

// Senaryo 7: Commit edilmemiş PLAN.md değişikliği → bulgu olarak söylenir, dosya değişmez.
{
  const PLAN = `# PLAN

## Epic 1 — Birinci
- Durum: analiz
`;
  const R = depo({ 'PLAN.md': PLAN });
  commit(R, 'başlangıç');

  const kirli = `${PLAN}\n- elle eklenen satır\n`;
  writeFileSync(join(R, 'PLAN.md'), kirli);

  const r = kos(BEKCI, [], { cwd: R });

  assert.equal(r.kod, 1, `commit edilmemiş PLAN.md bulgu olmalı: ${r.cikti}`);
  assert.match(r.cikti, /PLAN\.md/, 'bulgu PLAN.md dosyasını adlandırmalı');
  assert.match(r.cikti, /commit|düzen|elle|kirli|değiş/i, 'değişiklik commit edilmemiş olarak söylenmeli');
  assert.equal(readFileSync(join(R, 'PLAN.md'), 'utf8'), kirli, 'düzeltme yokken PLAN.md değişmemeli');
}

console.log('mdk-bekci.test ok');
