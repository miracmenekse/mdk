// Kapı: PLAN adım 326 — numara otoritesi: çakışan story numaraları onayda kaydırılır.
// `node mdk-epic.mjs plan-onay <no> <plan>` artık çakışmada reddetmez; plandaki story'leri en büyük dolu
// numaradan (PLAN + arşiv + olay günlüğü) sonraya kaydırır ve "eski → yeni" eşleme tablosunu basar.
// Kaydırılan yalnız story başvurularıdır: `- [ ] N.` satırı, `- Bağlı:` listesi ve metindeki "N'e bağlı" kalıbı.
// Dosya satır aralıkları (`dosya.mjs:293-295`) ve plan dışı story'lere bağlar değişmez.
import assert from 'node:assert/strict';
import { KOK, depo, commit, git, kos, oku, join, writeFileSync } from './yardim.mjs';

const BETIK = join(KOK, 'mdk-epic.mjs');

const PLAN = `# PLAN

## Epic 7 — Dolu
- Durum: gelistirme

- [x] 293. Bir
  - Kapı: \`node -e "0"\`
- [x] 294. İki
  - Kapı: \`node -e "0"\`
- [x] 295. Üç
  - Kapı: \`node -e "0"\`

## Epic 8 — Yeni iş
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;

// 296-297 yalnız arşivde dolu: en büyük numara arşivden de okunmalı
const ARSIV = `# PLAN geçmişi (test)

## Epic 6 — Eski
- [x] 250. Eski story
- [x] 296. Arşivdeki
- [x] 297. Arşivdeki iki
`;

const HAZIR = '# iş\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n';

const story = (no, ek = []) => [
  `- [ ] ${no}. Story ${no} başlığı`,
  `  - Kabul: Verilen a${no}, olunca b, beklenen c`,
  ...ek,
  `  - Kapı: \`node test/s${no}.test.mjs\``,
].join('\n');

const planMetni = (govde) => `# Plan\n\n## Story taslağı\n\n${govde}\n\n## Hazır çözüm\n- x\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n`;

function kur() {
  const R = depo({ 'PLAN.md': PLAN, 'PLAN-gecmis.md': ARSIV, 'epic/8/is.md': HAZIR });
  commit(R, 'ilk');
  return R;
}
function onayla(R, metin) {
  const dosya = join(R, '..', 'plan-girdi.md');
  writeFileSync(dosya, metin);
  return kos(BETIK, ['plan-onay', '8', dosya], { cwd: R });
}
const epic8 = (plan) => plan.slice(plan.indexOf('## Epic 8'), plan.indexOf('## Sonraki'));
const sayi = (R) => Number(git(R, 'rev-list', '--count', 'HEAD').stdout.trim());

// Senaryo 1 + 2: 293-295 dolu (PLAN), 296-297 dolu (arşiv) → 298-300; eşleme basılır; bağlar da kayar.
{
  const R = kur();
  const once = sayi(R);
  const metin = planMetni([
    story(293, ['  - Ne: `x.mjs:293-295` satırları; 294\'e bağlı']),
    story(294),
    story(295, ['  - Bağlı: 250, 294']),
  ].join('\n\n'));
  const r = onayla(R, metin);
  assert.equal(r.kod, 0, 'Senaryo 1: çakışmada reddetmek yerine kaydırmalı (çıkış 0)\n' + r.cikti);
  const bolum = epic8(oku(join(R, 'PLAN.md')));
  for (const [eski, yeni] of [[293, 298], [294, 299], [295, 300]]) {
    assert.match(bolum, new RegExp(`^- \\[ \\] ${yeni}\\. Story ${eski} başlığı$`, 'm'), `Senaryo 1: story ${eski} → ${yeni} yazılmalı`);
    assert.doesNotMatch(bolum, new RegExp(`^- \\[ \\] ${eski}\\.`, 'm'), `Senaryo 1: eski numara ${eski} Epic 8'de kalmamalı`);
    assert.match(r.cikti, new RegExp(`${eski}\\s*(→|->)\\s*${yeni}`), `Senaryo 1: eşleme tablosunda ${eski} → ${yeni} basılmalı\n${r.cikti}`);
  }
  // Senaryo 2: bağlar
  assert.match(bolum, /^\s*- Bağlı: 250, 299$/m, 'Senaryo 2: "- Bağlı: 250, 294" → "250, 299" olmalı (plan dışı 250 değişmez)');
  assert.match(bolum, /299'.{1,2} bağlı/, 'Senaryo 2: metindeki "294\'e bağlı" 299 olmalı');
  assert.doesNotMatch(bolum, /294'.{1,2} bağlı/, 'Senaryo 2: metinde eski 294 bağı kalmamalı');
  assert.match(bolum, /`x\.mjs:293-295`/, 'Senaryo 2: dosya satır aralığı kaydırılmamalı');
  assert.equal(sayi(R), once + 1, 'Senaryo 1: tek commit atılmalı');
  assert.equal(git(R, 'log', '-1', '--format=%s').stdout.trim(), 'epic 8: plan onayı', 'Senaryo 1: commit konusu korunmalı');

  // Senaryo 4: epic/8/plan.md yeni numaralı hâli tutar
  const kayitli = oku(join(R, 'epic', '8', 'plan.md'));
  assert.match(kayitli, /^- \[ \] 298\. Story 293 başlığı$/m, 'Senaryo 4: epic/8/plan.md kaydırılmış numarayı tutmalı');
  assert.doesNotMatch(kayitli, /^- \[ \] 293\./m, 'Senaryo 4: epic/8/plan.md eski numarayı tutmamalı');
  assert.match(kayitli, /^\s*- Bağlı: 250, 299$/m, 'Senaryo 4: epic/8/plan.md bağları da kaydırılmış olmalı');
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 1: ağaç temiz kalmalı');
}

// Senaryo 3: çakışma yok → numaralar aynen kalır, tablo basılmaz.
{
  const R = kur();
  const metin = planMetni([story(310), story(311, ['  - Bağlı: 310'])].join('\n\n'));
  const r = onayla(R, metin);
  assert.equal(r.kod, 0, 'Senaryo 3: çıkış 0 olmalı\n' + r.cikti);
  const bolum = epic8(oku(join(R, 'PLAN.md')));
  assert.match(bolum, /^- \[ \] 310\. Story 310 başlığı$/m, 'Senaryo 3: 310 aynen kalmalı');
  assert.match(bolum, /^- \[ \] 311\. Story 311 başlığı$/m, 'Senaryo 3: 311 aynen kalmalı');
  assert.match(bolum, /^\s*- Bağlı: 310$/m, 'Senaryo 3: bağ aynen kalmalı');
  assert.doesNotMatch(r.cikti, /→|->/, 'Senaryo 3: eşleme tablosu basılmamalı');
  assert.equal(oku(join(R, 'epic', '8', 'plan.md')), metin, 'Senaryo 3: epic/8/plan.md girdiyle aynı olmalı');
}

console.log('plan-numara-kaydir ok');
