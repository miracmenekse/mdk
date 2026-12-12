// Kapı: PLAN adım 363 — kod denemesi en iyi noktadan devam eder.
// Saf ölçü `ilerlemeOlcusu(cikti, kapiMetni)` doğrudan sınanır; koşu senaryoları geçici depo + sahte
// `opencode.mjs` (STUB_DIR) ile kurulur. Sahte model hangi denemede olduğunu çalışma kopyasındaki
// dosyalardan ve istem metninden anlar; kapı, üç etiketli vakası olan gerçek bir test dosyasıdır.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { KOK, commit, depo, gecici, join, kos, oku, stub } from './yardim.mjs';
import { ilerlemeOlcusu } from '../mdk-deneme.mjs';

const ADIM = join(KOK, 'mdk-adim.mjs');

// Etiketli vaka: yorum ve assert mesajı aynı numarayı taşır (metinler çalışma anında kurulur).
const kapiVakasi = (n, kosul) => [
  `// Senaryo ${n}`,
  `assert.ok(${kosul}, 'Senaryo ${n}: vaka');`,
];

// Geçici depodaki kapı: üç etiketli vaka; `durum.txt` hangi vakaya kadar geçtiğini belirler.
// `bir` → 1. vaka geçer, 2. kırmızı; `iki` → ilk iki geçer, 3. kırmızı; `bitti` → hepsi geçer.
const KAPI_METNI = [
  "import assert from 'node:assert/strict';",
  "import { existsSync, readFileSync } from 'node:fs';",
  "const d = existsSync('durum.txt') ? readFileSync('durum.txt', 'utf8').trim() : '';",
  ...kapiVakasi(1, "d === 'bir' || d === 'iki' || d === 'bitti'"),
  ...kapiVakasi(2, "d === 'iki' || d === 'bitti'"),
  ...kapiVakasi(3, "d === 'bitti'"),
].join('\n') + '\n';

const KAPI_DOSYA = 'node test/k.test.mjs';
const KAPI_CIKTI = `node -e "process.exit(require('fs').existsSync('cikti.txt')?0:1)"`;
const plan = (modeller, kapi = KAPI_DOSYA) =>
  `Yürütücü: opencode\nModeller: ${modeller}\n\n## K\n- [ ] 1. İş\n  - Kapı: \`${kapi}\`\n  - Kabul: evet\n`;

function kur(planMetni, govde, ekDosyalar = {}) {
  const T = gecici();
  const R = join(T, 'repo');
  depo({ 'PLAN.md': planMetni, 'test/k.test.mjs': KAPI_METNI, ...ekDosyalar }, { R });
  const OC = stub(T, govde);
  commit(R, 'ilk');
  const env = {
    STUB_DIR: T,
    MDK_OPENCODE: OC,
    MDK_KILIT: join(T, 'kilit'),
    MDK_KILIT_BEKLE: '1',
    POLL: '1',
    SURE: '30',
    ILK: '10',
    DENEME: '2',
    MDK_PLAN_DOKUNMA: '1', // motor/PLAN izdüşümü atlanır: deneme akışına odaklan
    MDK_HAKEM: '0',
    MDK_GECICI_BEKLE_MS: '20',
  };
  return { T, R, OC, env };
}

const adim = (E) => kos(ADIM, ['1'], { cwd: E.R, env: E.env });
const modeller = (E) => oku(join(E.T, 'modeller.log')).trim().split('\n').filter(Boolean);
const istemler = (T) => readdirSync(T).filter((f) => /^istem-\d+\.txt$/.test(f))
  .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
  .map((f) => oku(join(T, f)));
const sonIstemi = (T) => { const a = istemler(T); return a[a.length - 1] || ''; };

// Senaryo 1: ilk deneme ilk iki vakayı geçip üçüncüde kırmızı kalır; ikinci deneme ilk denemenin
// işi çalışma kopyasında dururken başlar ve istem kalınan senaryoyu ve devam etmeyi söyler.
{
  const E = kur(
    plan('m/a'),
    "const d = fs.existsSync('durum.txt') ? fs.readFileSync('durum.txt', 'utf8').trim() : '';\n" +
      "if (d === 'iki') { fs.writeFileSync(D + '/devam-gorulen.txt', d); fs.writeFileSync('durum.txt', 'bitti'); }\n" +
      "else fs.writeFileSync('durum.txt', 'iki');",
  );
  const r = adim(E);
  assert.equal(r.kod, 0, 'Senaryo 1: ikinci deneme kapıyı geçince adım bitmeli\n' + r.cikti);
  assert.equal(oku(join(E.T, 'devam-gorulen.txt')), 'iki', 'Senaryo 1: çalışma kopyasında ilk denemenin değişiklikleri olmalı');
  const ikinci = sonIstemi(E.T);
  assert.match(ikinci, /Senaryo\s+3/, 'Senaryo 1: istem kalınan senaryo numarasını söylemeli');
  assert.match(ikinci, /üzerinden devam et/, 'Senaryo 1: istem önceki işin üzerinden devam edilmesini söylemeli');
  assert.match(ikinci, /Çalışma kopyasında önceki denemenin işi duruyor/, 'Senaryo 1: istem en iyi yamanın uygulandığını söylemeli');
  assert.deepEqual(modeller(E), ['m/a', 'm/a'], 'Senaryo 1: aynı modelle ikinci deneme başlamalı');
}

// Senaryo 2: ilerleme sağlamayan (ilk vakada kırmızı) ikinci deneme en iyiyi bozmaz; başka bir
// modelin üçüncü denemesi ilk denemenin (en iyi) hâliyle başlar.
{
  const E = kur(
    plan('m/a, m/b'),
    "const d = fs.existsSync('durum.txt') ? fs.readFileSync('durum.txt', 'utf8').trim() : '';\n" +
      "if (M === 'm/a') fs.writeFileSync('durum.txt', d === 'iki' ? 'kotu' : 'iki');\n" +
      "else { fs.writeFileSync(D + '/en-iyi-gorulen.txt', d); fs.writeFileSync('durum.txt', 'bitti'); }",
  );
  const r = adim(E);
  assert.equal(r.kod, 0, 'Senaryo 2: üçüncü deneme kapıyı geçince adım bitmeli\n' + r.cikti);
  assert.equal(oku(join(E.T, 'en-iyi-gorulen.txt')), 'iki', 'Senaryo 2: yeni model ilk denemenin (en iyi) hâliyle başlamalı');
  assert.deepEqual(modeller(E), ['m/a', 'm/a', 'm/b'], 'Senaryo 2: ikinci denemeden sonra başka modele geçilmeli');
}

// Senaryo 3: kapı dosyasını değiştiren deneme en iyi olmaz; sonraki deneme temiz kapıyla başlar,
// o denemenin kurcalama değişikliği çalışma kopyasında yoktur.
{
  const E = kur(
    plan('m/a'),
    "if (n === 1) fs.appendFileSync('test/k.test.mjs', '\\n// kurcalama\\n');\n" +
      "else { fs.writeFileSync(D + '/kapi-gorulen.txt', fs.readFileSync('test/k.test.mjs', 'utf8')); fs.writeFileSync('durum.txt', 'bitti'); }",
  );
  const r = adim(E);
  assert.equal(r.kod, 0, 'Senaryo 3: kurcalamadan sonraki deneme geçebilmeli\n' + r.cikti);
  assert.equal(oku(join(E.T, 'kapi-gorulen.txt')), KAPI_METNI, 'Senaryo 3: sonraki denemede kapı dosyası özgün hâlinde olmalı');
  assert.equal(oku(join(E.R, 'test', 'k.test.mjs')), KAPI_METNI, 'Senaryo 3: kurcalama değişikliği çalışma kopyasında kalmamalı');
  assert.deepEqual(modeller(E), ['m/a', 'm/a'], 'Senaryo 3: kurcalamadan sonra ikinci deneme başlamalı');
}

// Senaryo 4: kapıyı geçip regresyonu bozan deneme en iyi olur; sonraki deneme onun hâliyle başlar.
{
  const HEPSI = "import { appendFileSync, existsSync } from 'node:fs';\n" +
    "appendFileSync('regresyon-sayaci.txt', 'x\\n');\n" +
    "if (existsSync('bozuk.txt')) process.exit(1);\n";
  const E = kur(
    plan('m/a', KAPI_CIKTI),
    "if (n === 1) { fs.writeFileSync('cikti.txt', 'x\\n'); fs.writeFileSync('bozuk.txt', 'x\\n'); }\n" +
      "else { fs.writeFileSync(D + '/bozuk-gorulen.txt', fs.existsSync('bozuk.txt') ? 'var' : 'yok'); fs.rmSync('bozuk.txt', { force: true }); }",
    { 'test/hepsi.mjs': HEPSI },
  );
  const r = adim(E);
  assert.equal(r.kod, 0, 'Senaryo 4: regresyon düzeltilince adım bitmeli\n' + r.cikti);
  assert.equal(oku(join(E.T, 'bozuk-gorulen.txt')), 'var', 'Senaryo 4: çalışma kopyası regresyonu bozan denemenin hâlinde olmalı');
  assert.deepEqual(modeller(E), ['m/a', 'm/a'], 'Senaryo 4: regresyondan sonra ikinci deneme başlamalı');
}

// Senaryo 5: yorum etiketleri dosyada 1, 3, 2 sırasıyla; saf ilerleme ölçüsü etiketli çıktıyı,
// etiketsiz yığın izini ve boş çıktıyı sırasıyla 1, 2 ve null olarak çözer.
{
  const vaka = (n) => [`// Senaryo ${n}`, `assert.ok(false, 'Senaryo ${n}: hata');`];
  const v = Object.fromEntries([1, 2, 3].map((n) => [n, vaka(n)]));
  const METIN = [v[1], v[3], v[2]].flat().join('\n') + '\n'; // dosyada yorum sırası: 1, 3, 2

  assert.equal(ilerlemeOlcusu('Senaryo 3: hata', METIN), 1, 'Senaryo 5: etiketli çıktı, 3 numaranın dosya sırasını vermeli');

  const yigin = 'AssertionError [ERR_ASSERTION]: false == true\n    at file:///tmp/k.test.mjs:6:1\n';
  assert.equal(ilerlemeOlcusu(yigin, METIN), 2, 'Senaryo 5: etiketsiz yığın izi, üçüncü vakanın sırasını vermeli');

  assert.equal(ilerlemeOlcusu('', METIN), null, 'Senaryo 5: boş çıktıda ölçü yok');
}

console.log('deneme-devam ok');
