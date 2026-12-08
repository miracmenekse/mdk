// Kapı: PLAN adım 330 — gölgeden çıkış: eski doğrudan yazmalar kalkar, bekçi ön kontrole girer.
// Koşturucular PLAN.md'ye `[x]`, mdk-epic `- Durum:` yazmaz; bunları yalnız motorun izdüşümü yazar
// (numaralı Epic dışındaki story'ler de göçle motora girer). mdk-adim, olay günlüğü ve mdk-bekci.mjs varsa
// regresyondan önce bekçiyi koşar: fark varsa çıkış 4 ve farkı söyler; günlük yoksa bekçi atlanır.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, join, kos, oku, readFileSync, stub, writeFileSync } from './yardim.mjs';
import { ilklendir } from '../mdk-motor.mjs';

// Senaryo 1: koşturucu kaynaklarında PLAN.md'ye doğrudan [x] / Durum yazımı kalmaz.
{
  const xYazimi = /`- \[x\] \$\{/; // replace(…, `- [x] ${N}.`) kalıbı
  for (const f of ['mdk-adim.mjs', 'mdk-rol.mjs', 'mdk-isci.mjs', 'mdk-paralel.mjs']) {
    assert.doesNotMatch(readFileSync(join(KOK, f), 'utf8'), xYazimi, `Senaryo 1: ${f} PLAN.md'ye doğrudan [x] yazmamalı`);
  }
  assert.doesNotMatch(readFileSync(join(KOK, 'mdk-epic.mjs'), 'utf8'), /setField\([^)]*'Durum'/, 'Senaryo 1: mdk-epic `- Durum:` satırını doğrudan yazmamalı');
}

const ADIM = join(KOK, 'mdk-adim.mjs');
const KAPI = `node -e "process.exit(require('fs').existsSync('cikti.txt')?0:1)"`;
const PLAN = `Yürütücü: opencode
Modeller: m/a

## Epic 8 — Bitmiş
- Durum: gelistirme

- [x] 1. Eski
  - Kapı: \`node -e "0"\`

## Epic 9 — Şimdiki
- Durum: gelistirme

- [ ] 2. İş
  - Kapı: \`${KAPI}\`
`;
const pano = (durum) => JSON.stringify([{ id: 5, baslik: 'Madde', not: '', durum, epic: 8, ts: '2026-01-01T00:00:00.000Z' }], null, 2);

async function kur(panoDurum, { gunluk = true } = {}) {
  const T = gecici(), R = join(T, 'repo');
  depo({ 'PLAN.md': PLAN, 'yapilacaklar.json': pano(panoDurum) }, { R });
  if (gunluk) await ilklendir(R); // Epic 8 tamamlandi → pano 5 "bitti" beklenir
  commit(R, 'ilk');
  const OC = stub(T, "yaz('cikti.txt', 'x\\n');");
  const env = { STUB_DIR: T, MDK_OPENCODE: OC, POLL: '1', DENEME: '1', SURE: '30', MDK_KILIT: join(T, 'kilit'), MDK_HAKEM: '0' };
  return { T, R, kos: () => kos(ADIM, ['2'], { cwd: R, env }) };
}

// Senaryo 2: olaylarla dosyalar arasında fark (pano "bekliyor" ama Epic 8 bitmiş) → çıkış 4, fark söylenir, model çağrılmaz.
{
  const P = await kur('bekliyor');
  const r = P.kos();
  assert.equal(r.kod, 4, 'Senaryo 2: bekçi farkında çıkış 4\n' + r.cikti);
  assert.match(r.cikti, /bekçi/i, 'Senaryo 2: çıktı bekçiyi anmalı');
  assert.match(r.cikti, /fark/i, 'Senaryo 2: çıktı farkı söylemeli');
  assert.ok(!existsSync(join(P.T, 'sayac')), 'Senaryo 2: model çağrılmamalı');
}

// Senaryo 3: temiz proje (pano olaylarla uyumlu) → bekçi geçer, koşu sürer ve story geçer; [x] izdüşümle yazılır.
{
  const P = await kur('bitti');
  const r = P.kos();
  assert.equal(r.kod, 0, 'Senaryo 3: temiz projede koşu geçmeli\n' + r.cikti);
  assert.match(oku(join(P.R, 'PLAN.md')), /^- \[x\] 2\. İş$/m, 'Senaryo 3: story [x] (izdüşüm) yazılmalı');
}

// Senaryo 4: olay günlüğü olmayan proje → bekçi atlanır (pano farkı olsa da), koşu sürer.
{
  const P = await kur('bekliyor', { gunluk: false });
  assert.ok(!existsSync(join(P.R, '.mdk', 'olaylar.jsonl')), 'Senaryo 4: başlangıçta günlük yok');
  const r = P.kos();
  assert.equal(r.kod, 0, 'Senaryo 4: günlüksüz projede bekçi atlanmalı, koşu geçmeli\n' + r.cikti);
  assert.match(oku(join(P.R, 'PLAN.md')), /^- \[x\] 2\. İş$/m, 'Senaryo 4: story [x] yazılmalı');
}

console.log('golge-cikis ok');
