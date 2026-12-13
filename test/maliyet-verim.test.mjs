// Kapı: story 387 — metrik satırları açık iyileştirmeleri (denetim/ozdenetim/rehber) taşır ve
// `mdk-maliyet.mjs --verim` bu grupları karşılaştırır.
//
// `--verim --json` sözleşmesi: { verim: { gruplar: [{ grup, deneme, kabulOrani, ilkKabulOrani,
//   ortalamaToken, maliyet, sure, kapiBasiMaliyet, storyBasiMaliyet }] } }
// - grup anahtarı `denetim|ozdenetim|rehber`; bu alanları olmayan eski satırlar `önce` grubunda.
// - kabulOrani = gecti olan satır / bütün satırlar.
// - ilkKabulOrani = deneme=1 ve gecti olan satır / deneme=1 satırlar.
// - ortalamaToken = token alanı olan satırların ortalaması; maliyet ve sure grup toplamıdır.
// - kapiBasiMaliyet = okunan_dosya > 0 olan geçmiş kapıların bütün denemelerinin maliyeti /
//   o kapıların sayısı (başarısız denemeler paya dahil).
// - storyBasiMaliyet = geçen kodu (tur≠kapi, gecti=true) olan story'lerin bütün satır maliyeti /
//   o story sayısı (kapı + kod + eskale).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, commit, depo, gecici, kos, metrikler, oku, stub, writeFileSync } from './yardim.mjs';

const RUNNER = join(KOK, 'mdk-adim.mjs');
const MALIYET = join(KOK, 'mdk-maliyet.mjs');

// Rehber gövdesi (YAML başlığı atılmış) istemde aynen geçmeli.
function govde(ad) {
  const s = readFileSync(join(KOK, 'esit', `${ad}.SKILL.md`), 'utf8');
  const m = s.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  return (m ? s.slice(m[0].length) : s).trim();
}
const KOD_GOVDE = govde('mdk-kod');

function hazirla(plan, dosyalar = {}) {
  const T = gecici('maliyet-verim-');
  const R = join(T, 'repo');
  depo({ 'PLAN.md': plan, ...dosyalar }, { R });
  commit(R, 'ilk');
  return { T, R };
}

function kosu(T, R, OC, ek = {}, n = 1) {
  return kos(RUNNER, [String(n)], {
    cwd: R,
    env: {
      STUB_DIR: T,
      MDK_OPENCODE: OC,
      MDK_YURUTUCULER: join(T, 'yurutuculer.json'),
      MDK_ANA: '',
      POLL: '1',
      DENEME: '1',
      SURE: '30',
      ILK: '20',
      MDK_KILIT: join(T, 'kilit'),
      MDK_ONKONTROL_YOK: '1',
      ...ek,
    },
  });
}

const kapiPlan = `Yürütücü: opencode
Modeller: m/kod
Görev kod: m/kod
Görev kapi: m/kapi

## K
- [ ] 1. İş
  - Ne: yeni.test.mjs yaz
  - Kapı: \`node yeni.test.mjs\`
`;

const kodPlan = `Yürütücü: opencode
Modeller: m/kod
Görev kod: m/kod

## K
- [ ] 1. İş
  - Ne: cikti.txt yaz
  - Kapı: \`node yeni.test.mjs\`
`;
const GECEN_KAPI = `import { existsSync } from 'node:fs';\nprocess.exit(existsSync('cikti.txt') ? 0 : 1);\n`;
// Sahte opencode okuma aracı: olaylariTopla üç satır okunduğunu görsün.
const OKUMA = `olay({ type: 'tool_use', part: { tool: 'read', state: { status: 'completed', input: { filePath: 'a.txt' }, output: '<content>a\\nb\\nc</content>' } } });`;

const ikiStory = `Yürütücü: opencode
Modeller: m/kod
Görev kod: m/kod

## K
- [ ] 1. Tek
  - Ne: cikti.txt yaz
  - Kapı: \`node yeni.test.mjs\`
- [ ] 2. Çift
  - Ne: cikti.txt yaz
  - Kapı: \`node yeni.test.mjs\`
`;

const yakin = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-9;

// Senaryo 1: kapı ve kod denemesi metrik satırı yazar; satır denetim: 2, ozdenetim ve rehber taşır;
// kapı satırında okunan_dosya/okunan_satir bulunur.
{
  const kap = hazirla(kapiPlan);
  kosu(kap.T, kap.R, stub(kap.T, OKUMA), { MDK_AB: '', MDK_REHBER: '' });
  const kapSatirlari = metrikler(join(kap.R, 'metrikler.jsonl'));
  const kapi = kapSatirlari.find((m) => m.tur === 'kapi');
  assert.ok(kapi, 'Senaryo 1: kapı denemesi metrik satırı yazmalı');
  assert.equal(kapi.denetim, 2, 'Senaryo 1: kapı satırında denetim 2');
  assert.equal(kapi.ozdenetim, 1, 'Senaryo 1: varsayılan ozdenetim 1');
  assert.equal(kapi.rehber, 1, 'Senaryo 1: varsayılan rehber 1');
  assert.equal(kapi.okunan_dosya, 1, 'Senaryo 1: kapı satırında okunan_dosya alanı');
  assert.equal(kapi.okunan_satir, 3, 'Senaryo 1: kapı satırında okunan_satir alanı');

  const kod = hazirla(kodPlan, { 'yeni.test.mjs': GECEN_KAPI });
  const r = kosu(kod.T, kod.R, stub(kod.T, "yaz('cikti.txt', 'x\\n');"), { MDK_OZDENETIM: '0', MDK_AB: '', MDK_REHBER: '' });
  assert.equal(r.kod, 0, `Senaryo 1: kod koşusu geçmeli: ${r.cikti}`);
  const kodSatirlari = metrikler(join(kod.R, 'metrikler.jsonl'));
  const k = kodSatirlari.find((m) => m.adim === 1 && m.tur == null);
  assert.ok(k, 'Senaryo 1: kod denemesi metrik satırı yazmalı');
  assert.equal(k.denetim, 2, 'Senaryo 1: kod satırında denetim 2');
  assert.equal(k.ozdenetim, 0, 'Senaryo 1: MDK_OZDENETIM=0 satırda ozdenetim 0');
  assert.equal(k.rehber, 1, 'Senaryo 1: kod satırında rehber 0/1');
}

// Senaryo 2: MDK_AB=rehber iken tek numaralı story rehbersiz, çift numaralı story rehberli koşar.
{
  const { R } = hazirla(ikiStory, { 'yeni.test.mjs': GECEN_KAPI });
  const tekT = gecici('maliyet-verim-tek-');
  const ciftT = gecici('maliyet-verim-cift-');
  const tek = kosu(tekT, R, stub(tekT, "yaz('cikti.txt', '1\\n');"), { MDK_AB: 'rehber', MDK_REHBER: '' }, 1);
  const cift = kosu(ciftT, R, stub(ciftT, "yaz('cikti.txt', '2\\n');"), { MDK_AB: 'rehber', MDK_REHBER: '' }, 2);
  assert.equal(tek.kod, 0, `Senaryo 2: tek story geçmeli: ${tek.cikti}`);
  assert.equal(cift.kod, 0, `Senaryo 2: çift story geçmeli: ${cift.cikti}`);

  const satirlar = metrikler(join(R, 'metrikler.jsonl'));
  const k1 = satirlar.find((m) => m.adim === 1);
  const k2 = satirlar.find((m) => m.adim === 2);
  assert.ok(k1 && k2, 'Senaryo 2: iki story için metrik satırı yazılmalı');
  assert.equal(k1.rehber, 0, 'Senaryo 2: tek numaralıda rehber 0');
  assert.equal(k2.rehber, 1, 'Senaryo 2: çift numaralıda rehber 1');

  const i1 = oku(join(tekT, 'istem-1.txt'));
  const i2 = oku(join(ciftT, 'istem-1.txt'));
  assert.ok(i1.length > 0 && i2.length > 0, 'Senaryo 2: iki istem de kurulmalı');
  assert.ok(!i1.includes(KOD_GOVDE), 'Senaryo 2: tek numaralı istemde kod rehberi olmamalı');
  assert.ok(!i1.includes('## Rehber'), 'Senaryo 2: tek numaralı istemde Rehber başlığı olmamalı');
  assert.ok(i2.includes(KOD_GOVDE), 'Senaryo 2: çift numaralı istemde kod rehberi geçmeli');
  assert.ok(i2.includes('## Rehber'), 'Senaryo 2: çift numaralı istemde Rehber başlığı olmalı');
}

// Senaryo 3: iki gruba ait kapı ve kod satırlarından --verim --json her grup için sayıları üretir.
{
  const ts = Date.now();
  const A = { denetim: 2, ozdenetim: 1, rehber: 1 };
  const B = { denetim: 2, ozdenetim: 0, rehber: 0 };
  const satir = (g, o) => JSON.stringify({ ts, ...g, ...o });
  const rows = [
    satir(A, { adim: 10, deneme: 1, gecti: false, tur: 'kapi', gorev: 'kapi', token: 100, maliyet: 0.01, sure_sn: 10, okunan_dosya: 1, okunan_satir: 100 }),
    satir(A, { adim: 10, deneme: 2, gecti: true, tur: 'kapi', gorev: 'kapi', token: 50, maliyet: 0.005, sure_sn: 5, okunan_dosya: 1, okunan_satir: 50 }),
    satir(A, { adim: 10, deneme: 1, gecti: false, gorev: 'kod', token: 200, maliyet: 0.02, sure_sn: 20, okunan_dosya: 2, okunan_satir: 200 }),
    satir(A, { adim: 10, deneme: 2, gecti: true, gorev: 'kod', token: 300, maliyet: 0.03, sure_sn: 30, okunan_dosya: 1, okunan_satir: 10 }),
    satir(A, { adim: 11, deneme: 1, gecti: true, tur: 'kapi', gorev: 'kapi', token: 60, maliyet: 0.006, sure_sn: 6, okunan_dosya: 1, okunan_satir: 6 }),
    satir(A, { adim: 11, deneme: 1, gecti: true, gorev: 'kod', token: 70, maliyet: 0.007, sure_sn: 7, okunan_dosya: 1, okunan_satir: 7 }),
    satir(B, { adim: 12, deneme: 1, gecti: false, tur: 'kapi', gorev: 'kapi', token: 40, maliyet: 0.004, sure_sn: 4, okunan_dosya: 1, okunan_satir: 40 }),
    satir(B, { adim: 12, deneme: 2, gecti: true, tur: 'kapi', gorev: 'kapi', token: 70, maliyet: 0.007, sure_sn: 7, okunan_dosya: 1, okunan_satir: 70 }),
    satir(B, { adim: 12, deneme: 1, gecti: false, gorev: 'kod', token: 80, maliyet: 0.008, sure_sn: 8 }),
    satir(B, { adim: 12, deneme: 2, gecti: true, gorev: 'kod', token: 90, maliyet: 0.009, sure_sn: 9 }),
    satir(B, { adim: 13, deneme: 1, gecti: true, tur: 'kapi', gorev: 'kapi', token: 30, maliyet: 0.003, sure_sn: 3, okunan_dosya: 1, okunan_satir: 30 }),
    satir(B, { adim: 13, deneme: 1, gecti: true, gorev: 'kod', token: 20, maliyet: 0.002, sure_sn: 2 }),
    satir(B, { adim: 14, deneme: 1, gecti: false, tur: 'kapi', gorev: 'kapi', token: 10, maliyet: 0.001, sure_sn: 1, okunan_dosya: 1, okunan_satir: 10 }),
    satir(B, { adim: 14, deneme: 2, gecti: true, tur: 'kapi', gorev: 'kapi', token: 15, maliyet: 0.002, sure_sn: 2, okunan_dosya: 1, okunan_satir: 15 }),
    satir(B, { adim: 14, deneme: 1, gecti: false, gorev: 'kod', token: 25, maliyet: 0.003, sure_sn: 3 }),
    satir(B, { adim: 14, deneme: 2, gecti: true, gorev: 'kod', token: 35, maliyet: 0.004, sure_sn: 4 }),
  ];
  const T = gecici('maliyet-verim-rapor-');
  const R = join(T, 'repo');
  depo({ 'PLAN.md': '## Epic 1 — A\n- [ ] 10. On\n- [ ] 11. On bir\n- [ ] 12. On iki\n- [ ] 13. On üç\n- [ ] 14. On dört\n' }, { R });
  writeFileSync(join(R, 'metrikler.jsonl'), rows.join('\n') + '\n');

  const r = kos(MALIYET, ['--verim', '--json'], { cwd: R });
  assert.equal(r.kod, 0, `Senaryo 3: --verim --json çıkış 0: ${r.cikti}`);
  const j = JSON.parse(r.cikti);
  assert.ok(j.verim && Array.isArray(j.verim.gruplar), 'Senaryo 3: verim.gruplar dizisi');
  const grup = (ad) => j.verim.gruplar.find((g) => g.grup === ad);
  const a = grup('2|1|1');
  const b = grup('2|0|0');
  assert.ok(a, 'Senaryo 3: denetim|ozdenetim|rehber grubu A bulunmalı');
  assert.ok(b, 'Senaryo 3: denetim|ozdenetim|rehber grubu B bulunmalı');

  assert.equal(a.deneme, 6, 'Senaryo 3: A grubunda deneme sayısı');
  assert.ok(yakin(a.kabulOrani, 2 / 3), 'Senaryo 3: A grubunda kabul oranı');
  assert.ok(yakin(a.ilkKabulOrani, 0.5), 'Senaryo 3: A grubunda ilk denemede kabul oranı');
  assert.ok(yakin(a.ortalamaToken, 130), 'Senaryo 3: A grubunda ortalama token');
  assert.ok(yakin(a.maliyet, 0.078), 'Senaryo 3: A grubunda maliyet');
  assert.ok(yakin(a.sure, 78), 'Senaryo 3: A grubunda süre');
  assert.ok(yakin(a.kapiBasiMaliyet, 0.0105), 'Senaryo 3: A grubunda okunan dosyalı geçen kapı başına maliyet');
  assert.ok(yakin(a.storyBasiMaliyet, 0.039), 'Senaryo 3: A grubunda biten story başına maliyet');

  assert.equal(b.deneme, 10, 'Senaryo 3: B grubunda deneme sayısı');
  assert.ok(yakin(b.kabulOrani, 0.6), 'Senaryo 3: B grubunda kabul oranı');
  assert.ok(yakin(b.ilkKabulOrani, 1 / 3), 'Senaryo 3: B grubunda ilk denemede kabul oranı');
  assert.ok(yakin(b.ortalamaToken, 41.5), 'Senaryo 3: B grubunda ortalama token');
  assert.ok(yakin(b.maliyet, 0.043), 'Senaryo 3: B grubunda maliyet');
  assert.ok(yakin(b.sure, 43), 'Senaryo 3: B grubunda süre');
  assert.ok(yakin(b.kapiBasiMaliyet, 0.017 / 3), 'Senaryo 3: B grubunda okunan dosyalı geçen kapı başına maliyet');
  assert.ok(yakin(b.storyBasiMaliyet, 0.043 / 3), 'Senaryo 3: B grubunda biten story başına maliyet');
}

// Senaryo 4: yeni alanları olmayan eski satırlar raporu çökertmez ve "önce" grubunda sayılır.
{
  const ts = Date.now();
  const eski = [
    { ts, adim: 1, deneme: 1, gecti: true, tur: 'kapi', gorev: 'kapi', token: 10, maliyet: 0.001, sure_sn: 1, okunan_dosya: 1, okunan_satir: 10 },
    { ts, adim: 1, deneme: 1, gecti: true, gorev: 'kod', token: 20, maliyet: 0.002, sure_sn: 2 },
    { ts, adim: 2, deneme: 1, gecti: false, gorev: 'kod', token: 30, maliyet: 0.003, sure_sn: 3 },
  ];
  const T = gecici('maliyet-verim-eski-');
  const R = join(T, 'repo');
  depo({ 'PLAN.md': '## Epic 1 — A\n- [ ] 1. Bir\n- [ ] 2. İki\n' }, { R });
  writeFileSync(join(R, 'metrikler.jsonl'), eski.map((o) => JSON.stringify(o)).join('\n') + '\n');

  const r = kos(MALIYET, ['--verim', '--json'], { cwd: R });
  assert.equal(r.kod, 0, `Senaryo 4: eski satırlarla rapor çökmez: ${r.cikti}`);
  const j = JSON.parse(r.cikti);
  assert.ok(j.verim && Array.isArray(j.verim.gruplar), 'Senaryo 4: verim.gruplar dizisi');
  assert.equal(j.verim.gruplar.length, 1, 'Senaryo 4: yalnız önce grubu olmalı');
  const once = j.verim.gruplar[0];
  assert.equal(once.grup, 'önce', 'Senaryo 4: alanları olmayan satırlar önce grubunda');
  assert.equal(once.deneme, 3, 'Senaryo 4: önce grubunda bütün eski satırlar sayılır');
}

console.log('maliyet-verim.test ok');
