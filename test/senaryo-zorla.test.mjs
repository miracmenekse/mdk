// Kapı: story 232 — "Kabul onayı: zorunlu" iken onaysız ya da senaryoyu kapsamayan kapıyla story koşmaz (mdk-rol kodcu ve mdk-adim)
import assert from 'node:assert/strict';
import { KOK, commit, depo, gecici, git, join, kos, oku, stub, writeFileSync } from './yardim.mjs';

const KAPI = 'node test/k.test.mjs';
const plan = ({ zorunlu = true, onay = true } = {}) => [
  'Yürütücü: opencode',
  'Görev kod: opencode/m1',
  ...(zorunlu ? ['Kabul onayı: zorunlu'] : []),
  'Kurallar (tüm adımlar için):', '- Kapı dosyalarına dokunma.', '',
  '## Epic 1 — A',
  '- [ ] 1. İş',
  '  - Kabul: Verilen boş, olunca yaz, beklenen cikti; Verilen dolu, olunca sil, beklenen boş',
  ...(onay ? ['  - Kabul onayı: evet'] : []),
  '  - Kapı: `' + KAPI + '`', ''].join('\n');
// kapı: cikti.txt varsa yeşil; etiketleri parametreyle
const kapi = (etiketler) => `${etiketler.map((n) => `// Senaryo ${n}`).join('\n')}\nimport fs from 'node:fs';\nprocess.exit(fs.existsSync('cikti.txt') ? 0 : 1);\n`;
const YUR = { varsayilan: 'cc', liste: [{ ad: 'cc', baslik: 'T', planlayici: ['claude', '-p', '{istem}'], roller: { kodcu: 'claude/ucuz', tasarimci: 'claude/tas' } }] };

function kur(planMetni, kapiMetni) {
  const T = gecici(), R = join(T, 'proje');
  const yur = join(T, 'yur.json');
  writeFileSync(yur, JSON.stringify(YUR));
  const claude = join(T, 'claude.mjs');
  writeFileSync(claude, `import fs from 'node:fs'; fs.writeFileSync(process.env.STUB_DIR + '/cagrildi', '1'); fs.writeFileSync('cikti.txt', 'tamam');\n`);
  depo({ 'PLAN.md': planMetni, ...(kapiMetni ? { 'test/k.test.mjs': kapiMetni } : {}) }, { R });
  commit(R, 'ilk');
  return { T, R, env: { STUB_DIR: T, MDK_CLAUDE: claude, MDK_YURUTUCULER: yur, ILK: '30', SURE: '60' } };
}
const rol = (E) => kos(join(KOK, 'mdk-rol.mjs'), ['kodcu', '1'], { cwd: E.R, env: E.env });
const cagrildi = (E) => oku(join(E.T, 'cagrildi')) === '1';

// Senaryo 1: zorunlu + onay yok → kodcu çağrılmaz, çıkış 5, onay iletisi
{
  const E = kur(plan({ onay: false }), kapi([1, 2]));
  const s = rol(E);
  assert.equal(s.kod, 5, s.cikti);
  assert.match(s.cikti, /onay bekliyor/);
  assert.ok(!cagrildi(E));
}
// Senaryo 2: zorunlu + onaylı ama kapı Senaryo 2'yi kapsamıyor → çıkış 4, eksik numara iletide, kodcu çağrılmaz
{
  const E = kur(plan(), kapi([1]));
  const s = rol(E);
  assert.equal(s.kod, 4, s.cikti);
  assert.match(s.cikti, /senaryo/i);
  assert.match(s.cikti, /2/);
  assert.ok(!cagrildi(E));
}
// Senaryo 3: zorunlu + kapıda senaryo dışı numara (3) → çıkış 4
{
  const E = kur(plan(), kapi([1, 2, 3]));
  const s = rol(E);
  assert.equal(s.kod, 4, s.cikti);
  assert.ok(!cagrildi(E));
}
// Senaryo 4: zorunlu + onaylı + tam kapsama → kodcu çalışır, story geçer
{
  const E = kur(plan(), kapi([1, 2]));
  const s = rol(E);
  assert.equal(s.kod, 0, s.cikti);
  assert.ok(cagrildi(E));
  assert.ok(oku(join(E.R, 'PLAN.md')).includes('- [x] 1. İş'));
}
// Senaryo 5: zorunlu değilse eski davranış: etiketsiz kapı ve onaysız story koşar
{
  const E = kur(plan({ zorunlu: false, onay: false }), kapi([]));
  const s = rol(E);
  assert.equal(s.kod, 0, s.cikti);
}
// Senaryo 6: mdk-adim de kapsamayan kapıyla modeli çağırmadan çıkış 4 verir
{
  const T = gecici(), R = join(T, 'repo');
  depo({ 'PLAN.md': plan(), 'test/k.test.mjs': kapi([2]) }, { R });
  commit(R, 'ilk');
  const OC = stub(T, `fs.writeFileSync(D + '/oc-cagrildi', '1');`);
  const s = kos(join(KOK, 'mdk-adim.mjs'), ['1'], { cwd: R, env: { STUB_DIR: T, MDK_OPENCODE: OC, POLL: '1', DENEME: '1', SURE: '30', MDK_KILIT: join(T, 'kilit'), MDK_ONKONTROL_YOK: '1' } });
  assert.equal(s.kod, 4, s.cikti);
  assert.match(s.cikti, /senaryo/i);
  assert.ok(oku(join(T, 'oc-cagrildi')) !== '1');
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '');
}
console.log('senaryo-zorla: tamam');
