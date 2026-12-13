// Kapı (adım 385): kapı yazan model bitirmeden önce `kapi-denetle.mjs --adim N` ile kendi kapısını denetler.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kapiUret } from '../mdk-adim-kapi.mjs';
import { KOK, commit, depo } from './yardim.mjs';

const KOMUT = fileURLToPath(new URL('../kapi-denetle.mjs', import.meta.url));
// Etiketi çalışma anında üret: bu dosyanın kendi "// Senaryo N" sayımını etkilemesin.
const etiket = (n) => `// Senaryo ${n}`;
const kos = (R) => spawnSync(process.execPath, [KOMUT, '--adim', '1', 'PLAN.md'], { cwd: R, encoding: 'utf8' });
const birlesik = (r) => `${r.stdout || ''}\n${r.stderr || ''}`;

function hazirla(plan, kapilar) {
  const R = mkdtempSync(join(tmpdir(), 'kapi-oz-'));
  writeFileSync(join(R, 'PLAN.md'), plan);
  for (const [yol, icerik] of Object.entries(kapilar)) {
    mkdirSync(dirname(join(R, yol)), { recursive: true });
    writeFileSync(join(R, yol), icerik);
  }
  return R;
}

const ikiSenaryo = `## K
- [ ] 1. İş
  - Kabul: Verilen a, olunca b, beklenen c; Verilen d, olunca e, beklenen f
  - Kapı: node test/kapi.test.mjs
`;

// Senaryo 1: eksik ya da sırasız "Senaryo N" etiketli kapı, --adim N ile çıkış 1 verir ve sorunu yazar
{
  const kapi = 'test/kapi.test.mjs';
  const eksik = `import assert from 'node:assert/strict';\n${etiket(1)}\nassert.ok(false, 'Senaryo 1: kırmızı');\n`;
  const r = kos(hazirla(ikiSenaryo, { [kapi]: eksik }));
  assert.equal(r.status, 1, 'Senaryo 1: eksik etiketli kapı çıkış 1 olmalı');
  assert.match(birlesik(r), /eksik/i, 'Senaryo 1: eksik senaryo sorunu yazılmalı');
  assert.match(birlesik(r), /\b2\b/, 'Senaryo 1: eksik senaryo numarası yazılmalı');
}
{
  const kapi = 'test/kapi.test.mjs';
  const sirasiz = `import assert from 'node:assert/strict';\n${etiket(2)}\nassert.ok(false, 'Senaryo 2: kırmızı');\n${etiket(1)}\nassert.ok(false, 'Senaryo 1: kırmızı');\n`;
  const r = kos(hazirla(ikiSenaryo, { [kapi]: sirasiz }));
  assert.equal(r.status, 1, 'Senaryo 1: sırasız etiketli kapı çıkış 1 olmalı');
  assert.match(birlesik(r), /sıralı değil/i, 'Senaryo 1: sıra sorununun metni yazılmalı');
}

// Senaryo 2: kod yazılmadan yeşil geçen kapı, --adim N ile çıkış 1 verir ve uygun iletiyi yazar
{
  const kapi = 'test/yesil.test.mjs';
  const plan = `## K\n- [ ] 1. İş\n  - Kapı: node ${kapi}\n`;
  const r = kos(hazirla(plan, { [kapi]: 'process.exit(0);\n' }));
  assert.equal(r.status, 1, 'Senaryo 2: kod yazılmadan geçen kapı çıkış 1 olmalı');
  assert.match(birlesik(r), /kod yazılmadan geçiyor/, 'Senaryo 2: kod yazılmadan geçiyor iletisi yazılmalı');
}

// Senaryo 3: sözdizimi temiz, senaryoları kapsayan ve kırmızı kapı, --adim N ile çıkış 0 verir ve temiz der
{
  const kapi = 'test/kapi.test.mjs';
  const icerik = `import assert from 'node:assert/strict';\n${etiket(1)}\nassert.ok(false, 'Senaryo 1: kırmızı');\n${etiket(2)}\nassert.ok(false, 'Senaryo 2: kırmızı');\n`;
  const r = kos(hazirla(ikiSenaryo, { [kapi]: icerik }));
  assert.equal(r.status, 0, 'Senaryo 3: kapsayan kırmızı kapı çıkış 0 olmalı');
  assert.match(birlesik(r), /temiz/, 'Senaryo 3: temiz iletisi yazılmalı');
}

// Senaryo 4: kapı üretim isteminde adım numaralı öz-denetim komutu ve bitirmeden düzeltme talimatı geçer
{
  const kapi = 'test/eksik.test.mjs';
  const blok = `- [ ] 1. İş\n  - Kapı: node ${kapi}`;
  const R = depo({ 'PLAN.md': `Kurallar (tüm adımlar için):\n\n## Epic 1 — K\n${blok}\n` });
  mkdirSync(join(R, '.mdk-log'), { recursive: true });
  const cp = commit(R, 'ilk');
  const istemler = [];
  const once = process.cwd();
  process.chdir(R);
  try {
    await kapiUret({
      n: 1, blok, kapilar: [`node ${kapi}`], planMetni: 'Görev kapi: m/a\n', kurallar: 'KURALLAR', projeKural: '', cp,
      logd: join(R, '.mdk-log'), selfDir: KOK, modeller: ['m/a'], deneme: 1,
      yazDurum: () => {}, yazMetrik: () => {},
      calistir: async (km, bas, istem, klog) => {
        istemler.push(istem);
        writeFileSync(klog, '');
        return { neden: 'sure', yurm: 'opencode', t0: Math.floor(Date.now() / 1000) };
      },
    });
  } finally {
    process.chdir(once);
  }
  const istem = istemler[0] || '';
  assert.match(istem, /kapi-denetle\.mjs --adim 1/, 'Senaryo 4: istemde adım numaralı öz-denetim komutu geçmeli');
  assert.match(istem, /Bitirmeden/, 'Senaryo 4: istemde bitirmeden çalıştırma talimatı geçmeli');
  assert.match(istem, /temiz (demiyorsa|değilse)[^\n]*düzelt/, 'Senaryo 4: istemde temiz değilse düzelt talimatı geçmeli');
}

console.log('kapi-oz-denetim: tamam');
