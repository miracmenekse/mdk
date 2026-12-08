// Story 254: onaylanan plandan story yazımı (`node mdk-epic.mjs plan-onay <no> <plan-dosyası>`).
import assert from 'node:assert/strict';
import { KOK, depo, commit, git, kos, oku, join, writeFileSync, existsSync } from './yardim.mjs';

const BETIK = join(KOK, 'mdk-epic.mjs');

const PLAN = `Yürütücü: opencode
Kabul onayı: zorunlu

## Epic 7 — Eski
- Durum: gelistirme

- [x] 12. Bitmiş story
  - Kapı: \`true\`

## Epic 8 — Yeni iş
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;

const HAZIR = '# iş\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n';
const HAZIRSIZ = '# iş\n\nyalnız istek\n';

const story = (no, { kabul = true, kapi = true } = {}) => [
  `- [ ] ${no}. Story ${no} başlığı`,
  ...(kabul ? [`  - Kabul: Verilen a${no}, olunca b, beklenen c; Verilen d${no}, olunca e, beklenen f`] : []),
  `  - Ne: \`dosya${no}.mjs\` yazılır`,
  ...(kapi ? [`  - Kapı: \`node test/s${no}.test.mjs\``] : []),
].join('\n');

const planMetni = (govde) => `# Plan\n\nAçıklama paragrafı.\n\n## Story taslağı\n\n${govde}\n\n## Doğrulama\n- elle bak\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n`;

function kur(isMd = HAZIR) {
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': isMd });
  commit(R, 'ilk');
  return R;
}

function onayla(R, metin) {
  const dosya = join(R, '..', 'plan-girdi.md');
  writeFileSync(dosya, metin);
  return kos(BETIK, ['plan-onay', '8', dosya], { cwd: R });
}

const commitSayisi = (R) => Number(git(R, 'rev-list', '--count', 'HEAD').stdout.trim());
const epic8 = (plan) => plan.slice(plan.indexOf('## Epic 8'), plan.indexOf('## Sonraki'));

// Senaryo 1: iki story'li plan → Epic altına Kabul onaylı yazılır, plan.md kaydedilir, geliştirmeye geçer, tek commit
{
  const R = kur();
  const once = commitSayisi(R);
  const metin = planMetni(`${story(13)}\n\n${story(14)}`);
  const r = onayla(R, metin);
  assert.equal(r.kod, 0, 'Senaryo 1: çıkış 0 olmalı\n' + r.cikti);
  const plan = oku(join(R, 'PLAN.md'));
  const bolum = epic8(plan);
  assert.match(bolum, /^- \[ \] 13\. Story 13 başlığı$/m, 'Senaryo 1: story 13 Epic 8 altında');
  assert.match(bolum, /^- \[ \] 14\. Story 14 başlığı$/m, 'Senaryo 1: story 14 Epic 8 altında');
  assert.equal((bolum.match(/^\s+- Kabul onayı: evet$/gm) || []).length, 2, 'Senaryo 1: her story\'de bir Kabul onayı');
  const s13 = bolum.slice(bolum.indexOf('- [ ] 13.'), bolum.indexOf('- [ ] 14.'));
  assert.match(s13, /- Kabul: [^\n]*\n\s+- Kabul onayı: evet\n/, 'Senaryo 1: Kabul onayı Kabul satırının hemen altında');
  assert.match(bolum, /^- Durum: gelistirme$/m, 'Senaryo 1: Epic geliştirmede');
  assert.ok(!epic8(plan).includes('## Doğrulama') && !plan.includes('Açıklama paragrafı'), 'Senaryo 1: plandaki story dışı metin PLAN.md\'ye girmez');
  assert.ok(plan.indexOf('- [ ] 14.') < plan.indexOf('## Sonraki'), 'Senaryo 1: story\'ler sonraki bölümden önce');
  assert.equal(oku(join(R, 'epic/8/plan.md')), metin, 'Senaryo 1: plan epic/8/plan.md\'ye kelimesi kelimesine kaydedilir');
  assert.equal(commitSayisi(R), once + 1, 'Senaryo 1: tek commit');
  assert.equal(git(R, 'status', '--porcelain', 'PLAN.md', 'epic').stdout.trim(), '', 'Senaryo 1: değişiklikler commit edilmiş');
  assert.match(git(R, 'log', '-1', '--format=%s').stdout, /^epic 8: /, 'Senaryo 1: commit iletisi Epic numaralı');
}

// Senaryo 2: planda story bloğu yok → PLAN değişmez, "planda story yok", çıkış 1
{
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const r = onayla(R, planMetni('Yalnız düz metin, story yok.'));
  assert.equal(r.kod, 1, 'Senaryo 2: çıkış 1\n' + r.cikti);
  assert.match(r.cikti, /planda story yok/, 'Senaryo 2: neden söylenir');
  assert.equal(oku(join(R, 'PLAN.md')), once, 'Senaryo 2: PLAN.md değişmez');
  assert.ok(!existsSync(join(R, 'epic/8/plan.md')), 'Senaryo 2: plan.md yazılmaz');
}

// Senaryo 3: numara en büyük numaradan büyük değil (çakışma) → 326'dan beri reddedilmez, kaydırılır:
// yazılan story numaralarının hepsi en büyük dolu numaradan (12) büyüktür, başlıklar korunur.
{
  const R = kur();
  const r = onayla(R, planMetni(`${story(13)}\n\n${story(12)}`));
  assert.equal(r.kod, 0, 'Senaryo 3: çakışmada kaydırılır (çıkış 0)\n' + r.cikti);
  const bolum = epic8(oku(join(R, 'PLAN.md')));
  const nolar = [...bolum.matchAll(/^- \[ \] (\d+)\./gm)].map((m) => Number(m[1]));
  assert.equal(nolar.length, 2, 'Senaryo 3: iki story yazılır');
  assert.ok(nolar.every((n) => n > 12), 'Senaryo 3: hiçbir numara dolu numarayla çakışmaz: ' + nolar);
  assert.equal(new Set(nolar).size, 2, 'Senaryo 3: numaralar tekil');
  assert.match(bolum, /Story 13 başlığı/, 'Senaryo 3: başlık korunur');
  assert.match(bolum, /Story 12 başlığı/, 'Senaryo 3: başlık korunur');
}

// Senaryo 3 (arşiv): numara yalnız PLAN-gecmis.md'deki story ile çakışıyor → arşivdeki en büyükten sonraya kayar
{
  const R = depo({
    'PLAN.md': PLAN,
    'PLAN-gecmis.md': '# PLAN arşivi\n\n## Epic 3 — Arşivde\n- [x] 40. Arşivlenmiş\n  - Kapı: `true`\n',
    'epic/8/is.md': HAZIR,
  });
  commit(R, 'ilk');
  const r = onayla(R, planMetni(story(30)));
  assert.equal(r.kod, 0, 'Senaryo 3: arşiv çakışmasında da kaydırılır\n' + r.cikti);
  assert.match(epic8(oku(join(R, 'PLAN.md'))), /^- \[ \] 41\. Story 30 başlığı$/m, 'Senaryo 3: 30 → 41 yazılır');
}

// Senaryo 4: Kabul ya da Kapı eksik → hiçbir story yazılmaz, eksik story'nin numarası söylenir
for (const [eksik, opt] of [['Kabul', { kabul: false }], ['Kapı', { kapi: false }]]) {
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const r = onayla(R, planMetni(`${story(13)}\n\n${story(14, opt)}`));
  assert.equal(r.kod, 1, `Senaryo 4: ${eksik} eksikken çıkış 1\n` + r.cikti);
  assert.match(r.cikti, /14/, `Senaryo 4: ${eksik} eksik story'nin numarası söylenir`);
  assert.match(r.cikti, new RegExp(eksik), `Senaryo 4: eksik alan (${eksik}) söylenir`);
  assert.equal(oku(join(R, 'PLAN.md')), once, `Senaryo 4: ${eksik} eksikken hiçbir story yazılmaz`);
}

// Senaryo 5: is.md'de Hazır çözüm yok, planda var → bölüm is.md'ye eklenir, Epic geliştirmeye geçer
{
  const R = kur(HAZIRSIZ);
  const metin = planMetni(story(13)) + '\n## Hazır çözüm\n- Aranan: plandaki arama; bulunan: hazır yok\n';
  const r = onayla(R, metin);
  assert.equal(r.kod, 0, 'Senaryo 5: çıkış 0\n' + r.cikti);
  const isMd = oku(join(R, 'epic/8/is.md'));
  assert.ok(isMd.startsWith(HAZIRSIZ.trimEnd()), 'Senaryo 5: is.md\'nin eski içeriği korunur');
  assert.match(isMd, /## Hazır çözüm\s*\n- Aranan: plandaki arama; bulunan: hazır yok/, 'Senaryo 5: bölüm is.md\'ye eklenir');
  assert.match(epic8(oku(join(R, 'PLAN.md'))), /^- Durum: gelistirme$/m, 'Senaryo 5: Epic geliştirmede');
  assert.equal(git(R, 'status', '--porcelain', 'epic').stdout.trim(), '', 'Senaryo 5: is.md değişikliği commit edilmiş');
}

// Senaryo 6: ne is.md'de ne planda Hazır çözüm → hiçbir şey yazılmaz, neden söylenir
{
  const R = kur(HAZIRSIZ);
  const once = oku(join(R, 'PLAN.md'));
  const r = onayla(R, planMetni(story(13)));
  assert.equal(r.kod, 1, 'Senaryo 6: çıkış 1\n' + r.cikti);
  assert.match(r.cikti, /Hazır çözüm/, 'Senaryo 6: neden söylenir');
  assert.equal(oku(join(R, 'PLAN.md')), once, 'Senaryo 6: PLAN.md değişmez');
  assert.equal(oku(join(R, 'epic/8/is.md')), HAZIRSIZ, 'Senaryo 6: is.md değişmez');
  assert.ok(!existsSync(join(R, 'epic/8/plan.md')), 'Senaryo 6: plan.md yazılmaz');
}

console.log('epic-plan-onay: tamam');
