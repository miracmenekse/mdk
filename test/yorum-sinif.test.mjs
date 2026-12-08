// Kapı: PLAN adım 337 — panel yorumu önce kuralla sınıflanır.
// mdk-sinif.mjs yorumSinifla(metin) → { secim: onay|red|soru|degisiklik, kural } | null (belirsiz/uzun → null → model).
// mdk-uyandir yorumSinifi önce kurala bakar; istemde sınıf ve kaynak (kural|yz) yazar.
import assert from 'node:assert/strict';
import { KOK, existsSync, gecici, join, kos, mkdirSync, oku, satirlar, stub, writeFileSync } from './yardim.mjs';
import { kararEkle } from '../panel/karar.mjs';
import { yorumSinifla } from '../mdk-sinif.mjs';

const KARAR = join(KOK, 'mdk-karar.mjs');
const UYANDIR = join(KOK, 'mdk-uyandir.mjs');

// Senaryo 1: "tamamdır geliştir" → onay (kural).
assert.equal(yorumSinifla('Tamamdır geliştir')?.secim, 'onay', 'Senaryo 1: onay');
assert.equal(yorumSinifla('ONAYLIYORUM, devam')?.secim, 'onay', 'Senaryo 1: büyük harf (tr) onay');

// Senaryo 2: "hayır böyle olmaz" → red.
assert.equal(yorumSinifla('hayır böyle olmaz')?.secim, 'red', 'Senaryo 2: red');

// Senaryo 3: soru işaretiyle biten yorum → soru.
assert.equal(yorumSinifla('Bu ekran nerede görünecek?')?.secim, 'soru', 'Senaryo 3: soru');
assert.equal(yorumSinifla('tamam ama renk ne olacak ?')?.secim, 'soru', 'Senaryo 3: sonda ? olan soru (onay sözcüğü olsa da)');

// Senaryo 4: belirsiz uzun yorum → kural yok, model çağrılır.
{
  const uzun = 'Şöyle düşünüyorum, ilk bölüm iyi gibi ama ikinci kısımda akış biraz karışık geliyor, belki kullanıcılar oraya pek bakmaz, emin değilim açıkçası bir bakmak lazım';
  assert.equal(yorumSinifla(uzun), null, 'Senaryo 4: belirsiz uzun yorum kuralla sınıflanmamalı');
  const R = gecici('yorum-'), D = join(R, 'stub');
  writeFileSync(join(R, 'PLAN.md'), '# Plan\n\nGörev karar: m/k1\n\n## Epic 1 — A\n- [ ] 1. x\n');
  writeFileSync(join(R, 'y.txt'), uzun);
  stub(D, "metin('SEÇİM: degisiklik\\nGEREKÇE: akış');");
  const r = kos(KARAR, ['yorum', 'y.txt'], { cwd: R, env: { MDK_OPENCODE: join(D, 'opencode.mjs'), STUB_DIR: D } });
  assert.equal(r.kod, 0, 'Senaryo 4: çıkış 0\n' + r.cikti);
  assert.deepEqual(oku(join(D, 'modeller.log')).trim().split('\n'), ['m/k1'], 'Senaryo 4: model çağrılmalı');
  assert.equal(JSON.parse(oku(join(R, 'kararmodel.jsonl')).trim()).kaynak, 'yz', 'Senaryo 4: kaynak yz');
}

// Senaryo 5: uyandırıcı yorum alır → istemde sınıf ve kaynak yazar (kural: model çağrılmaz).
{
  const T = gecici('yorum-uyandir-'), D = join(T, 'stub');
  const YUR = join(T, 'yurutuculer.json'), CAGRI = join(T, 'cagri.log'), SAHTE_ANA = join(T, 'sahte-ana.mjs');
  mkdirSync(join(T, '.mdk-log'), { recursive: true });
  writeFileSync(YUR, JSON.stringify({ varsayilan: 'claude', liste: [{ ad: 'claude', baslik: 'Claude', planlayici: ['claude', '-p', '{istem}'] }] }));
  writeFileSync(SAHTE_ANA, `import fs from 'node:fs';\nfs.appendFileSync(${JSON.stringify(CAGRI)}, JSON.stringify(process.argv.slice(2)) + '\\n');\n`);
  writeFileSync(join(T, 'PLAN.md'), '# Plan\n\nGörev karar: m/k1\n\n## Epic 4 — B\n- [ ] 8. y\n  - Ne: `b.mjs`\n');
  stub(D, "metin('SEÇİM: soru');");
  kararEkle(T, { no: 8, tur: 'yorum', metin: 'hayır böyle olmaz' }, 1000);
  const r = kos(UYANDIR, [T, '--bir-kez'], { env: { MDK_YURUTUCULER: YUR, MDK_UYANDIR_KOMUT: SAHTE_ANA, MDK_OPENCODE: join(D, 'opencode.mjs'), STUB_DIR: D } });
  assert.equal(r.kod, 0, 'Senaryo 5: çıkış 0\n' + r.cikti);
  const cagri = satirlar(CAGRI).map((l) => JSON.parse(l));
  assert.equal(cagri.length, 1, 'Senaryo 5: tek çağrı');
  const istem = String(cagri[0][1]);
  assert.match(istem, /"red"/, 'Senaryo 5: istemde sınıf');
  assert.match(istem, /kaynak: kural/, 'Senaryo 5: istemde kaynak');
  assert.ok(!existsSync(join(D, 'modeller.log')), 'Senaryo 5: kural varken model çağrılmamalı');
}

console.log('yorum-sinif ok');
