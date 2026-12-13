// Kapı: PLAN adım 378 — plan gönderimi ve onayı tırnaksız Kapı satırını reddeder; kural koşturucuyla ortak (kapiKomutlari).
import assert from 'node:assert/strict';
import { KOK, depo, commit, kos, oku, join, writeFileSync, existsSync } from './yardim.mjs';

const BETIK = join(KOK, 'mdk-epic.mjs');

const PLAN = `Yürütücü: opencode

## Epic 8 — Yeni iş
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;

const story = (no, kapiSatiri) => [
  `- [ ] ${no}. Story ${no} başlığı`,
  `  - Kabul: Verilen a${no}, olunca b, beklenen c`,
  `  - Ne: \`dosya${no}.mjs\` yazılır`,
  `  - Kapı: ${kapiSatiri}`,
].join('\n');
const TIRNAKSIZ = story(20, 'node test/a.test.mjs');
const TIRNAKLI = story(20, '`node test/a.test.mjs`');

const planMetni = (govde) => `# Plan\n\n## Story'ler\n\n${govde}\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n`;

function kur() {
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': '# iş\n' });
  commit(R, 'ilk');
  return R;
}
function calistir(R, komut, metin) {
  const dosya = join(R, '..', `plan-${komut}.md`);
  writeFileSync(dosya, metin);
  return kos(BETIK, [komut, '8', dosya], { cwd: R });
}

// Senaryo 1: tırnaksız Kapı'lı plan gönderilir → çıkış 1, ileti "Kapı komutu ters tırnak içinde olmalı", gönderim yazılmaz
{
  const R = kur();
  const r = calistir(R, 'plan-gonder', planMetni(TIRNAKSIZ));
  assert.equal(r.kod, 1, 'Senaryo 1: tırnaksız Kapı ile plan-gonder çıkış 1 olmalı\n' + r.cikti);
  assert.match(r.cikti, /story 20: Kapı komutu ters tırnak içinde olmalı/, 'Senaryo 1: ileti story numarasını ve kuralı söylemeli\n' + r.cikti);
  assert.equal(existsSync(join(R, 'epic/8/plan-gonderilen.md')), false, 'Senaryo 1: plan-gonderilen.md yazılmamalı');
}

// Senaryo 2: aynı tırnaksız plan dosyayla onaylanır → çıkış 1, PLAN.md değişmez
{
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const r = calistir(R, 'plan-onay', planMetni(TIRNAKSIZ));
  assert.equal(r.kod, 1, 'Senaryo 2: tırnaksız Kapı ile plan-onay çıkış 1 olmalı\n' + r.cikti);
  assert.match(r.cikti, /Kapı komutu ters tırnak içinde olmalı/, 'Senaryo 2: ileti kuralı söylemeli\n' + r.cikti);
  assert.equal(oku(join(R, 'PLAN.md')), once, 'Senaryo 2: PLAN.md değişmemeli');
}

// Senaryo 3: ters tırnaklı Kapı'lı plan gönderilir → çıkış 0
{
  const R = kur();
  const r = calistir(R, 'plan-gonder', planMetni(TIRNAKLI));
  assert.equal(r.kod, 0, 'Senaryo 3: ters tırnaklı Kapı ile plan-gonder çıkış 0 olmalı\n' + r.cikti);
}

const { kapiKomutlari } = await import(join(KOK, 'mdk-plan-onay.mjs'));

// Senaryo 4: tırnaksız Kapı satırlı blok → kapiKomutlari boş dizi
assert.equal(typeof kapiKomutlari, 'function', 'Senaryo 4: mdk-plan-onay.mjs kapiKomutlari dışa aktarmalı');
assert.deepEqual(kapiKomutlari(TIRNAKSIZ), [], 'Senaryo 4: tırnaksız Kapı satırında komut yok');

// Senaryo 5: iki ters tırnaklı Kapı satırlı blok → iki komut
{
  const blok = `${TIRNAKLI}\n  - Kapı: \`node -e "0"\``;
  assert.deepEqual(kapiKomutlari(blok), ['node test/a.test.mjs', 'node -e "0"'], 'Senaryo 5: iki komut sırasıyla dönmeli');
}

console.log('kapi-tirnak: tamam');
