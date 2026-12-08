// Kapı: PLAN adım 322 — tek yazıcı ve göç: motor bugünkü PLAN ve panodan başlar.
// mdk-motor.mjs içe aktarılır; ilklendir/uygula davranışı gerçek geçici projelerde çalıştırılarak sınanır.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { depo, commit, git, kos, KOK } from './yardim.mjs';
import { uygula } from '../mdk-motor.mjs';
import { olayEkle, olaylariOku } from '../mdk-olay.mjs';

const MOTOR = join(KOK, 'mdk-motor.mjs');
const gunluk = (kok) => join(kok, '.mdk', 'olaylar.jsonl');
const olaylar = (kok) => olaylariOku(kok).olaylar;
const bas = (R) => git(R, 'rev-parse', 'HEAD').stdout.trim();
const olay = (tur, varlik, veri, anahtar) => ({ tur, varlik, veri, aktor: 'insan', anahtar });

// Geçerli bir geçiş kurmak için Epic'i (ve story'sini) açar ve commit eder; story numarasını döner.
async function tohumla(R, no = 7, story = 320) {
  await olayEkle(R, { tur: 'epic_acildi', varlik: 'epic', veri: { no, storyler: [story], pano: 2 }, aktor: 'goc', anahtar: `goc:epic:${no}` });
  commit(R, `tohum ${no}`);
  return story;
}

// Senaryo 1: olay günlüğü olmayan bugünkü proje → ilklendir; PLAN.md, arşiv ve panodaki
// her Epic/story/pano maddesi "göç" olayı olur; ikinci çalıştırma hiçbir şey eklemez.
{
  const PLAN = `# PLAN

## Epic 7001 — Birinci
- Durum: gelistirme
- [ ] 32001. Birinci story
  - Kabul: birinci
  - Kapı: node test/a.test.mjs
- [ ] 32002. İkinci story
  - Kabul: ikinci
  - Kapı: node test/b.test.mjs

## Epic 7002 — İkinci
- [ ] 32003. Üçüncü story
  - Kabul: üçüncü
  - Kapı: node test/c.test.mjs
`;
  const ARSIV = `# PLAN geçmişi (test)

## Epic 7003 — Eski
- [x] 31000. Eski story
`;
  const PANO = [
    { id: 50001, baslik: 'Pano bir', not: '', durum: 'bekliyor', epic: 7001, ts: '2026-01-01T00:00:00.000Z' },
    { id: 50002, baslik: 'Pano iki', not: '', durum: 'bitti', epic: 7002, ts: '2026-01-02T00:00:00.000Z' },
  ];
  const R = depo({
    'PLAN.md': PLAN,
    'PLAN-gecmis.md': ARSIV,
    'yapilacaklar.json': JSON.stringify(PANO, null, 2),
  });
  commit(R, 'bugünkü proje');

  const r = kos(MOTOR, ['ilklendir'], { cwd: R });
  assert.equal(r.kod, 0, `ilklendir çıkış 0 olmalı: ${r.cikti}`);
  // 325'ten beri göç durum taşıyan olaylar da yazar (karar_verildi, story_gecti…); yapı olayları sayılır
  const goc = olaylar(R).filter((e) => e.aktor === 'goc' && ['epic_acildi', 'story_acildi', 'pano_eklendi'].includes(e.tur));
  assert.equal(goc.length, 9, `3 Epic + 4 story + 2 pano = 9 göç olayı olmalı, gelen: ${goc.length}`);
  assert.ok(goc.every((e) => typeof e.anahtar === 'string' && e.anahtar.startsWith('goc:')), 'göç olayı anahtarları goc: ile başlamalı');
  assert.equal(new Set(goc.map((e) => e.anahtar)).size, 9, 'her varlık için anahtar tekil olmalı');
  const metin = goc.map((e) => JSON.stringify(e)).join('\n');
  for (const n of [7001, 7002, 7003, 32001, 32002, 32003, 31000, 50001, 50002]) {
    assert.match(metin, new RegExp(`\\b${n}\\b`), `göç olaylarında ${n} numaralı varlık yer almalı`);
  }
  const once = readFileSync(gunluk(R), 'utf8');
  const r2 = kos(MOTOR, ['ilklendir'], { cwd: R });
  assert.equal(r2.kod, 0, `ikinci ilklendir çıkış 0 olmalı: ${r2.cikti}`);
  assert.equal(readFileSync(gunluk(R), 'utf8'), once, 'ikinci çalıştırma hiçbir olay eklememeli');
}

// Senaryo 2: geçerli komut → olay eklenir, yalnız değişen dosyalar tek commit'le kaydedilir,
// başka kirli dosyalar commit'e girmez.
{
  const R = depo({});
  commit(R, 'c0');
  await tohumla(R, 7, 320);
  writeFileSync(join(R, 'kirli.txt'), 'bu dosya commit edilmemeli\n');
  const onceSeq = olaylar(R).length;
  const onceHead = bas(R);

  await uygula(R, olay('plan_onaylandi', 'epic', { no: 7 }, 'plan_onaylandi:7'));

  assert.equal(olaylar(R).length, onceSeq + 1, 'geçerli komut bir olay eklemeli');
  assert.notEqual(bas(R), onceHead, 'geçerli komut tek commit atmalı');
  const dosyalar = git(R, 'show', '--pretty=format:', '--name-only', 'HEAD').stdout.split('\n').filter(Boolean);
  assert.deepEqual(dosyalar, ['.mdk/olaylar.jsonl'], 'commit yalnız değişen olay dosyasını içermeli');
  assert.notEqual(git(R, 'cat-file', '-e', 'HEAD:kirli.txt').status, 0, 'başka kirli dosya commit e girmemeli');
}

// Senaryo 3: mesaj "epic 7: gelistir" → uygula commit atar, commit konusu tam olarak o olur.
{
  const R = depo({});
  commit(R, 'c0');
  await tohumla(R, 7, 320);
  await uygula(R, olay('plan_onaylandi', 'epic', { no: 7 }, 'plan_onaylandi:7'), { mesaj: 'epic 7: gelistir' });
  assert.equal(git(R, 'log', '-1', '--pretty=%s').stdout.trim(), 'epic 7: gelistir', 'commit konusu tam olarak mesaj olmalı');
}

// Senaryo 4: sahne: true → dosyalar sahnelenir ama commit atılmaz.
{
  const R = depo({});
  commit(R, 'c0');
  await tohumla(R, 7, 320);
  const onceHead = bas(R);
  const onceSeq = olaylar(R).length;

  await uygula(R, olay('plan_onaylandi', 'epic', { no: 7 }, 'plan_onaylandi:7'), { sahne: true });

  assert.equal(bas(R), onceHead, 'sahne: true iken commit atılmamalı');
  assert.equal(olaylar(R).length, onceSeq + 1, 'sahne: true iken olay yine de eklenmeli');
  const sahne = git(R, 'diff', '--cached', '--name-only').stdout.split('\n').filter(Boolean);
  assert.ok(sahne.includes('.mdk/olaylar.jsonl'), 'değişen dosya sahnelenmeli');
}

// Senaryo 5: geçersiz geçiş → hiçbir dosya ve olay değişmez, çıkış 1 olur.
{
  const R = depo({});
  commit(R, 'c0');
  const story = await tohumla(R, 7, 320);
  await olayEkle(R, olay('plan_onaylandi', 'epic', { no: 7 }, 'plan_onaylandi:7'));
  await olayEkle(R, olay('story_basladi', 'story', { no: story }, 'story_basladi:320'));
  await olayEkle(R, olay('story_gecti', 'story', { no: story }, 'story_gecti:320'));
  commit(R, 'hazır');

  const onceOlay = readFileSync(gunluk(R), 'utf8');
  const onceDurum = git(R, 'status', '--porcelain').stdout;
  const gecersiz = olay('story_basladi', 'story', { no: story }, 'story_basladi:320:yeniden');
  const r = kos(MOTOR, ['uygula', JSON.stringify(gecersiz)], { cwd: R });

  assert.equal(r.kod, 1, `geçersiz geçiş çıkış 1 olmalı: ${r.cikti}`);
  assert.equal(readFileSync(gunluk(R), 'utf8'), onceOlay, 'geçersiz geçişte olay değişmemeli');
  assert.equal(git(R, 'status', '--porcelain').stdout, onceDurum, 'geçersiz geçişte dosya değişmemeli');
}

// Senaryo 6: git deposu olmayan dizin → olay yazılır ama commit denenmez.
{
  const kok = mkdtempSync(join(tmpdir(), 'mdk-motor-nogit-'));
  await olayEkle(kok, { tur: 'epic_acildi', varlik: 'epic', veri: { no: 7, storyler: [320], pano: 2 }, aktor: 'goc', anahtar: 'goc:epic:7' });
  const onceSeq = olaylar(kok).length;

  await uygula(kok, olay('plan_onaylandi', 'epic', { no: 7 }, 'plan_onaylandi:7'));

  assert.equal(olaylar(kok).length, onceSeq + 1, 'git deposu olmasa da olay yazılmalı');
  assert.equal(existsSync(join(kok, '.git')), false, 'git deposu olmayan dizinde commit denenmemeli');
}

console.log('mdk-motor.test ok');
