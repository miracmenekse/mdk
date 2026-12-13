// Kapı (adım 384): senaryo kontrolü doğru yazılmış "Senaryo N:" mesajlarını görür,
// başlıktaki açıklama listesini sıra hatası saymaz; ret ipucu kontrolün sorun metnini aynen taşır.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { commit, depo } from './yardim.mjs';
import { kapiUret } from '../mdk-adim-kapi.mjs';
import { siraDenetle } from '../mdk-senaryo.mjs';

const ust = `import assert from 'node:assert/strict';\nimport { existsSync } from 'node:fs';\nimport { join } from 'node:path';\n`;

// Senaryo 1: beklenen değeri metin olan ve önceki argümanında metin bulunan assert'ler kabul edilir
{
  const esit = ust + `// Senaryo 1\nconst kip = 'plan';\nassert.equal(kip, 'plan', 'Senaryo 1: kip plan olmalı');\n`;
  assert.equal(siraDenetle(esit), null, 'Senaryo 1: beklenen değeri metin olan assert.equal reddedilmemeli');
  const dosya = ust + `// Senaryo 1\nconst R = '.';\nassert.ok(existsSync(join(R, 'a.json')), 'Senaryo 1: a.json yazılmalı');\n`;
  assert.equal(siraDenetle(dosya), null, 'Senaryo 1: önceki argümanında metin olan assert.ok reddedilmemeli');
  const ikisi = ust + `// Senaryo 1\nassert.equal('x', 'plan', 'Senaryo 1: a');\n// Senaryo 2\nassert.ok(existsSync(join('.', 'b.json')), "Senaryo 2: b");\n`;
  assert.equal(siraDenetle(ikisi), null, 'Senaryo 1: iki senaryo, tek ve çift tırnaklı mesajlarla kabul edilmeli');
}

// Senaryo 2: dosya başındaki "// Senaryo 1..3" açıklama listesi sıra hatası sayılmaz
{
  const metin = `// Kapı: üç senaryo\n// Senaryo 1: boş girdi\n// Senaryo 2: dolu girdi\n// Senaryo 3: hata\n` + ust +
    `// Senaryo 1\nassert.ok(true, 'Senaryo 1: a');\n// Senaryo 2\nassert.ok(true, 'Senaryo 2: b');\n// Senaryo 3\nassert.ok(true, \`Senaryo 3: c\`);\n`;
  assert.equal(siraDenetle(metin), null, 'Senaryo 2: başlık listesinden sonra sıralı etiketli vakalar kabul edilmeli');
}

// Senaryo 3: ilk görünüşleri 1, 3, 2 olan etiketler ya da Senaryo 2 için hiç mesajı olmayan kapı reddedilir; sorun numarayı söyler
{
  const sirasiz = ust + `// Senaryo 1\nassert.ok(true, 'Senaryo 1: a');\n// Senaryo 3\nassert.ok(true, 'Senaryo 3: c');\n// Senaryo 2\nassert.ok(true, 'Senaryo 2: b');\n`;
  const s1 = siraDenetle(sirasiz);
  assert.ok(s1?.sorun, 'Senaryo 3: sırasız etiketler reddedilmeli');
  assert.match(s1.sorun, /3\s*→\s*2/, 'Senaryo 3: sorun metni bozulan sırayı (3 → 2) söylemeli');
  const mesajsiz = ust + `// Senaryo 1\nassert.ok(true, 'Senaryo 1: a');\n// Senaryo 2\nassert.ok(true, 'davranış yok');\n`;
  const s2 = siraDenetle(mesajsiz);
  assert.ok(s2?.sorun, "Senaryo 3: 'Senaryo 2:' mesajı olmayan kapı reddedilmeli");
  assert.match(s2.sorun, /Senaryo 2\b/, 'Senaryo 3: sorun metni eksik mesajın numarasını söylemeli');
  assert.doesNotMatch(s2.sorun, /Senaryo 1\b/, 'Senaryo 3: mesajı doğru olan senaryo suçlanmamalı');
}

// Senaryo 4: kapi_senaryo ile reddedilen sırasız kapıdan sonra istem siraDenetle'nin sorun metnini aynen içerir
{
  const KAPI = 'test/k.test.mjs';
  const BLOK = `- [ ] 1. İş
  - Kabul: Verilen a, olunca b, beklenen c; Verilen d, olunca e, beklenen f; Verilen g, olunca h, beklenen i
  - Kapı: \`node test/k.test.mjs\``;
  const SIRASIZ = `import assert from 'node:assert/strict';\n// Senaryo 1\nassert.ok(false, 'Senaryo 1: yok');\n// Senaryo 3\nassert.ok(false, 'Senaryo 3: yok');\n// Senaryo 2\nassert.ok(false, 'Senaryo 2: yok');\n`;
  const R = depo({ 'PLAN.md': 'Kurallar (tüm adımlar için):\n\n## Epic 1 — A\n' + BLOK + '\n' });
  mkdirSync(join(R, '.mdk-log'), { recursive: true });
  const cp = commit(R, 'ilk');
  const istemler = [], metrikler = [];
  const once = process.cwd();
  process.chdir(R);
  try {
    await kapiUret({
      n: 1, blok: BLOK, kapilar: ['node test/k.test.mjs'], planMetni: 'Görev kapi: m/a\n', kurallar: 'KURALLAR', projeKural: '', cp,
      logd: join(R, '.mdk-log'), selfDir: R, modeller: ['m/a'], deneme: 2, senaryoZorunlu: true,
      yazDurum: () => {}, yazMetrik: (m) => metrikler.push(m),
      calistir: async (km, bas, istem, klog) => {
        istemler.push(istem);
        writeFileSync(klog, '');
        mkdirSync('test', { recursive: true });
        writeFileSync(KAPI, SIRASIZ);
        return { neden: 'sure', yurm: 'opencode', t0: Math.floor(Date.now() / 1000) };
      },
    });
  } finally { process.chdir(once); }
  assert.equal(metrikler[0]?.neden, 'kapi_senaryo', 'Senaryo 4: sırasız kapı kapi_senaryo ile reddedilmeli');
  assert.ok(istemler.length >= 2, 'Senaryo 4: reddedilen kapıdan sonra ikinci deneme istenmeli');
  const sorun = siraDenetle(SIRASIZ)?.sorun;
  assert.ok(sorun, 'Senaryo 4: siraDenetle sırasız kapıda sorun bulmalı');
  assert.ok(istemler[1].includes(sorun), `Senaryo 4: ikinci istem sorun metnini aynen içermeli: ${sorun}`);
}

console.log('senaryo-denetim: tamam');
