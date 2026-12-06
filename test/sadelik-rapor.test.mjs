// Story 281: Epic bitince sadelik raporu — öngörü ile gerçek kod karşılaştırılır (`mdk-sadelik.mjs` epicSonu,
// `mdk-rol.mjs` / `mdk-adim.mjs` başarı yolunda commit'ten önce çağrılır). Geçici git deposu, sahte claude, ağsız.
// Ölçü tanımları: satır = eklenen + silinen (boyutDenetle gibi); test/, kapi/, *.test.*, PLAN.md sayılmaz.
import assert from 'node:assert/strict';
import { KOK, depo, commit, git, gecici, kos, oku, join, writeFileSync } from './yardim.mjs';
import { mkdirSync } from 'node:fs';

const { epicSonu, bolumMetni, ongoruOku } = await import('../mdk-sadelik.mjs');

const satirlar = (n, on = 'satir') => Array.from({ length: n }, (_, i) => `// ${on} ${i + 1}`).join('\n') + '\n';
const ONGORU = '## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 1, durum 0 (adlar: rapor)\n- Kod: dosya 2, satır ~60, yeni dosya 1, yeni bağımlılık 0\n';
const IS_ONGORULU = `# iş\n\n## Hazır çözüm\n- Aranan: x\n\n${bolumMetni(ongoruOku(ONGORU))}`;
const IS_ONGORUSUZ = '# iş\n\n## Hazır çözüm\n- Aranan: x\n';
const KAPI = `node -e "process.exit(require('fs').existsSync('cikti.txt')?0:1)"`;
const plan = (acik12 = true, acik11 = false) => [
  'Kurallar (tüm adımlar için):', '- Kapı dosyalarına dokunma.', '',
  '## Epic 5 — Rapor', '- Durum: gelistirme', '',
  `- [${acik11 ? ' ' : 'x'}] 10. Birinci`, '  - Kapı: `true`',
  `- [${acik11 ? ' ' : 'x'}] 11. İkinci`, '  - Kapı: `true`',
  `- [${acik12 ? ' ' : 'x'}] 12. Üçüncü`, '  - Kapı: `' + KAPI + '`', '',
].join('\n');
const PKG0 = '{\n  "dependencies": {\n  }\n}\n';
const PKG1 = '{\n  "dependencies": {\n    "x": "1.0.0"\n  }\n}\n';
const A10 = satirlar(50);
const A11 = A10.split('\n').slice(2).join('\n') + '// yeni 1\n// yeni 2\n' + satirlar(8, 'ek');

// Epic 5: adım 10 (src/a.mjs 50 satır yeni + test dosyası), kapı commit'i (sayılmaz), adım 11 (a.mjs +10 −2, bağımlılık x)
function kur(is = IS_ONGORULU, { R } = {}) {
  R = depo({ 'PLAN.md': plan(), 'package.json': PKG0, 'epic/5/is.md': is }, R ? { R } : {});
  commit(R, 'ilk');
  mkdirSync(join(R, 'src'), { recursive: true }); mkdirSync(join(R, 'test'), { recursive: true });
  writeFileSync(join(R, 'test/s10.test.mjs'), satirlar(5)); commit(R, 'adım 10 kapısı: test/s10.test.mjs');
  writeFileSync(join(R, 'src/a.mjs'), A10); writeFileSync(join(R, 'test/a.test.mjs'), satirlar(7)); commit(R, 'adım 10: Birinci (m, deneme 1)');
  writeFileSync(join(R, 'src/a.mjs'), A11); writeFileSync(join(R, 'package.json'), PKG1); commit(R, 'adım 11: İkinci (m, deneme 1)');
  return R;
}
// son story'nin (12) değişikliği: src/b.mjs 20 satır yeni, PLAN'da [x]; runner gibi git add -A ile sahnelenir
function sonStory(R) {
  writeFileSync(join(R, 'src/b.mjs'), satirlar(20));
  writeFileSync(join(R, 'PLAN.md'), plan(false));
  git(R, 'add', '-A');
}
const raporBolumu = (is) => { const i = is.indexOf('## Sadelik raporu'); return i < 0 ? null : is.slice(i); };
const sahnede = (R) => git(R, 'diff', '--cached', '--name-only').stdout.split('\n').filter(Boolean);

// Senaryo 1: öngörüsü olan Epic'in son story'si geçiyor → aynı commit'te is.md'ye rapor, ağaç temiz (gerçek mdk-rol)
{
  const T = gecici(), R = join(T, 'proje');
  kur(IS_ONGORULU, { R });
  const claude = join(T, 'claude.mjs');
  writeFileSync(claude, `import fs from 'node:fs';\nfs.writeFileSync('cikti.txt', 'tamam\\n');\nfs.mkdirSync('src', { recursive: true });\nfs.writeFileSync('src/b.mjs', ${JSON.stringify(satirlar(20))});\n`);
  const yur = join(T, 'yur.json');
  writeFileSync(yur, JSON.stringify({ varsayilan: 'cc', liste: [{ ad: 'cc', baslik: 'Test', planlayici: ['claude', '-p', '{istem}'], roller: { kodcu: 'claude/ucuz' } }] }));
  const s = kos(join(KOK, 'mdk-rol.mjs'), ['kodcu', '12'], { cwd: R, env: { STUB_DIR: T, MDK_CLAUDE: claude, MDK_YURUTUCULER: yur, ILK: '30', SURE: '60' } });
  assert.equal(s.kod, 0, 'Senaryo 1: mdk-rol çıkış 0\n' + s.cikti);
  assert.match(git(R, 'log', '-1', '--format=%s').stdout, /^adım 12: /, 'Senaryo 1: son commit story commit\'i');
  const isCommit = git(R, 'show', 'HEAD:epic/5/is.md').stdout;
  assert.ok(raporBolumu(isCommit), 'Senaryo 1: story commit\'indeki is.md\'de Sadelik raporu\n' + isCommit);
  assert.match(git(R, 'show', '--name-only', '--format=', 'HEAD').stdout, /epic\/5\/is\.md/, 'Senaryo 1: rapor story commit\'inin içinde (ayrı commit değil)');
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 1: çalışma ağacı temiz');
  // Senaryo 7: son story geçti → koşturucu çıktısında raporun tek satırlık özeti
  assert.match(s.cikti, /Sadelik raporu: öngörü düşük → gerçek kod \S+ · dosya 2→\d+/, 'Senaryo 7: çıktıda özet satırı\n' + s.cikti);
}

// Senaryo 2: toplam dosya/satır/yeni dosya/bağımlılık "öngörü → gerçek" ve gerçek kod seviyesiyle; test, kapı, PLAN sayılmaz
{
  const R = kur();
  sonStory(R);
  const ozet = epicSonu({ kok: R, planMetni: oku(join(R, 'PLAN.md')), n: 12 });
  const BEKLENEN = 'Sadelik raporu: öngörü düşük → gerçek kod orta · dosya 2→3, satır ~60→83, yeni dosya 1→2, bağımlılık 0→1';
  assert.equal(ozet, BEKLENEN, 'Senaryo 2: özet satırı (a.mjs 50+12, package.json 1, b.mjs 20; test/PLAN yok)');
  const is = oku(join(R, 'epic/5/is.md'));
  const bolum = raporBolumu(is);
  assert.ok(bolum, 'Senaryo 2: is.md\'de rapor bölümü');
  assert.equal(bolum.split('\n')[1], BEKLENEN, 'Senaryo 2: bölümün ilk satırı özet');
  assert.ok(is.includes('## Sadelik öngörüsü'), 'Senaryo 2: öngörü bölümü korunur');
  assert.ok(sahnede(R).includes('epic/5/is.md'), 'Senaryo 2: is.md sahnelendi');
  const ikinci = epicSonu({ kok: R, planMetni: oku(join(R, 'PLAN.md')), n: 12 });
  assert.equal(ikinci, BEKLENEN, 'Senaryo 2: yeniden çağrı aynı ölçü (kendi yazdığı is.md sayılmaz)');
  assert.equal((oku(join(R, 'epic/5/is.md')).match(/## Sadelik raporu/g) || []).length, 1, 'Senaryo 2: var olan rapor bölümü değiştirilir, çoğalmaz');
}

// Senaryo 3: kullanıcı tarafı ölçülemiyor → "yalnız öngörü" diye işaretli
{
  const R = kur();
  sonStory(R);
  epicSonu({ kok: R, planMetni: oku(join(R, 'PLAN.md')), n: 12 });
  assert.match(raporBolumu(oku(join(R, 'epic/5/is.md'))), /^- Kullanıcıya yeni \(yalnız öngörü\): ekran 0, düğme\/karar 0, terim 1, durum 0/m, 'Senaryo 3: kullanıcı satırı yalnız öngörü');
}

// Senaryo 4: Epic'te daha açık story var → rapor yazılmaz
{
  const R = depo({ 'PLAN.md': plan(true, true), 'epic/5/is.md': IS_ONGORULU });
  commit(R, 'ilk');
  writeFileSync(join(R, 'a.mjs'), satirlar(3)); git(R, 'add', '-A');
  const once = sahnede(R);
  assert.equal(epicSonu({ kok: R, planMetni: plan(true, true), n: 11 }), null, 'Senaryo 4: açık story varken null');
  assert.equal(oku(join(R, 'epic/5/is.md')), IS_ONGORULU, 'Senaryo 4: is.md değişmez');
  assert.deepEqual(sahnede(R), once, 'Senaryo 4: sahne değişmez');
}

// Senaryo 5: Epic'in öngörüsü yok → rapor yine yazılır, öngörü "yok"
{
  const R = kur(IS_ONGORUSUZ);
  sonStory(R);
  const ozet = epicSonu({ kok: R, planMetni: oku(join(R, 'PLAN.md')), n: 12 });
  assert.match(ozet, /^Sadelik raporu: öngörü yok → gerçek kod orta · /, 'Senaryo 5: öngörü yok\n' + ozet);
  assert.match(ozet, /3/, 'Senaryo 5: gerçek dosya sayısı görünür');
  assert.ok(raporBolumu(oku(join(R, 'epic/5/is.md'))), 'Senaryo 5: rapor bölümü yazılır');
}

// Senaryo 6: bir dosya Epic boyunca 500 satırı aştı → "büyüyen dosya" olarak adıyla anılır
{
  const R = depo({ 'PLAN.md': plan(), 'epic/5/is.md': IS_ONGORULU, 'src/buyuk.mjs': satirlar(490), 'src/kucuk.mjs': satirlar(10) });
  commit(R, 'ilk');
  writeFileSync(join(R, 'src/buyuk.mjs'), satirlar(505)); commit(R, 'adım 10: Birinci (m, deneme 1)');
  writeFileSync(join(R, 'src/kucuk.mjs'), satirlar(12)); commit(R, 'adım 11: İkinci (m, deneme 1)');
  writeFileSync(join(R, 'src/buyuk.mjs'), satirlar(520)); writeFileSync(join(R, 'PLAN.md'), plan(false)); git(R, 'add', '-A');
  epicSonu({ kok: R, planMetni: oku(join(R, 'PLAN.md')), n: 12 });
  const bolum = raporBolumu(oku(join(R, 'epic/5/is.md')));
  assert.match(bolum, /^- Büyüyen dosya: [^\n]*src\/buyuk\.mjs/m, 'Senaryo 6: büyüyen dosya adıyla\n' + bolum);
  assert.ok(!/Büyüyen dosya:[^\n]*kucuk/.test(bolum), 'Senaryo 6: küçük dosya anılmaz');
}

// Senaryo 2 (tartışılan Epic): `- Tartışma: epic/5` alanı klasörü gösterir; rapor yine epic/5/is.md'ye yazılır
{
  const R = depo({ 'PLAN.md': plan().replace('- Durum: gelistirme', '- Durum: gelistirme\n- Tartışma: epic/5'), 'epic/5/is.md': IS_ONGORULU, 'epic/5/tartisma.json': '{}' });
  commit(R, 'ilk');
  writeFileSync(join(R, 'b.mjs'), satirlar(4)); git(R, 'add', '-A');
  const ozet = epicSonu({ kok: R, planMetni: oku(join(R, 'PLAN.md')).replace('- [ ] 12.', '- [x] 12.'), n: 12 });
  assert.match(ozet ?? '', /^Sadelik raporu: öngörü düşük → /, 'Senaryo 2 (tartışılan Epic): rapor yazılır\n' + ozet);
  assert.ok(raporBolumu(oku(join(R, 'epic/5/is.md'))), 'Senaryo 2 (tartışılan Epic): is.md\'de rapor');
}

console.log('sadelik-rapor: tamam');
