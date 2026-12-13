// Kapı: PLAN adım 368 — mdk-epic yeniden tartışma ve plan-gonder onay bekçisi.
// tartis: durum "suruyor" ise reddeder; bitmiş tartışma yeniden koşarken eski dosyayı tartisma-N.json'a saklar.
// plan-gonder: tartışma onaylanmadıysa ya da tartışma sürüyorsa plan göndermez.
import assert from 'node:assert/strict';
import { KOK, depo, commit, kos, oku, join, writeFileSync, existsSync } from './yardim.mjs';

const BETIK = join(KOK, 'mdk-epic.mjs');

const PLAN = (ek = '') => `# PLAN\n\n## Epic 1 — İş\n- Durum: analiz\n${ek ? ek + '\n' : ''}\n## Sonraki iyileştirmeler\n- bir madde\n`;

const PLAN_GIRDISI = `# Plan

## Story'ler

- [ ] 30. Yeni story
  - Kabul: Verilen a, olunca b, beklenen c
  - Ne: \`dosya30.mjs\` yazılır
  - Kapı: \`node test/s30.test.mjs\`

## Hazır çözüm
- Aranan: x; bulunan: y; neden yetmedi: z

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0
`;

function depoKur(dosyalar = {}) {
  const R = depo({ 'PLAN.md': PLAN(), ...dosyalar });
  commit(R, 'ilk');
  return R;
}

function planDosyasi(R) {
  const yol = join(R, '..', 'plan-girdi.md');
  writeFileSync(yol, PLAN_GIRDISI);
  return yol;
}

// Sahte tartışma betiği: tartisma.json'a verilen içeriği yazar.
function tartisBetigi(yol, icerik) {
  writeFileSync(yol, `import { mkdirSync, writeFileSync } from 'node:fs';\nconst no = process.argv[2];\nmkdirSync('epic/' + no, { recursive: true });\nwriteFileSync('epic/' + no + '/tartisma.json', ${JSON.stringify(icerik)});\n`);
  return yol;
}

// Senaryo 1: bitmiş ve onaysız tartışma yeniden koşar; önceki dosya tartisma-1.json'a saklanır, yeni tartisma.json yazılır.
{
  const R = depoKur();
  const s1 = tartisBetigi(join(R, '..', 'tartis-1.mjs'), '{"durum":"bitti","surum":1}\n');
  const s2 = tartisBetigi(join(R, '..', 'tartis-2.mjs'), '{"durum":"bitti","surum":2}\n');
  const ilk = kos(BETIK, ['tartis', '1'], { cwd: R, env: { MDK_EPIC_TARTIS: s1 } });
  assert.equal(ilk.kod, 0, 'Senaryo 1: ilk tartışma çıkış 0 olmalı\n' + ilk.cikti);
  const eski = oku(join(R, 'epic/1/tartisma.json'));
  assert.equal(JSON.parse(eski).surum, 1, 'Senaryo 1: ilk tartışma dosyası yazılmalı');
  const r = kos(BETIK, ['tartis', '1'], { cwd: R, env: { MDK_EPIC_TARTIS: s2 } });
  assert.equal(r.kod, 0, 'Senaryo 1: yeniden tartışma çıkış 0 olmalı\n' + r.cikti);
  assert.ok(existsSync(join(R, 'epic/1/tartisma-1.json')), 'Senaryo 1: önceki dosya epic/1/tartisma-1.json olarak saklanmalı');
  assert.equal(oku(join(R, 'epic/1/tartisma-1.json')), eski, 'Senaryo 1: saklanan dosya önceki tartışmayla aynı olmalı');
  assert.equal(JSON.parse(oku(join(R, 'epic/1/tartisma.json'))).surum, 2, 'Senaryo 1: yeni tartisma.json yazılmalı');
}

// Senaryo 2: tartışma sürüyorsa yeniden tartışma reddedilir, dosya korunur.
{
  const R = depoKur({ 'epic/1/tartisma.json': '{"durum":"suruyor"}\n' });
  const s = tartisBetigi(join(R, '..', 'tartis-suruyor.mjs'), '{"durum":"bitti"}\n');
  const r = kos(BETIK, ['tartis', '1'], { cwd: R, env: { MDK_EPIC_TARTIS: s } });
  assert.equal(r.kod, 1, 'Senaryo 2: çıkış 1 olmalı\n' + r.cikti);
  assert.match(r.cikti, /tartışma sürüyor/, 'Senaryo 2: "tartışma sürüyor" iletisi verilmeli');
  assert.equal(JSON.parse(oku(join(R, 'epic/1/tartisma.json'))).durum, 'suruyor', 'Senaryo 2: süren tartışma dosyası değişmemeli');
  assert.ok(!existsSync(join(R, 'epic/1/tartisma-1.json')), 'Senaryo 2: reddedilen koşuda dosya saklanmamalı');
}

// Senaryo 3: Tartışma alanı var, Onay evet değil → plan gönderilmez.
{
  const R = depoKur({ 'PLAN.md': PLAN('- Tartışma: epic/1') });
  const r = kos(BETIK, ['plan-gonder', '1', planDosyasi(R)], { cwd: R });
  assert.equal(r.kod, 1, 'Senaryo 3: çıkış 1 olmalı\n' + r.cikti);
  assert.match(r.cikti, /tartışma sonucu onaylanmadı/, 'Senaryo 3: "tartışma sonucu onaylanmadı" iletisi verilmeli');
  assert.ok(!existsSync(join(R, 'epic/1/plan-gonderilen.md')), 'Senaryo 3: plan gönderilmemeli');
}

// Senaryo 4: tartisma.json sürüyor, Tartışma alanı yok → plan gönderilmez.
{
  const R = depoKur({ 'epic/1/tartisma.json': '{"durum":"suruyor"}\n' });
  const r = kos(BETIK, ['plan-gonder', '1', planDosyasi(R)], { cwd: R });
  assert.equal(r.kod, 1, 'Senaryo 4: çıkış 1 olmalı\n' + r.cikti);
  assert.ok(!existsSync(join(R, 'epic/1/plan-gonderilen.md')), 'Senaryo 4: plan gönderilmemeli');
}

// Senaryo 5: Tartışma alanı ve Onay evet var → geçerli plan gönderilir.
{
  const R = depoKur({ 'PLAN.md': PLAN('- Tartışma: epic/1\n- Onay: evet') });
  const r = kos(BETIK, ['plan-gonder', '1', planDosyasi(R)], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 5: çıkış 0 olmalı\n' + r.cikti);
  assert.ok(existsSync(join(R, 'epic/1/plan-gonderilen.md')), 'Senaryo 5: gönderilen plan epic/1/plan-gonderilen.md\'ye yazılmalı');
}

console.log('epic-yeniden-tartis ok');
