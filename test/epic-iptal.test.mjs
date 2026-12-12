// Kapı: PLAN adım 358 — Epic iptali çekirdeği: mdk-iptal.mjs, CLI, arşiv, koruma.
// epicIptal(kok, no): bitmemiş story'leri iptal eder, bloklarını PLAN'dan silip
// epic/<no>/iptal/storyler.md'ye taşır, `- Durum: iptal` yazar; hepsi tek commit'te.
// Koşan story ya da zaten iptal/tamamlanmış Epic reddedilir; arşiv iptal bölümünü taşır;
// mdk-koruma planlayıcının `mdk-epic.mjs iptal` komutunu reddeder.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { KOK, commit, depo, gecici, git, join, oku, temizEnv } from './yardim.mjs';
import { epicIptal } from '../mdk-iptal.mjs';
import { ilklendir, uygula } from '../mdk-motor.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';
import { arsivUygula } from '../mdk-arsiv.mjs';
import { adimBlogu } from '../mdk-ortak.mjs';

process.env.MDK_INCELE_OTO = '0';

let sira = 0;
const olay = (tur, no, varlik = 'story', veri = {}) => ({
  tur,
  varlik,
  veri: { no, ...veri },
  aktor: 'kod',
  anahtar: `test:${tur}:${no}:${++sira}`,
});
// Epic/story kaydı nesne (no ile anahtarlı) ya da dizi olabilir; ikisini de okur.
const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);

// Epic iptalini dener: fırlatan ya da {ok:false, neden} dönen motor aynı kabul edilir.
async function iptalDene(R, no) {
  try {
    const sonuc = await epicIptal(R, no);
    if (sonuc && sonuc.ok === false) return { ok: false, neden: sonuc.neden || 'motor reddetti' };
    return { ok: true, neden: '' };
  } catch (hata) {
    return { ok: false, neden: String(hata?.message || hata) };
  }
}

// Reddin ardından dosya, olay ve commit'in değişmediğini doğrular.
function anlik(R) {
  return {
    head: git(R, 'rev-parse', 'HEAD').stdout.trim(),
    plan: oku(join(R, 'PLAN.md')),
    olaylar: oku(join(R, '.mdk', 'olaylar.jsonl')),
    durum: git(R, 'status', '--porcelain').stdout.trim(),
  };
}
function degismedi(R, once, etiket) {
  assert.equal(git(R, 'rev-parse', 'HEAD').stdout.trim(), once.head, `${etiket}: yeni commit olmamalı`);
  assert.equal(oku(join(R, 'PLAN.md')), once.plan, `${etiket}: PLAN.md değişmemeli`);
  assert.equal(oku(join(R, '.mdk', 'olaylar.jsonl')), once.olaylar, `${etiket}: olay günlüğü değişmemeli`);
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), once.durum, `${etiket}: çalışma ağacı değişmemeli`);
}

// Senaryo 1: story'leri birlesti ve bekliyor olan Epic iptal edilir; tek commit, doğru olay sırası,
// PLAN'da yalnız biten story, `- Durum: iptal` ve silinen bloklar kayıt dosyasında.
{
  const PLAN = `# PLAN

## Epic 5 — İptal denemesi
- Durum: gelistirme

- [ ] 50. Birlesti olacak
  - Kapı: \`node -e "0"\`
- [ ] 51. Bekleyen bir
  - Kapı: \`node -e "0"\`
- [ ] 52. Bekleyen iki
  - Kapı: \`node -e "0"\`
`;
  const R = depo({ 'PLAN.md': PLAN });
  commit(R, 'ilk');
  await ilklendir(R);
  await uygula(R, olay('story_basladi', 50));
  await uygula(R, olay('story_birlesti', 50));

  const planOnce = oku(join(R, 'PLAN.md'));
  assert.match(planOnce, /- \[x\] 50\./, 'Senaryo 1: kurulum: story 50 birlesti ([x]) olmalı');
  assert.match(planOnce, /- \[ \] 51\./, 'Senaryo 1: kurulum: story 51 bekliyor ([ ]) olmalı');
  assert.match(planOnce, /- \[ \] 52\./, 'Senaryo 1: kurulum: story 52 bekliyor ([ ]) olmalı');
  const blok51 = adimBlogu(planOnce, 51);
  const blok52 = adimBlogu(planOnce, 52);
  const onceHead = git(R, 'rev-parse', 'HEAD').stdout.trim();
  const onceSeq = Math.max(0, ...olaylariOku(R).olaylar.map((o) => o.seq));

  const sonuc = await iptalDene(R, 5);
  assert.ok(sonuc.ok, 'Senaryo 1: epicIptal başarılı olmalı: ' + sonuc.neden);

  assert.equal(git(R, 'rev-list', '--count', `${onceHead}..HEAD`).stdout.trim(), '1', 'Senaryo 1: tam olarak tek commit oluşmalı');
  const dosyalar = git(R, 'show', '--name-only', '--format=', 'HEAD').stdout.trim().split('\n');
  for (const f of ['PLAN.md', '.mdk/olaylar.jsonl', 'epic/5/iptal/storyler.md']) {
    assert.ok(dosyalar.includes(f), `Senaryo 1: ${f} aynı commit'te olmalı: ${dosyalar.join(', ')}`);
  }
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 1: çalışma ağacı temiz kalmalı');

  const yeni = olaylariOku(R).olaylar.filter((o) => o.seq > onceSeq);
  const iptalOlaylari = yeni.filter((o) => o.tur === 'story_iptal_edildi' || o.tur === 'epic_iptal_edildi');
  const storyNolar = iptalOlaylari.filter((o) => o.tur === 'story_iptal_edildi').map((o) => Number(o.veri.no)).sort((a, b) => a - b);
  assert.deepEqual(storyNolar, [51, 52], 'Senaryo 1: yalnız bekleyen her story için story_iptal_edildi yazılmalı');
  const epicIdx = iptalOlaylari.findIndex((o) => o.tur === 'epic_iptal_edildi');
  assert.ok(epicIdx >= 0, 'Senaryo 1: epic_iptal_edildi olayı yazılmalı');
  assert.equal(epicIdx, iptalOlaylari.length - 1, 'Senaryo 1: epic_iptal_edildi, story olaylarından sonra gelmeli');
  assert.equal(Number(iptalOlaylari[epicIdx].veri.no), 5, 'Senaryo 1: epic_iptal_edildi doğru Epic için olmalı');

  const d = indirge(olaylariOku(R).olaylar);
  assert.equal(kayit(d.epicler, 5)?.durum, 'iptal', 'Senaryo 1: Epic iptal durumuna geçmeli');
  assert.equal(kayit(d.storyler, 50)?.durum, 'birlesti', 'Senaryo 1: biten story birlesti kalmalı');
  assert.equal(kayit(d.storyler, 51)?.durum, 'iptal', 'Senaryo 1: bekleyen story 51 iptal olmalı');
  assert.equal(kayit(d.storyler, 52)?.durum, 'iptal', 'Senaryo 1: bekleyen story 52 iptal olmalı');

  const planSonra = oku(join(R, 'PLAN.md'));
  assert.match(planSonra, /## Epic 5[^\n]*\n- Durum: iptal/, "Senaryo 1: bölümde `- Durum: iptal` yazmalı");
  assert.match(planSonra, /- \[x\] 50\./, 'Senaryo 1: biten story bloğu PLAN\'da kalmalı');
  assert.ok(adimBlogu(planSonra, 50), 'Senaryo 1: biten story bloğu PLAN\'da bulunmalı');
  assert.equal(adimBlogu(planSonra, 51), '', 'Senaryo 1: iptal edilen story 51 bloğu PLAN\'dan silinmeli');
  assert.equal(adimBlogu(planSonra, 52), '', 'Senaryo 1: iptal edilen story 52 bloğu PLAN\'dan silinmeli');

  const kayitYolu = join(R, 'epic/5/iptal/storyler.md');
  assert.ok(existsSync(kayitYolu), 'Senaryo 1: epic/5/iptal/storyler.md yazılmalı');
  const kayitMetni = oku(kayitYolu);
  assert.ok(kayitMetni.includes(blok51), 'Senaryo 1: kayıt dosyası silinen story 51 bloğunu içermeli');
  assert.ok(kayitMetni.includes(blok52), 'Senaryo 1: kayıt dosyası silinen story 52 bloğunu içermeli');
}

// Senaryo 2: story'si kosuyor olan Epic reddedilir; "önce koşuyu durdur" ve hiçbir dosya değişmez.
{
  const PLAN = `# PLAN

## Epic 6 — Koşan story
- Durum: gelistirme

- [ ] 60. Koşan story
  - Kapı: \`node -e "0"\`
- [ ] 61. Bekleyen story
  - Kapı: \`node -e "0"\`
`;
  const R = depo({ 'PLAN.md': PLAN });
  commit(R, 'ilk');
  await ilklendir(R);
  await uygula(R, olay('story_basladi', 60));
  const d0 = indirge(olaylariOku(R).olaylar);
  assert.equal(kayit(d0.storyler, 60)?.durum, 'kosuyor', 'Senaryo 2: kurulum: story 60 kosuyor olmalı');

  const once = anlik(R);
  const sonuc = await iptalDene(R, 6);
  assert.equal(sonuc.ok, false, 'Senaryo 2: koşan story varken epicIptal reddedilmeli');
  assert.match(sonuc.neden, /önce koşuyu durdur/, 'Senaryo 2: ret nedeni "önce koşuyu durdur" olmalı: ' + sonuc.neden);
  degismedi(R, once, 'Senaryo 2');
  assert.ok(!existsSync(join(R, 'epic/6/iptal')), 'Senaryo 2: iptal kaydı dizini oluşmamalı');
}

// Senaryo 3: zaten iptal edilmiş Epic reddedilir; hiçbir dosya ya da olay değişmez.
{
  const PLAN = `# PLAN

## Epic 7 — İptal edilmiş
- Durum: gelistirme

- [ ] 70. Bekleyen
  - Kapı: \`node -e "0"\`
`;
  const R = depo({ 'PLAN.md': PLAN });
  commit(R, 'ilk');
  await ilklendir(R);
  await uygula(R, olay('epic_iptal_edildi', 7, 'epic'));
  const d0 = indirge(olaylariOku(R).olaylar);
  assert.equal(kayit(d0.epicler, 7)?.durum, 'iptal', 'Senaryo 3: kurulum: Epic 7 iptal olmalı');

  const once = anlik(R);
  const sonuc = await iptalDene(R, 7);
  assert.equal(sonuc.ok, false, 'Senaryo 3: iptal Epic yeniden iptal edilememeli');
  degismedi(R, once, 'Senaryo 3 (iptal)');
  assert.ok(!existsSync(join(R, 'epic/7/iptal')), 'Senaryo 3: iptal kaydı dizini oluşmamalı');
}

// Senaryo 3: zaten tamamlanmış Epic reddedilir; hiçbir dosya ya da olay değişmez.
{
  const PLAN = `# PLAN

## Epic 8 — Tamamlanmış
- Durum: gelistirme

- [x] 80. Biten
  - Kapı: \`node -e "0"\`
`;
  const R = depo({ 'PLAN.md': PLAN });
  commit(R, 'ilk');
  await ilklendir(R);
  commit(R, 'goc');
  const d0 = indirge(olaylariOku(R).olaylar);
  assert.equal(kayit(d0.epicler, 8)?.durum, 'tamamlandi', 'Senaryo 3: kurulum: Epic 8 tamamlandi olmalı');

  const once = anlik(R);
  const sonuc = await iptalDene(R, 8);
  assert.equal(sonuc.ok, false, 'Senaryo 3: tamamlanmış Epic iptal edilememeli');
  degismedi(R, once, 'Senaryo 3 (tamamlandi)');
  assert.ok(!existsSync(join(R, 'epic/8/iptal')), 'Senaryo 3: iptal kaydı dizini oluşmamalı');
}

// Senaryo 4: `- Durum: iptal` olan story'siz Epic bölümü arşivde PLAN-gecmis.md'ye taşınır.
{
  const PLAN = `# PLAN

## Epic 9 — İptal edilmiş
- Durum: iptal

## Epic 10 — Açık
- Durum: gelistirme

- [ ] 100. Açık story
  - Kapı: \`node -e "0"\`
`;
  const R = depo({ 'PLAN.md': PLAN });
  commit(R, 'ilk');
  const sonuc = arsivUygula(R, { tut: 2 });
  assert.equal(sonuc.kod, 0, 'Senaryo 4: arşiv çıkışı 0 olmalı');
  assert.equal(sonuc.tasinan, 1, 'Senaryo 4: story\'siz iptal Epic taşınmalı');

  const plan = oku(join(R, 'PLAN.md'));
  const gecmis = oku(join(R, 'PLAN-gecmis.md'));
  assert.ok(!plan.includes('## Epic 9'), 'Senaryo 4: iptal Epic bölümü PLAN.md\'den çıkmalı');
  assert.match(gecmis, /## Epic 9[^\n]*\n[\s\S]*?- Durum: iptal/, 'Senaryo 4: bölüm `- Durum: iptal` ile PLAN-gecmis.md\'ye taşınmalı');
  assert.match(plan, /## Epic 10/, 'Senaryo 4: açık Epic PLAN.md\'de kalmalı');
}

// Senaryo 5: planlayıcı `node mdk-epic.mjs iptal 3` çalıştırmak ister; mdk-koruma reddeder.
{
  const R = gecici('epic-iptal-koruma-');
  const kanca = (command) => spawnSync(process.execPath, [join(KOK, 'mdk-koruma.mjs')], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', cwd: R, tool_name: 'Bash', tool_input: { command } }),
    encoding: 'utf8',
    env: temizEnv({ MDK_KORUMA: '1' }),
  });
  const red = kanca('node mdk-epic.mjs iptal 3');
  assert.equal(red.status, 2, `Senaryo 5: iptal komutu reddedilmeli\n${red.stderr}`);
  assert.ok(red.stderr.trim(), 'Senaryo 5: ret nedeni stderr\'de yazılmalı');
  const izin = kanca('node mdk-epic.mjs durum');
  assert.equal(izin.status, 0, `Senaryo 5: denetim komutu serbest kalmalı\n${izin.stderr}`);
}

console.log('epic-iptal ok');
