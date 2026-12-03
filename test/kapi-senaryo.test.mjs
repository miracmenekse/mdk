// Kapı: story 233 — model kapı üretirken senaryoları istemde görür; senaryoyu kapsamayan kapı reddedilir (kapi_senaryo)
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, commit, depo, git } from './yardim.mjs';
import { kapiUret } from '../mdk-adim-kapi.mjs';

const BLOK = `- [ ] 1. İş
  - Kabul: Verilen boş, olunca yaz, beklenen cikti; Verilen dolu, olunca sil, beklenen boş
  - Kapı: \`node test/k.test.mjs\``;
const kirmiziKapi = (etiketler) => `${etiketler.map((n) => `// Senaryo ${n}`).join('\n')}\nprocess.exit(require('node:fs').existsSync('cikti.txt') ? 0 : 1);\n`;

async function uret(etiketler, senaryoZorunlu) {
  const R = depo({ 'PLAN.md': 'Kurallar (tüm adımlar için):\n\n## Epic 1 — A\n' + BLOK + '\n' });
  const cp = commit(R, 'ilk');
  const once = process.cwd();
  process.chdir(R);
  const istemler = [], metrikler = [];
  try {
    const sonuc = await kapiUret({
      n: 1, blok: BLOK, kapilar: ['node test/k.test.mjs'], planMetni: 'Görev kapi: m/a\n', kurallar: 'KURALLAR', projeKural: '', cp,
      logd: join(R, '.mdk-log'), selfDir: KOK, modeller: ['m/a'], senaryoZorunlu,
      yazDurum: () => {}, yazMetrik: (m) => metrikler.push(m),
      calistir: async (model, ad, istem) => {
        istemler.push(istem);
        mkdirSync('test', { recursive: true });
        writeFileSync('test/k.test.mjs', kirmiziKapi(etiketler).replace("require('node:fs')", "(await import('node:fs'))"));
        return { neden: '', yurm: 'opencode', t0: Math.floor(Date.now() / 1000) };
      },
    });
    return { sonuc, istemler, metrikler, R, dosyaVar: existsSync(join(R, 'test/k.test.mjs')), temiz: git(R, 'status', '--porcelain').stdout.trim() === '' };
  } finally { process.chdir(once); }
}

// Senaryo 1: zorunlu iken istem numaralı senaryoları taşır; tam kapsayan kırmızı kapı kabul edilir ve commit edilir
{
  const r = await uret([1, 2], true);
  assert.ok(r.istemler[0].includes('Senaryo 1: Verilen boş, olunca yaz, beklenen cikti'), r.istemler[0]);
  assert.ok(r.istemler[0].includes('Senaryo 2: Verilen dolu, olunca sil, beklenen boş'));
  assert.ok(r.sonuc, 'kapı kabul edilmeliydi');
  assert.equal(r.metrikler.at(-1).neden, null);
}
// Senaryo 2: zorunlu iken Senaryo 2'yi kapsamayan kapı reddedilir: neden kapi_senaryo, dosya silinir, sonuç yok
{
  const r = await uret([1], true);
  assert.equal(r.sonuc, null);
  assert.equal(r.metrikler.at(-1).neden, 'kapi_senaryo');
  assert.ok(!r.dosyaVar);
}
// Senaryo 3: zorunlu değilse eski davranış: istemde senaryo listesi yok, etiketsiz kapı kabul edilir
{
  const r = await uret([], false);
  assert.ok(!r.istemler[0].includes('Senaryo 1:'));
  assert.ok(r.sonuc);
}
console.log('kapi-senaryo: tamam');
