// Kapı: PLAN adım 344 — kod standardı bekçisi: kurallar kodla denetlenir.
// mdk-standart.mjs standartDenetle({ kok, taban }) → { ihlaller, uyarilar }: değişen dosyalarda dış paket importu,
// yeni döngüsel import, satır tavanı (standart.json; tabanda zaten aşkınsa yalnız büyüme uyarı), katman kuralı ve
// (kuruluysa) ast-grep `sg` kuralları. mdk-adim kapı sonrası regresyondan sonra koşar: ihlal → deneme başarısız (standart).
import assert from 'node:assert/strict';
import { chmodSync } from 'node:fs';
import { KOK, commit, depo, gecici, git, join, kos, mkdirSync, oku, stub, writeFileSync } from './yardim.mjs';
import { standartDenetle } from '../mdk-standart.mjs';

const STANDART = JSON.stringify({ tavan: 20, izinliPaketler: ['electron'], katmanlar: [{ kaynak: 'panel/', yasak: ['uygulama/'] }] });
const satirlar = (n) => Array.from({ length: n }, (_, i) => `export const s${i} = ${i};`).join('\n') + '\n';
function kur(ek = {}) {
  const R = depo({ 'standart.json': STANDART, 'a.mjs': "import { b } from './b.mjs';\nexport const a = b;\n", 'b.mjs': 'export const b = 1;\n', 'buyuk.mjs': satirlar(30), 'panel/p.mjs': 'export const p = 1;\n', 'uygulama/u.mjs': 'export const u = 1;\n', ...ek });
  commit(R, 'ilk');
  return R;
}

// Senaryo 1: dış paket import eden dosya → ihlal; mdk-adim'de deneme başarısız ve ihlal ipucu olarak gider.
{
  const R = kur();
  writeFileSync(join(R, 'yeni.mjs'), "import express from 'express';\nimport { readFileSync } from 'node:fs';\nimport { app } from 'electron';\nexport default express;\n");
  const s = standartDenetle({ kok: R });
  assert.equal(s.ihlaller.filter((x) => /express/.test(x)).length, 1, 'Senaryo 1: express ihlal: ' + JSON.stringify(s));
  assert.ok(!s.ihlaller.some((x) => /node:fs|electron/.test(x)), 'Senaryo 1: yerleşik ve izinli paket ihlal değil');

  const T = gecici('standart-adim-'), P = join(T, 'proje'), D = join(T, 'stub');
  stub(D, "if (/Önceki deneme/.test(ISTEM)) yaz(join('ipucu.txt'), ISTEM); yaz('c.mjs', \"import x from 'lodash';\\nexport default x;\\n\");".replace("join('ipucu.txt')", JSON.stringify(join(T, 'ipucu.txt'))));
  depo({ 'standart.json': STANDART, 'PLAN.md': `Yürütücü: opencode\nModeller: m/a, m/b\n\n## Epic 9 — S\n- Durum: gelistirme\n\n- [ ] 1. Bir\n  - Ne: \`c.mjs\`\n  - Kapı: \`node -e "process.exit(require('fs').existsSync('c.mjs')?0:1)"\`\n` }, { R: P });
  commit(P, 'ilk');
  const r = kos(join(KOK, 'mdk-adim.mjs'), ['1'], { cwd: P, env: { STUB_DIR: D, MDK_OPENCODE: join(D, 'opencode.mjs'), MDK_KILIT: join(T, 'kilit'), MDK_KILIT_BEKLE: '1', MDK_ONKONTROL_YOK: '1', POLL: '1', DENEME: '1', SURE: '30', MDK_HAKEM: '0' } });
  assert.notEqual(r.kod, 0, 'Senaryo 1: standart ihlalinde story geçmemeli\n' + r.cikti);
  assert.match(r.cikti, /başarısız \(standart\)/, 'Senaryo 1: neden standart\n' + r.cikti);
  assert.match(oku(join(T, 'ipucu.txt')), /lodash/, 'Senaryo 1: ihlal sonraki denemeye ipucu olarak gitmeli');
}

// Senaryo 2: yeni döngüsel import → döngüdeki dosyalar sırayla söylenir.
{
  const R = kur();
  writeFileSync(join(R, 'b.mjs'), "import { a } from './a.mjs';\nexport const b = 1;\nexport const c = () => a;\n");
  const s = standartDenetle({ kok: R });
  const d = s.ihlaller.find((x) => /döngü/i.test(x));
  assert.ok(d, 'Senaryo 2: döngü ihlali: ' + JSON.stringify(s));
  assert.ok(/a\.mjs → b\.mjs → a\.mjs|b\.mjs → a\.mjs → b\.mjs/.test(d), 'Senaryo 2: döngü sırası: ' + d);
}

// Senaryo 3: satır tavanını ilk kez aşan dosya → ihlal; tabanda zaten aşkın dosya yalnız büyüdüyse → uyarı.
{
  const R = kur();
  writeFileSync(join(R, 'b.mjs'), satirlar(25));
  writeFileSync(join(R, 'buyuk.mjs'), satirlar(35));
  const s = standartDenetle({ kok: R });
  assert.ok(s.ihlaller.some((x) => /b\.mjs/.test(x) && /tavan|satır/.test(x)), 'Senaryo 3: b.mjs ilk kez aştı → ihlal: ' + JSON.stringify(s));
  assert.ok(!s.ihlaller.some((x) => /buyuk\.mjs/.test(x)), 'Senaryo 3: buyuk.mjs ihlal değil');
  assert.ok(s.uyarilar.some((x) => /buyuk\.mjs/.test(x)), 'Senaryo 3: buyuk.mjs büyüdü → uyarı');
}

// Senaryo 4: katman kuralı (panel/ → uygulama/ yasak) → ihlal eden import ihlal olur.
{
  const R = kur();
  writeFileSync(join(R, 'panel/p.mjs'), "import { u } from '../uygulama/u.mjs';\nexport const p = u;\n");
  const s = standartDenetle({ kok: R });
  assert.ok(s.ihlaller.some((x) => /katman/i.test(x) && /panel\/p\.mjs/.test(x)), 'Senaryo 4: katman ihlali: ' + JSON.stringify(s));
}

// Senaryo 5: sg kurulu ve kurallar/*.yml var → bulguları eklenir; kurulu değilse sessizce atlanır.
{
  const R = kur({ 'kurallar/r.yml': 'id: konsol-yok\nlanguage: javascript\nrule:\n  pattern: console.log($$$)\n' });
  writeFileSync(join(R, 'b.mjs'), "export const b = 1;\nconsole.log(b);\n");
  const yok = standartDenetle({ kok: R, env: { ...process.env, PATH: '/nonexistent' } });
  assert.ok(!yok.ihlaller.some((x) => /konsol-yok/.test(x)), 'Senaryo 5: sg yokken sessizce atlanır');
  const BIN = gecici('sg-bin-');
  writeFileSync(join(BIN, 'sg'), `#!/bin/sh\necho '[{"ruleId":"konsol-yok","message":"console.log yasak","file":"b.mjs","range":{"start":{"line":1}}}]'\n`);
  chmodSync(join(BIN, 'sg'), 0o755);
  const var_ = standartDenetle({ kok: R, env: { ...process.env, PATH: `${BIN}:${process.env.PATH}` } });
  assert.ok(var_.ihlaller.some((x) => /konsol-yok/.test(x) && /b\.mjs:2/.test(x)), 'Senaryo 5: sg bulgusu eklenmeli: ' + JSON.stringify(var_));
}

console.log('mdk-standart ok');
