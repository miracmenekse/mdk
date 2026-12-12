// Kapı: PLAN adım 362 — kod denemesi süresi dolunca adım kapısı yine koşulur ve her başarısız
// denemenin `git diff`'i ana kopyada .mdk-log/deneme/ altına yama olarak saklanır.
// Kalıp: geçici depo + sahte opencode; sahte model hemen bir olay basıp dosyayı yazar, sonra süreyi aşmak
// için uyur (aksi hâlde ILK sınırı yanit_yok verir). SURE, POLL'un birkaç katıdır.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { KOK, commit, depo, existsSync, gecici, join, kos, oku, stub } from './yardim.mjs';

const ADIM = join(KOK, 'mdk-adim.mjs');

// Geçen kapı: çalıştığını saymak için bir dosyaya ekler; cikti.txt varsa 0.
const KAPI_GECEN = `node -e "const fs=require('fs');fs.appendFileSync('kapi-sayaci.txt','x');process.exit(fs.existsSync('cikti.txt')?0:1)"`;
// Kırmızı kapı: benzersiz, aranabilir bir başarısız iddiayı dosyadan okuyup basar.
// İddia metni istemdeki adım bloğunda değil, yalnız kapı çıktısında görünsün.
const IDDIA = 'BENZERSIZ_IDDIA_362';
const KAPI_KIRMIZI = `node -e "console.error(require('fs').readFileSync('iddia.txt','utf8'));process.exit(1)"`;
const KAPI_DUZ_KIRMIZI = `node -e "process.exit(1)"`;
// Regresyon koşusu sayacı: her koşuda bir satır (ön kontrol + kapı sonrası regresyon).
const HEPSI = `import { appendFileSync } from 'node:fs';\nappendFileSync('regresyon-sayaci.txt', 'x\\n');\n`;

const plan = (kapi, m = 'm/a') => `Yürütücü: opencode\nModeller: ${m}\n\n## K\n- [ ] 1. İş\n  - Kapı: \`${kapi}\`\n  - Kabul: evet\n`;

function kur(planMetni, govde, ekDosyalar = {}) {
  const T = gecici();
  const R = join(T, 'repo');
  depo({ 'PLAN.md': planMetni, ...ekDosyalar }, { R });
  const OC = stub(T, govde);
  commit(R, 'ilk');
  const env = {
    STUB_DIR: T,
    MDK_OPENCODE: OC,
    MDK_KILIT: join(T, 'kilit'),
    MDK_KILIT_BEKLE: '1',
    POLL: '1',
    SURE: '2',
    ILK: '10',
    DENEME: '1',
    MDK_PLAN_DOKUNMA: '1', // motor/PLAN izdüşümü atlanır: adım deneme akışına odaklan
    MDK_HAKEM: '0',
    MDK_GECICI_BEKLE_MS: '20',
  };
  return { T, R, OC, env };
}

const adim = (E, ek = {}) => kos(ADIM, ['1'], { cwd: E.R, env: { ...E.env, ...ek } });
const metrikler = (R) => oku(join(R, 'metrikler.jsonl')).split('\n').filter(Boolean).map((l) => JSON.parse(l));
const satirlar = (yol) => oku(yol).split('\n').filter(Boolean);
// Deneme çağrılarının en son istemi (araya giren api çağrıları sayaç numarasını kaydırabilir).
const sonIstemi = (T) => {
  const dosyalar = readdirSync(T).filter((f) => /^istem-\d+\.txt$/.test(f))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  return dosyalar.length ? oku(join(T, dosyalar[dosyalar.length - 1])) : '';
};
const yamalar = (R) => {
  const D = join(R, '.mdk-log', 'deneme');
  return existsSync(D) ? readdirSync(D).filter((f) => f.endsWith('.patch')) : [];
};

// Senaryo 1: kapıyı geçen kodu yazıp süresi dolan sahte model → kapı yine koşulur, regresyona
// ilerlenir ve adım çıkış 0 ile geçer.
{
  const E = kur(
    plan(KAPI_GECEN),
    "olay({ type: 'step_start' }); yaz('cikti.txt', 'x\\n'); await uyu(30); yaz('bitti.txt', '1');",
    { 'test/hepsi.mjs': HEPSI },
  );
  const r = adim(E);
  assert.equal(r.kod, 0, 'Senaryo 1: süre dolsa da kapı geçtiyse adım çıkış 0 ile geçmeli\n' + r.cikti);
  assert.ok(!existsSync(join(E.R, 'bitti.txt')), 'Senaryo 1: sahte model süresi dolmalı (sonrasına ulaşmamalı)');
  assert.ok(oku(join(E.R, 'kapi-sayaci.txt')).includes('x'), 'Senaryo 1: adım kapısı süre dolduktan sonra yine koşulmalı');
  assert.ok(satirlar(join(E.R, 'regresyon-sayaci.txt')).length >= 2, 'Senaryo 1: kapı sonrası regresyona ilerlenmeli (ön kontrol + 1)');
}

// Senaryo 2: kapıyı geçemeyen kodu yazıp süresi dolan sahte model → deneme biter, neden `sure`
// olarak kalır ve ipucu kapı çıktısındaki başarısız iddiayı taşır.
{
  const E = kur(
    plan(KAPI_KIRMIZI),
    "olay({ type: 'step_start' }); yaz('kod.txt', 'x\\n'); await uyu(30); yaz('bitti.txt', '1');",
    { 'iddia.txt': IDDIA + '\n' },
  );
  const r = adim(E, { DENEME: '2' });
  assert.equal(r.kod, 2, 'Senaryo 2: iki deneme de kapıyı geçemeyince adım başarısız bitmeli\n' + r.cikti);
  assert.ok(!existsSync(join(E.R, 'bitti.txt')), 'Senaryo 2: sahte model süresi dolmalı');
  const m = metrikler(E.R);
  assert.ok(m.length >= 1 && m.every((x) => x.neden === 'sure'), 'Senaryo 2: neden `sure` olarak kalmalı: ' + JSON.stringify(m.map((x) => x.neden)));
  const ikinci = sonIstemi(E.T);
  assert.ok(ikinci.includes(IDDIA), 'Senaryo 2: ipucu kapı çıktısındaki başarısız iddiayı taşımalı');
  assert.match(ikinci, /süre/i, 'Senaryo 2: ipucu sürenin dolduğunu söylemeli');
}

// Senaryo 3: iki başarısız deneme → ana kopyada .mdk-log/deneme/ altında her denemenin kendi
// `git diff`'ini içeren bir yama dosyası bulunur.
{
  const E = kur(
    plan(KAPI_DUZ_KIRMIZI),
    "olay({ type: 'step_start' }); yaz('dosya.txt', (n === 1 ? 'bir' : 'iki') + '\\n');",
  );
  const r = adim(E, { DENEME: '2' });
  assert.equal(r.kod, 2, 'Senaryo 3: iki başarısız denemeden sonra adım bitmeli\n' + r.cikti);
  const y = yamalar(E.R);
  assert.equal(y.length, 2, 'Senaryo 3: her deneme için bir yama yazılmalı: ' + JSON.stringify(y));
  const p1 = join(E.R, '.mdk-log', 'deneme', '1-1-m_a.patch');
  const p2 = join(E.R, '.mdk-log', 'deneme', '1-2-m_a.patch');
  assert.ok(existsSync(p1), 'Senaryo 3: 1. denemenin yaması 1-1-m_a.patch olmalı: ' + JSON.stringify(y));
  assert.ok(existsSync(p2), 'Senaryo 3: 2. denemenin yaması 1-2-m_a.patch olmalı: ' + JSON.stringify(y));
  const b1 = oku(p1), b2 = oku(p2);
  assert.match(b1, /diff --git a\/dosya\.txt b\/dosya\.txt/, 'Senaryo 3: yama git diff içermeli');
  assert.ok(b1.includes('+bir') && !b1.includes('+iki'), 'Senaryo 3: 1. yama yalnız 1. denemenin diff\'ini taşımalı');
  assert.ok(b2.includes('+iki') && !b2.includes('+bir'), 'Senaryo 3: 2. yama yalnız 2. denemenin diff\'ini taşımalı');
}

// Senaryo 4: değişiklik yapmadan başarısız olan deneme → boş yama yazılmaz.
{
  const E = kur(plan(KAPI_DUZ_KIRMIZI), "olay({ type: 'step_start' });");
  const r = adim(E);
  assert.equal(r.kod, 2, 'Senaryo 4: değişiklik yapmayan deneme başarısız bitmeli\n' + r.cikti);
  assert.deepEqual(yamalar(E.R), [], 'Senaryo 4: boş yama yazılmamalı');
}

console.log('deneme-yama ok');
