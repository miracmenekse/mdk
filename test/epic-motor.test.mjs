// Kapı: PLAN adım 325 — Epic komutları motordan geçer.
// mdk-epic.mjs komutları (ac, tartis, karar, gelistir, plan-onay, figma) olayını `mdk-motor.mjs` `uygula` ile yazar.
// Olay türleri (veri.no = Epic no):
//   ac → epic_acildi · tartis → tartisma_basladi · karar → karar_verildi · gelistir → gelistirmeye_gecildi
//   plan-onay → plan_onaylandi (veri.storyler = yazılan story numaraları) · figma → figma_eklendi
// Olay günlüğü yoksa komut önce `ilklendir` yapar; göç Epic durumunu (PLAN `- Durum:` / epicDurum) ve
// biten story'leri ([x]) taşır, böylece izdüşüm PLAN.md'yi bozmaz: PLAN.md çıktısı eskisiyle bayt bayt aynıdır
// (izdüşüm `- Durum:` satırı olmayan Epic'e satır eklemez).
import assert from 'node:assert/strict';
import { KOK, depo, commit, git, kos, oku, join, writeFileSync, existsSync } from './yardim.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';
import { planStoryleri, planiUygula } from '../mdk-plan-onay.mjs';

const BETIK = join(KOK, 'mdk-epic.mjs');

const PLAN = `# PLAN

Görev kod: opencode/x

## Epic 1 — Eski bitmiş
- [x] 10. Bitmiş story
  - Kapı: \`node -e "0"\`

## Epic 2 — Geliştirmede
- Durum: gelistirme

- [x] 20. Biten story
  - Kapı: \`node -e "0"\`
- [ ] 21. Açık story
  - Kapı: \`node -e "0"\`

## Epic 3 — Tasarımda
- Durum: tasarim
- Tartışma: epic/3
- Onay: evet

## Epic 4 — Analizde
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;

const HAZIR = '# iş\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n';

// tartis için sahte tartışma betiği: tartisma.json'u "bitti" yazar
const SAHTE_TARTIS = `import { mkdirSync, writeFileSync } from 'node:fs';
const no = process.argv[2];
mkdirSync('epic/' + no, { recursive: true });
writeFileSync('epic/' + no + '/tartisma.json', JSON.stringify({ durum: 'bitti' }) + '\\n');
`;

const PLAN_GIRDI = `# Plan

## Story taslağı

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

function kur(plan = PLAN, ek = {}) {
  const R = depo({ 'PLAN.md': plan, 'epic/3/is.md': HAZIR, 'epic/3/tartisma.json': '{"durum":"bitti"}\n', ...ek });
  commit(R, 'ilk');
  return R;
}
const olaylar = (R) => olaylariOku(R).olaylar;
const durum = (R) => indirge(olaylar(R));
const konu = (R) => git(R, 'log', '-1', '--format=%s').stdout.trim();
const bas = (R) => git(R, 'rev-parse', 'HEAD').stdout.trim();
const temiz = (R) => git(R, 'status', '--porcelain').stdout.trim();
const sonCommitDosyalari = (R) => git(R, 'show', '--name-only', '--format=', 'HEAD').stdout.trim().split('\n').filter(Boolean);
const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);
const tureGore = (R, tur, no) => olaylar(R).filter((o) => o.tur === tur && Number(o.veri?.no) === no);

// Senaryo 1: `ac` → "Epic açıldı" olayı "epic N: ac" konulu aynı commit'te; ağaç temiz.
{
  const R = kur();
  const r = kos(BETIK, ['ac', 'Yeni iş', join(R, 'epic', '3', 'is.md')], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 1: ac çıkış 0 olmalı\n' + r.cikti);
  assert.equal(r.cikti.trim().split('\n').pop(), '5', 'Senaryo 1: yeni Epic numarası 5 basılmalı');
  assert.equal(konu(R), 'epic 5: ac', 'Senaryo 1: commit konusu "epic 5: ac" kalmalı');
  assert.equal(tureGore(R, 'epic_acildi', 5).length, 1, 'Senaryo 1: Epic 5 için tek epic_acildi olayı yazılmalı');
  const dosyalar = sonCommitDosyalari(R);
  assert.ok(dosyalar.includes('.mdk/olaylar.jsonl'), 'Senaryo 1: olay günlüğü ac commit\'inde olmalı: ' + dosyalar.join(', '));
  assert.ok(dosyalar.includes('PLAN.md'), 'Senaryo 1: PLAN.md ac commit\'inde olmalı');
  assert.equal(temiz(R), '', 'Senaryo 1: çalışma ağacı temiz kalmalı');
  assert.equal(kayit(durum(R).epicler, 5)?.durum, 'analiz', 'Senaryo 1: Epic 5 analiz durumunda olmalı');
}

// Senaryo 4: olay günlüğü yok → önce ilklendir kendiliğinden; göç durumları taşır, PLAN.md bozulmaz.
{
  const R = kur();
  assert.ok(!existsSync(join(R, '.mdk', 'olaylar.jsonl')), 'Senaryo 4: başlangıçta günlük yok');
  const r = kos(BETIK, ['figma', '4', 'https://www.figma.com/file/abc/x'], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 4: figma çıkış 0 olmalı\n' + r.cikti);
  const goc = olaylar(R).filter((o) => o.aktor === 'goc');
  for (const no of [1, 2, 3, 4]) {
    assert.ok(goc.some((o) => o.tur === 'epic_acildi' && Number(o.veri?.no) === no), `Senaryo 4: Epic ${no} göç olayı olmalı`);
  }
  const d = durum(R);
  assert.equal(kayit(d.epicler, 1)?.durum, 'tamamlandi', 'Senaryo 4: tüm story\'leri bitmiş Epic 1 tamamlandi olmalı');
  assert.equal(kayit(d.epicler, 2)?.durum, 'gelistirme', 'Senaryo 4: Epic 2 gelistirme olarak göç etmeli');
  assert.equal(kayit(d.epicler, 3)?.durum, 'tasarim', 'Senaryo 4: Epic 3 tasarim olarak göç etmeli');
  assert.equal(kayit(d.epicler, 4)?.durum, 'analiz', 'Senaryo 4: Epic 4 analiz kalmalı');
  assert.equal(kayit(d.storyler, 20)?.durum, 'gecti', 'Senaryo 4: [x] story 20 geçti sayılmalı');
  assert.equal(kayit(d.storyler, 21)?.durum, 'bekliyor', 'Senaryo 4: [ ] story 21 bekliyor kalmalı');
  // PLAN.md'de yalnız Figma satırı eklenmiş olmalı; başka hiçbir bayt değişmez
  const beklenen = PLAN.replace('## Epic 4 — Analizde\n- Durum: analiz\n', '## Epic 4 — Analizde\n- Durum: analiz\n- Figma: https://www.figma.com/file/abc/x\n');
  assert.equal(oku(join(R, 'PLAN.md')), beklenen, 'Senaryo 4: PLAN.md yalnız Figma satırı kadar değişmeli');
  assert.equal(konu(R), 'epic 4: figma', 'Senaryo 4: commit konusu "epic 4: figma" kalmalı');
  assert.equal(tureGore(R, 'figma_eklendi', 4).length, 1, 'Senaryo 4: figma_eklendi olayı yazılmalı');
  assert.ok(sonCommitDosyalari(R).includes('.mdk/olaylar.jsonl'), 'Senaryo 4: günlük figma commit\'inde olmalı');
  assert.equal(temiz(R), '', 'Senaryo 4: çalışma ağacı temiz kalmalı');
}

// Senaryo 2: tartis, karar, plan-onay, gelistir → her biri kendi olayını yazar, konu ve PLAN.md eskisiyle aynı.
{
  const R = kur();
  const sahte = join(R, '..', 'sahte-tartis.mjs');
  writeFileSync(sahte, SAHTE_TARTIS);

  // tartis 4
  let r = kos(BETIK, ['tartis', '4'], { cwd: R, env: { MDK_EPIC_TARTIS: sahte } });
  assert.equal(r.kod, 0, 'Senaryo 2: tartis çıkış 0 olmalı\n' + r.cikti);
  assert.equal(konu(R), 'epic 4: tartis', 'Senaryo 2: tartis konusu korunmalı');
  assert.equal(tureGore(R, 'tartisma_basladi', 4).length, 1, 'Senaryo 2: tartisma_basladi olayı yazılmalı');
  let beklenen = PLAN.replace('## Epic 4 — Analizde\n- Durum: analiz\n', '## Epic 4 — Analizde\n- Durum: analiz\n- Tartışma: epic/4\n');
  assert.equal(oku(join(R, 'PLAN.md')), beklenen, 'Senaryo 2: tartis sonrası PLAN.md eskisiyle aynı olmalı');
  assert.equal(temiz(R), '', 'Senaryo 2: tartis sonrası ağaç temiz olmalı');

  // karar 4 onay
  r = kos(BETIK, ['karar', '4', 'onay'], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 2: karar çıkış 0 olmalı\n' + r.cikti);
  assert.equal(konu(R), 'epic 4: karar', 'Senaryo 2: karar konusu korunmalı');
  assert.equal(tureGore(R, 'karar_verildi', 4).length, 1, 'Senaryo 2: karar_verildi olayı yazılmalı');
  beklenen = PLAN.replace('## Epic 4 — Analizde\n- Durum: analiz\n', '## Epic 4 — Analizde\n- Durum: tasarim\n- Tartışma: epic/4\n- Onay: evet\n');
  assert.equal(oku(join(R, 'PLAN.md')), beklenen, 'Senaryo 2: karar sonrası PLAN.md eskisiyle aynı olmalı');
  assert.equal(kayit(durum(R).epicler, 4)?.durum, 'tasarim', 'Senaryo 2: karar sonrası Epic 4 tasarim olmalı');
  assert.equal(temiz(R), '', 'Senaryo 2: karar sonrası ağaç temiz olmalı');

  // plan-onay 3
  const girdi = join(R, '..', 'plan-girdi.md');
  writeFileSync(girdi, PLAN_GIRDI);
  const once = oku(join(R, 'PLAN.md'));
  r = kos(BETIK, ['plan-onay', '3', girdi], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 2: plan-onay çıkış 0 olmalı\n' + r.cikti);
  assert.equal(konu(R), 'epic 3: plan onayı', 'Senaryo 2: plan-onay konusu korunmalı');
  assert.equal(tureGore(R, 'plan_onaylandi', 3).length, 1, 'Senaryo 2: plan_onaylandi olayı yazılmalı');
  beklenen = planiUygula(once, '3', planStoryleri(PLAN_GIRDI)).replace('## Epic 3 — Tasarımda\n- Durum: tasarim\n', '## Epic 3 — Tasarımda\n- Durum: gelistirme\n');
  assert.equal(oku(join(R, 'PLAN.md')), beklenen, 'Senaryo 2: plan-onay sonrası PLAN.md eskisiyle aynı olmalı');
  const d = durum(R);
  assert.equal(kayit(d.epicler, 3)?.durum, 'gelistirme', 'Senaryo 2: plan-onay sonrası Epic 3 gelistirme olmalı');
  assert.equal(kayit(d.storyler, 30)?.durum, 'bekliyor', 'Senaryo 2: onaylanan story 30 durumda bekliyor olarak görünmeli');
  assert.equal(temiz(R), '', 'Senaryo 2: plan-onay sonrası ağaç temiz olmalı');
}

// Senaryo 2b: gelistir → gelistirmeye_gecildi olayı, konu "epic N: gelistir", PLAN.md eskisiyle aynı.
{
  const plan = PLAN.replace('## Epic 4 — Analizde\n- Durum: analiz\n', '## Epic 4 — Analizde\n- Durum: analiz\n\n- [ ] 40. Dördün story\n  - Kapı: `node -e "0"`\n');
  const R = kur(plan, { 'epic/4/is.md': HAZIR });
  const r = kos(BETIK, ['gelistir', '4'], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 2b: gelistir çıkış 0 olmalı\n' + r.cikti);
  assert.equal(konu(R), 'epic 4: gelistir', 'Senaryo 2b: gelistir konusu korunmalı');
  assert.equal(tureGore(R, 'gelistirmeye_gecildi', 4).length, 1, 'Senaryo 2b: gelistirmeye_gecildi olayı yazılmalı');
  assert.equal(oku(join(R, 'PLAN.md')), plan.replace('## Epic 4 — Analizde\n- Durum: analiz\n', '## Epic 4 — Analizde\n- Durum: gelistirme\n'), 'Senaryo 2b: PLAN.md eskisiyle aynı olmalı');
  assert.equal(kayit(durum(R).epicler, 4)?.durum, 'gelistirme', 'Senaryo 2b: Epic 4 gelistirme olmalı');
  assert.equal(temiz(R), '', 'Senaryo 2b: ağaç temiz olmalı');
}

// Senaryo 3: geçersiz sıra → reddedilir; PLAN.md, olay günlüğü ve HEAD değişmez.
{
  const R = kur();
  // günlüğü önce bir geçerli komutla oluştur
  assert.equal(kos(BETIK, ['figma', '4', 'https://www.figma.com/file/abc/x'], { cwd: R }).kod, 0, 'Senaryo 3: hazırlık figma geçmeli');
  const planOnce = oku(join(R, 'PLAN.md'));
  const gunlukOnce = oku(join(R, '.mdk', 'olaylar.jsonl'));
  const basOnce = bas(R);
  // story'si olmayan analizdeki Epic'e gelistir
  let r = kos(BETIK, ['gelistir', '4'], { cwd: R });
  assert.notEqual(r.kod, 0, 'Senaryo 3: story\'siz Epic\'e gelistir reddedilmeli');
  // gelistirmedeki Epic'e tartis
  r = kos(BETIK, ['tartis', '2'], { cwd: R, env: { MDK_EPIC_TARTIS: join(R, 'yok.mjs') } });
  assert.notEqual(r.kod, 0, 'Senaryo 3: gelistirmedeki Epic\'e tartis reddedilmeli');
  // tasarimdaki Epic'e yeniden karar (tasarim → tasarim izinli değil)
  r = kos(BETIK, ['karar', '3', 'onay'], { cwd: R });
  assert.notEqual(r.kod, 0, 'Senaryo 3: zaten tasarimdaki Epic\'e karar motor tarafından reddedilmeli\n' + r.cikti);
  assert.equal(oku(join(R, 'PLAN.md')), planOnce, 'Senaryo 3: PLAN.md değişmemeli');
  assert.equal(oku(join(R, '.mdk', 'olaylar.jsonl')), gunlukOnce, 'Senaryo 3: olay günlüğü değişmemeli');
  assert.equal(bas(R), basOnce, 'Senaryo 3: yeni commit atılmamalı');
  assert.equal(temiz(R), '', 'Senaryo 3: ağaç temiz kalmalı');
}

console.log('epic-motor ok');
