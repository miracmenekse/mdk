// Kapı: PLAN adım 342 — PLAN.md tamamen olaylardan üretilir.
// Göç (ilklendir) her PLAN bloğunun ham metnini (plan_bolumu) ve sırasını (plan_sirasi) yazar; planUret(indirge(...))
// PLAN.md'yi bayt bayt verir. Motor olayın sahibi olduğu ve izdüşümün değiştirdiği blokları emer; elle düzenleme
// emilmez, bekçi "elle düzenleme" farkı verir, --duzelt olaylardaki hâle döndürür.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KOK, commit, depo, git, join, kos, oku, writeFileSync } from './yardim.mjs';
import { ilklendir, storySonucu } from '../mdk-motor.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';
import { planBloklari, planUret } from '../mdk-izdusum.mjs';
import { denetle } from '../mdk-bekci.mjs';

const uret = (R) => planUret(indirge(olaylariOku(R).olaylar));
const temiz = (R, etiket) => assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', `${etiket}: ağaç temiz`);

// Senaryo 1: göç edilmiş proje (gerçek PLAN.md'nin kopyası) → olaylardan üretilen PLAN.md bayt bayt aynı;
// Epic dışı bölümler yerinde ve aynı sırada.
{
  const gercek = readFileSync(join(KOK, 'PLAN.md'), 'utf8');
  const R = depo({ 'PLAN.md': gercek });
  commit(R, 'ilk');
  await ilklendir(R);
  const u = uret(R);
  assert.ok(u !== null, 'Senaryo 1: blok kaydı olmalı');
  assert.equal(u, gercek, 'Senaryo 1: gidiş-dönüş bayt bayt aynı');
  const sira = (m) => planBloklari(m).map((b) => b.kimlik).filter((k) => k === 'bas' || k.startsWith('bolum:'));
  assert.deepEqual(sira(u), sira(gercek), 'Senaryo 1: Epic dışı bölümler aynı sırada');
  for (const ad of ['Süreç', 'Karar notu', 'Sonraki iyileştirmeler']) assert.ok(sira(u).some((k) => k.startsWith(`bolum:${ad}`)), `Senaryo 1: ${ad} bölümü`);
  const once = olaylariOku(R).olaylar.length;
  await ilklendir(R);
  assert.equal(olaylariOku(R).olaylar.length, once, 'Senaryo 1: ikinci göç hiçbir şey eklemez');
  assert.deepEqual(denetle(R).farklar.filter((f) => /elle düzenleme/.test(f)), [], 'Senaryo 1: bekçi farkı yok');
}

// Küçük proje: üç Epic; arşivlenme ve story geçişi sonrası üretim diskle aynı kalır.
const PLAN = `Yürütücü: opencode
Kabul onayı: zorunlu

## Epic 3 — Eski
- Durum: gelistirme

- [x] 1. Bir
  - Kapı: \`node -e "0"\`

## Epic 4 — Orta
- Durum: gelistirme

- [x] 2. İki
  - Kapı: \`node -e "0"\`

## Epic 8 — Yeni
- Durum: gelistirme

- [ ] 5. Beş
  - Kapı: \`node -e "0"\`

## Epic 9 — Plan bekleyen
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;
function kur() {
  const R = depo({ 'PLAN.md': PLAN, 'epic/9/is.md': '# iş\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n' });
  commit(R, 'ilk');
  return R;
}

// Senaryo 1 (arşiv): göçten sonra story geçer, Epic tamamlanır ve eski Epic arşive taşınır → üretim diskle aynı.
{
  const R = kur();
  await ilklendir(R);
  git(R, 'add', '-A'); git(R, 'commit', '-qm', 'göç');
  const s = await storySonucu(R, 5, ['story_basladi', 'story_gecti'], { mesaj: 'adım 5: Beş (m, deneme 1)' });
  assert.ok(s.ok, 'Senaryo 1 (arşiv): motor ok ' + JSON.stringify(s));
  const disk = oku(join(R, 'PLAN.md'));
  assert.doesNotMatch(disk, /## Epic 3/, 'Senaryo 1 (arşiv): Epic 3 arşivlendi');
  assert.match(disk, /^- \[x\] 5\./m, 'Senaryo 1 (arşiv): [x]');
  assert.equal(uret(R), disk, 'Senaryo 1 (arşiv): üretilen PLAN diskle aynı');
  temiz(R, 'Senaryo 1 (arşiv)');
}

// Senaryo 2: PLAN.md elle değiştirildi → bekçi "elle düzenleme" farkı; --duzelt olaylardaki hâle döndürür.
{
  const R = kur();
  await ilklendir(R);
  git(R, 'add', '-A'); git(R, 'commit', '-qm', 'göç');
  const asil = oku(join(R, 'PLAN.md'));
  writeFileSync(join(R, 'PLAN.md'), asil.replace('- bir madde', '- bir madde\n- elle eklenen madde'));
  git(R, 'commit', '-qam', 'elle');
  const f = denetle(R).farklar;
  assert.ok(f.some((x) => /elle düzenleme/.test(x) && /Sonraki iyileştirmeler/.test(x)), 'Senaryo 2: elle düzenleme farkı: ' + JSON.stringify(f));
  // başka bir komut (story geçişi) elle düzenlemeyi emmez
  await storySonucu(R, 5, ['story_basladi'], { mesaj: 'adım 5: başladı' });
  assert.ok(denetle(R).farklar.some((x) => /elle düzenleme/.test(x)), 'Senaryo 2: ilgisiz komut elle düzenlemeyi emmemeli');
  const r = kos(join(KOK, 'mdk-bekci.mjs'), ['--duzelt'], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 2: --duzelt sonrası bulgu kalmamalı\n' + r.cikti);
  assert.doesNotMatch(oku(join(R, 'PLAN.md')), /elle eklenen/, 'Senaryo 2: olaylardaki hâle dönmeli');
  assert.equal(uret(R), oku(join(R, 'PLAN.md')), 'Senaryo 2: üretim = disk');
  temiz(R, 'Senaryo 2');
}

// Senaryo 3: yeni story'ler onaylandı → PLAN.md üretilir, story metni olaydaki metinle aynı.
{
  const R = kur();
  await ilklendir(R);
  git(R, 'add', '-A'); git(R, 'commit', '-qm', 'göç');
  const story = '- [ ] 20. Yeni story\n  - Kabul: Verilen a, olunca b, beklenen c\n  - Ne: `x.mjs` yazılır\n  - Kapı: `node test/x.test.mjs`';
  const plan = `# Plan\n\n## Story'ler\n\n${story}\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n`;
  const dosya = join(R, '..', 'plan-girdi.md');
  writeFileSync(dosya, plan);
  const r = kos(join(KOK, 'mdk-epic.mjs'), ['plan-onay', '9', dosya], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 3: plan-onay\n' + r.cikti);
  const disk = oku(join(R, 'PLAN.md'));
  const blok = planBloklari(disk).find((b) => b.kimlik === 'story:20');
  assert.ok(blok, 'Senaryo 3: story 20 PLAN\'da');
  const olay = olaylariOku(R).olaylar.filter((o) => o.tur === 'plan_bolumu' && o.veri?.kimlik === 'story:20').at(-1);
  assert.ok(olay, 'Senaryo 3: story 20 için plan_bolumu olayı');
  assert.equal(olay.veri.metin, blok.metin, 'Senaryo 3: olaydaki metin = PLAN\'daki story bloğu');
  assert.match(olay.veri.metin, /Yeni story/, 'Senaryo 3: story metni');
  assert.equal(uret(R), disk, 'Senaryo 3: üretilen PLAN diskle aynı');
  temiz(R, 'Senaryo 3');
}

console.log('plan-uret ok');
