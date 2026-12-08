// Kapı: PLAN adım 338 — hakem yerine senaryo eşleme: kapı her senaryoyu kapsıyorsa model çağrılmaz.
// mdk-adim: story geçince önce kapsamDenetle; tüm "Senaryo N" etiketleri kapıda → hakem.jsonl'a kaynak: senaryo,
// hukum: gecti (model yok). Eksik etiketler → mdk-hakem yalnız onlar için (--olcutler 2,4). İncele: evet → tam hakem.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, join, kos, mkdirSync, oku, stub, writeFileSync } from './yardim.mjs';

const ADIM = join(KOK, 'mdk-adim.mjs');
const KABUL = '  - Kabul: Verilen a, olunca b, beklenen bir; Verilen c, olunca d, beklenen iki; Verilen e, olunca f, beklenen üç; Verilen g, olunca h, beklenen dört\n';
const GOVDE = `if (/hakem görevi/.test(ISTEM)) {
  const k = (ISTEM.match(/^\\d+\\. /gm) || []).length;
  metin(Array.from({ length: k }, (_, i) => 'ÖLÇÜT ' + (i + 1) + ': GEÇTİ - tamam').join('\\n') + '\\nHÜKÜM: GEÇTİ');
} else yaz('a.txt', 'A\\n');`;

function kur(etiketler, { incele = false } = {}) {
  const T = gecici('hakem-sen-'), R = join(T, 'proje'), D = join(T, 'stub');
  stub(D, GOVDE);
  const kapi = etiketler.map((n) => `// Senaryo ${n}: denetim\n`).join('') + "import { existsSync } from 'node:fs'; if (!existsSync('a.txt')) process.exit(1);\n";
  const plan = `Yürütücü: opencode\nModeller: m/a\nGörev hakem: m/h\n\n## Epic 9 — H\n- Durum: gelistirme\n\n- [ ] 1. Bir\n${KABUL}  - Ne: \`a.txt\`\n  - Kapı: \`node test/k.test.mjs\`\n${incele ? '  - İncele: evet\n' : ''}`;
  depo({ 'PLAN.md': plan, 'test/k.test.mjs': kapi }, { R });
  commit(R, 'c0');
  const r = kos(ADIM, ['1'], { cwd: R, env: { STUB_DIR: D, MDK_OPENCODE: join(D, 'opencode.mjs'), MDK_KILIT: join(T, 'kilit'), MDK_KILIT_BEKLE: '1', MDK_ONKONTROL_YOK: '1', POLL: '1', DENEME: '1', SURE: '30', MDK_YURUTUCULER: join(T, 'yok.json') } });
  const modeller = oku(join(D, 'modeller.log')).trim().split('\n').filter(Boolean);
  const hakemIstemi = () => {
    for (let n = 1; n < 10; n++) { const f = join(D, `istem-${n}.txt`); if (existsSync(f) && /hakem görevi/.test(oku(f))) return (oku(f).split('Kabul ölçütleri:')[1] || '').split('\n\nAdım')[0]; } // yalnız ölçüt listesi
    return '';
  };
  const kayit = existsSync(join(R, 'hakem.jsonl')) ? JSON.parse(oku(join(R, 'hakem.jsonl')).trim().split('\n').pop()) : null;
  return { r, modeller, hakemIstemi, kayit };
}

// Senaryo 1: kapı tüm "Senaryo N" etiketlerini içeriyor ve geçti → hakem modeli çağrılmaz, kaynak: senaryo.
{
  const { r, modeller, kayit } = kur([1, 2, 3, 4]);
  assert.equal(r.kod, 0, 'Senaryo 1: çıkış 0\n' + r.cikti);
  assert.ok(!modeller.includes('m/h'), 'Senaryo 1: hakem modeli çağrılmamalı: ' + modeller.join(','));
  assert.equal(kayit?.kaynak, 'senaryo', 'Senaryo 1: hakem.jsonl kaynak senaryo');
  assert.equal(kayit?.hukum, 'gecti', 'Senaryo 1: hüküm geçti');
  assert.equal(kayit?.adim, 1, 'Senaryo 1: adım no');
}

// Senaryo 2: iki senaryonun etiketi yok → hakem yalnız bu iki ölçüt için çağrılır.
{
  const { r, modeller, hakemIstemi, kayit } = kur([1, 3]);
  assert.equal(r.kod, 0, 'Senaryo 2: çıkış 0\n' + r.cikti);
  assert.ok(modeller.includes('m/h'), 'Senaryo 2: hakem çağrılmalı');
  const ist = hakemIstemi();
  assert.match(ist, /beklenen iki/, 'Senaryo 2: 2. ölçüt istemde');
  assert.match(ist, /beklenen dört/, 'Senaryo 2: 4. ölçüt istemde');
  assert.doesNotMatch(ist, /beklenen bir\b/, 'Senaryo 2: etiketli 1. ölçüt istemde olmamalı');
  assert.doesNotMatch(ist, /beklenen üç/, 'Senaryo 2: etiketli 3. ölçüt istemde olmamalı');
  assert.deepEqual((kayit?.olcutler || []).map((o) => o.no), [2, 4], 'Senaryo 2: kayıtta özgün ölçüt numaraları');
}

// Senaryo 3: İncele: evet → hakem eskisi gibi tüm ölçütlerle.
{
  const { r, modeller, hakemIstemi, kayit } = kur([1, 2, 3, 4], { incele: true });
  assert.equal(r.kod, 0, 'Senaryo 3: çıkış 0\n' + r.cikti);
  assert.ok(modeller.includes('m/h'), 'Senaryo 3: hakem çağrılmalı');
  const ist = hakemIstemi();
  for (const s of ['bir', 'iki', 'üç', 'dört']) assert.match(ist, new RegExp(`beklenen ${s}`), `Senaryo 3: ${s} istemde`);
  assert.equal((kayit?.olcutler || []).length, 4, 'Senaryo 3: dört ölçüt');
}

console.log('hakem-senaryo ok');
