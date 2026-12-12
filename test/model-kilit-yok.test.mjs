// Kapı (PLAN adım 373): mdk-adim model kilidini kaldırır; aynı model eşzamanlı story'lerde kullanılabilir.
// Model uyurken kilit dosyası oluşmaz, iki ayrı depo aynı modeli eşzamanlı çağırır ve kapıyı geçemeyen
// modelden sonra sıradaki model denenir. Sahte model (.mjs) 4 sn uyur; ağ yok, yalnız Node yerleşikleri.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, join, kos, kosArka, satirlar, stub, uyu, writeFileSync } from './yardim.mjs';

const RUNNER = join(KOK, 'mdk-adim.mjs');
const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;
const KAPI = `  - Kapı: \`${VAR('cikti.txt')}\``;
const TEK_MODEL = `Yürütücü: opencode\nGörev kod: m/a\n\n## K\n- [ ] 1. İş\n${KAPI}\n`;

// ana yürütücü tanımı boş: model listesi yalnız adımdaki "Görev kod:" satırından gelir
function ortam(T, OC, ek = {}) {
  const yur = join(T, 'yurutuculer.json');
  writeFileSync(yur, JSON.stringify({ varsayilan: 'cc', liste: [] }));
  return {
    STUB_DIR: T,
    MDK_OPENCODE: OC,
    MDK_YURUTUCULER: yur,
    MDK_ONKONTROL_YOK: '1',
    POLL: '1',
    DENEME: '1',
    SURE: '30',
    MDK_KILIT: join(T, 'kilit'),
    ...ek,
  };
}

// Senaryo 1: İki ayrı depo aynı anda tek modelli planla (m/a) koşar; A'nın sahte modeli 4 sn uyurken
// B başlar ve 3 sn dolmadan m/a ile çağrılır; ikisi de çıkış 0.
{
  const T = gecici('kilit-yok-1-');
  const R1 = join(T, 'depo-a'), R2 = join(T, 'depo-b');
  depo({ 'PLAN.md': TEK_MODEL }, { R: R1 });
  depo({ 'PLAN.md': TEK_MODEL }, { R: R2 });
  commit(R1);
  commit(R2);
  // model çağrıldığı an zaman damgası ve koşu etiketi yazılır, sonra 4 sn uyunur
  const OC = stub(T, `
fs.appendFileSync(D + '/cagri.log', Date.now() + '|' + (process.env.KOSU_ETIKET || '') + '\\n');
await uyu(4);
yaz('cikti.txt', 'x\\n');
`);
  const a = kosArka(RUNNER, ['1'], { cwd: R1, env: ortam(T, OC, { KOSU_ETIKET: 'A', MDK_KILIT_BEKLE: '1', MDK_KILIT_TAVAN: '120' }) });
  // A'nın modeli çağırdığını gör; B'yi ancak A'nın modeli uyurken başlat
  let aCagri = '';
  for (let i = 0; i < 200 && !aCagri; i++) { await uyu(50); aCagri = satirlar(join(T, 'cagri.log')).find((l) => l.endsWith('|A')) || ''; }
  assert.ok(aCagri, 'Senaryo 1: A önce m/a ile çağrılmalı');
  const tB = Date.now();
  const b = kosArka(RUNNER, ['1'], { cwd: R2, env: ortam(T, OC, { KOSU_ETIKET: 'B', MDK_KILIT_BEKLE: '1', MDK_KILIT_TAVAN: '120' }) });
  const [ra, rb] = await Promise.all([a, b]);
  const bCagri = satirlar(join(T, 'cagri.log')).find((l) => l.endsWith('|B')) || '';
  const bFark = Number((bCagri.split('|')[0]) || 0) - tB;
  assert.equal(ra.kod, 0, 'Senaryo 1: A çıkış 0 olmalı\n' + ra.cikti);
  assert.equal(rb.kod, 0, 'Senaryo 1: B çıkış 0 olmalı\n' + rb.cikti);
  assert.ok(bCagri, 'Senaryo 1: B de m/a ile çağrılmalı');
  assert.ok(bFark >= 0 && bFark < 3000, `Senaryo 1: B, 3 sn dolmadan m/a ile çağrılmalı (fark ${bFark} ms)`);
  assert.deepEqual(satirlar(join(T, 'modeller.log')), ['m/a', 'm/a'], 'Senaryo 1: iki depo da m/a ile çağrılmalı');
}

// Senaryo 2: MDK_KILIT dizini ve sahte modeli 4 sn uyuyan koşu; model uyurken (modeller.log yazıldıktan
// sonra) dizine bakılır, `m_a.kilit` dosyası yoktur.
{
  const T = gecici('kilit-yok-2-');
  const R = join(T, 'repo');
  depo({ 'PLAN.md': TEK_MODEL }, { R });
  commit(R);
  const OC = stub(T, `
await uyu(4);
yaz('cikti.txt', 'x\\n');
`);
  const kosu = kosArka(RUNNER, ['1'], { cwd: R, env: ortam(T, OC) });
  // model uyurken: modeller.log yazıldıktan hemen sonra kilit dizinine bak
  for (let i = 0; i < 200 && !satirlar(join(T, 'modeller.log')).length; i++) await uyu(50);
  const modelCagrildi = satirlar(join(T, 'modeller.log')).length > 0;
  const kilitVar = existsSync(join(T, 'kilit', 'm_a.kilit'));
  await kosu;
  assert.ok(modelCagrildi, 'Senaryo 2: model çağrılmış olmalı (modeller.log yazılmalı)');
  assert.ok(!kilitVar, 'Senaryo 2: model uyurken m_a.kilit dosyası olmamalı');
}

// Senaryo 3: `Görev kod: m/a, m/b` ve m/a kapıyı geçemez; mdk-adim koşar, m/b denenir ve çıkış 0.
{
  const T = gecici('kilit-yok-3-');
  const R = join(T, 'repo');
  const plan = `Yürütücü: opencode\nGörev kod: m/a, m/b\n\n## K\n- [ ] 1. İş\n${KAPI}\n`;
  depo({ 'PLAN.md': plan }, { R });
  commit(R);
  // m/a kapıyı geçemez (cikti.txt yok), m/b geçer
  const OC = stub(T, "if (M === 'm/b') yaz('cikti.txt', 'x\\n');");
  const r = kos(RUNNER, ['1'], { cwd: R, env: ortam(T, OC) });
  const modeller = satirlar(join(T, 'modeller.log'));
  assert.ok(modeller.includes('m/a'), 'Senaryo 3: önce m/a denenmeli');
  assert.equal(modeller[modeller.length - 1], 'm/b', 'Senaryo 3: m/a kapıyı geçemeyince sıradaki m/b denenmeli');
  assert.equal(r.kod, 0, 'Senaryo 3: m/b ile çıkış 0 olmalı\n' + r.cikti);
}

console.log('model-kilit-yok.test ok');
process.exit(0);
