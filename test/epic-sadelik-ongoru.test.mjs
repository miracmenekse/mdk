// Story 280: planda sadelik öngörüsü — seviye hesaplanır ve Epic iş dosyasına yazılır
// (`node mdk-epic.mjs plan-onay <no> <plan-dosyası>` + `mdk-sadelik.mjs`).
import assert from 'node:assert/strict';
import { KOK, depo, commit, git, kos, oku, join, writeFileSync, existsSync } from './yardim.mjs';

const BETIK = join(KOK, 'mdk-epic.mjs');
const { seviye, ongoruOku, ongoruSatiri } = await import('../mdk-sadelik.mjs');

const PLAN = `Yürütücü: opencode
Kabul onayı: zorunlu

## Epic 8 — Yeni iş
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;
const HAZIR = '# iş\n\n## Hazır çözüm\n- Aranan: x; bulunan: y; neden yetmedi: z\n';
const STORY = [
  '- [ ] 13. Story 13 başlığı',
  '  - Kabul: Verilen a, olunca b, beklenen c',
  '  - Ne: `dosya13.mjs` yazılır',
  '  - Kapı: `node test/s13.test.mjs`',
].join('\n');

const ongoru = ({ ekran = 0, dugme = 0, terim = 0, durum = 0, dosya = 2, satir = 100, yeniDosya = 0, bagimlilik = 0, sade = null } = {}) =>
  `## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran ${ekran}, düğme/karar ${dugme}, terim ${terim}, durum ${durum} (adlar: a, b)\n` +
  `- Kod: dosya ${dosya}, satır ~${satir}, yeni dosya ${yeniDosya}, yeni bağımlılık ${bagimlilik}\n` +
  (sade ? `- Sadeleştirme: ${sade}\n` : '');

const planMetni = (bolum) => `# Plan\n\n${STORY}\n\n${bolum}\n## Hazır çözüm\n- Aranan: x; bulunan: y\n`;

function kur() {
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': HAZIR });
  commit(R, 'ilk');
  return R;
}
function onayla(R, metin) {
  const dosya = join(R, '..', 'plan-girdi.md');
  writeFileSync(dosya, metin);
  return kos(BETIK, ['plan-onay', '8', dosya], { cwd: R });
}
const kullanici = (o = {}) => ({ ekran: 0, dugme: 0, terim: 0, durum: 0, ...o });
const kod = (o = {}) => ({ dosya: 1, satir: 0, yeniDosya: 0, bagimlilik: 0, ...o });

// Senaryo 1: öngörü var → onay geçer, öngörü is.md'ye kopyalanır, ilk satırı tek satırlık seviye; çıktıda da görünür
{
  const R = kur();
  const r = onayla(R, planMetni(ongoru({ terim: 2, dosya: 6, satir: 330, yeniDosya: 1 })));
  assert.equal(r.kod, 0, 'Senaryo 1: çıkış 0\n' + r.cikti);
  const isMd = oku(join(R, 'epic/8/is.md'));
  assert.ok(isMd.startsWith(HAZIR.trimEnd()), 'Senaryo 1: is.md eski içeriği korunur');
  const i = isMd.indexOf('## Sadelik öngörüsü');
  assert.ok(i >= 0, 'Senaryo 1: is.md\'de Sadelik öngörüsü bölümü');
  const govde = isMd.slice(i).split('\n').slice(1).filter((s) => s.trim());
  assert.match(govde[0], /^Sadelik öngörüsü: orta · kullanıcıya yeni 2 · kod ~330 satır, \+1 dosya, \+0 bağımlılık$/, 'Senaryo 1: bölümün ilk satırı tek satırlık seviye\n' + govde[0]);
  assert.match(isMd.slice(i), /- Kullanıcıya yeni: ekran 0, düğme\/karar 0, terim 2, durum 0/, 'Senaryo 1: plandaki öngörü satırları kopyalanır');
  assert.match(isMd.slice(i), /- Kod: dosya 6, satır ~330, yeni dosya 1, yeni bağımlılık 0/, 'Senaryo 1: kod satırı kopyalanır');
  assert.match(r.cikti, /1 story yazıldı/, 'Senaryo 1: eski çıktı korunur');
  assert.match(r.cikti, /Sadelik öngörüsü: orta/, 'Senaryo 1: çıktıda seviye satırı');
  assert.equal(git(R, 'status', '--porcelain', 'epic', 'PLAN.md').stdout.trim(), '', 'Senaryo 1: commit edilmiş');
  const o = ongoruOku(planMetni(ongoru({ terim: 2, dosya: 6, satir: 330, yeniDosya: 1 })));
  assert.deepEqual(o.kullanici, kullanici({ terim: 2 }), 'Senaryo 1: kullanıcı sayıları ayrıştırılır');
  assert.deepEqual(o.kod, { dosya: 6, satir: 330, yeniDosya: 1, bagimlilik: 0 }, 'Senaryo 1: kod sayıları ayrıştırılır');
  assert.equal(ongoruSatiri(o), govde[0], 'Senaryo 1: ongoruSatiri is.md satırıyla aynı');
}

// Senaryo 2: kullanıcıya yeni ≤2, kod ≤300 satır, bağımlılık yok (yeni dosya ≤2) → düşük
{
  assert.equal(seviye({ kullanici: kullanici({ dugme: 1, terim: 1 }), kod: kod({ satir: 300, yeniDosya: 2 }) }).genel, 'dusuk', 'Senaryo 2: sınırda düşük');
  assert.equal(seviye({ kullanici: kullanici({ dugme: 1, terim: 2 }), kod: kod({ satir: 10 }) }).kullanici, 'orta', 'Senaryo 2: kullanıcıya yeni 3 orta');
  assert.equal(seviye({ kullanici: kullanici(), kod: kod({ satir: 301 }) }).kod, 'orta', 'Senaryo 2: 301 satır orta');
  assert.equal(seviye({ kullanici: kullanici(), kod: kod({ satir: 50, yeniDosya: 3 }) }).kod, 'orta', 'Senaryo 2: 3 yeni dosya orta');
  assert.equal(seviye({ kullanici: kullanici(), kod: kod({ satir: 50, bagimlilik: 1 }) }).kod, 'orta', 'Senaryo 2: 1 bağımlılık orta');
  const R = kur();
  const r = onayla(R, planMetni(ongoru({ terim: 2, satir: 300 })));
  assert.equal(r.kod, 0, 'Senaryo 2: çıkış 0\n' + r.cikti);
  assert.match(oku(join(R, 'epic/8/is.md')), /^Sadelik öngörüsü: düşük · /m, 'Senaryo 2: is.md\'de düşük');
}

// Senaryo 3: yeni bağımlılıklar / 800+ satır / 5'ten çok kullanıcı öğesi → yüksek; sadeleştirme varsa onay geçer
{
  assert.equal(seviye({ kullanici: kullanici(), kod: kod({ satir: 801 }) }).genel, 'yuksek', 'Senaryo 3: 801 satır yüksek');
  assert.equal(seviye({ kullanici: kullanici(), kod: kod({ satir: 800, bagimlilik: 1 }) }).genel, 'orta', 'Senaryo 3: 800 satır + 1 bağımlılık orta');
  assert.equal(seviye({ kullanici: kullanici(), kod: kod({ satir: 50, bagimlilik: 2 }) }).genel, 'yuksek', 'Senaryo 3: 2 bağımlılık yüksek');
  assert.equal(seviye({ kullanici: kullanici({ ekran: 1, dugme: 2, terim: 2, durum: 1 }), kod: kod() }).kullanici, 'yuksek', 'Senaryo 3: kullanıcıya yeni 6 yüksek');
  assert.equal(seviye({ kullanici: kullanici({ ekran: 1, dugme: 2, terim: 2 }), kod: kod() }).kullanici, 'orta', 'Senaryo 3: kullanıcıya yeni 5 orta');
  assert.equal(seviye({ kullanici: kullanici({ terim: 6 }), kod: kod() }).genel, 'yuksek', 'Senaryo 3: genel iki tarafın büyüğü');
  const R = kur();
  const r = onayla(R, planMetni(ongoru({ satir: 900, sade: 'Ayar ekranını çıkar, varsayılanı kullan.' })));
  assert.equal(r.kod, 0, 'Senaryo 3: yüksekte de onay geçer\n' + r.cikti);
  const isMd = oku(join(R, 'epic/8/is.md'));
  assert.match(isMd, /^Sadelik öngörüsü: yüksek · /m, 'Senaryo 3: is.md\'de yüksek');
  assert.match(isMd, /- Sadeleştirme: Ayar ekranını çıkar, varsayılanı kullan\./, 'Senaryo 3: sadeleştirme önerisi kopyalanır');
  assert.match(oku(join(R, 'PLAN.md')), /^- Durum: gelistirme$/m, 'Senaryo 3: Epic geliştirmeye geçer (durdurma yok)');
}

// Senaryo 4: yüksek ama sadeleştirme yok → onay reddedilir, ileti eksik satırı söyler, hiçbir şey yazılmaz
{
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const r = onayla(R, planMetni(ongoru({ satir: 900 })));
  assert.equal(r.kod, 1, 'Senaryo 4: çıkış 1\n' + r.cikti);
  assert.match(r.cikti, /Sadeleştirme/, 'Senaryo 4: eksik satır söylenir');
  assert.equal(oku(join(R, 'PLAN.md')), once, 'Senaryo 4: PLAN.md değişmez');
  assert.equal(oku(join(R, 'epic/8/is.md')), HAZIR, 'Senaryo 4: is.md değişmez');
  assert.ok(!existsSync(join(R, 'epic/8/plan.md')), 'Senaryo 4: plan.md yazılmaz');
}

// Senaryo 5: bölüm yok (ya da satırı bozuk) → onay reddedilir, ileti bölümün nasıl yazılacağını söyler
{
  assert.equal(ongoruOku(planMetni('')), null, 'Senaryo 5: bölüm yoksa null');
  const bozuk = ongoruOku(planMetni('## Sadelik öngörüsü\n- Kullanıcıya yeni: biraz\n- Kod: çok\n'));
  assert.ok(bozuk && bozuk.hata, 'Senaryo 5: bozuk satırda hata nesnesi');
  for (const [ad, bolum] of [['yok', ''], ['bozuk', '## Sadelik öngörüsü\n- Kullanıcıya yeni: biraz\n']]) {
    const R = kur();
    const once = oku(join(R, 'PLAN.md'));
    const r = onayla(R, planMetni(bolum));
    assert.equal(r.kod, 1, `Senaryo 5 (${ad}): çıkış 1\n` + r.cikti);
    assert.match(r.cikti, /Sadelik öngörüsü/, `Senaryo 5 (${ad}): bölüm adı söylenir`);
    assert.match(r.cikti, /Kullanıcıya yeni: ekran/, `Senaryo 5 (${ad}): biçim örneği verilir`);
    assert.match(r.cikti, /Kod: dosya/, `Senaryo 5 (${ad}): kod satırı örneği verilir`);
    assert.equal(oku(join(R, 'PLAN.md')), once, `Senaryo 5 (${ad}): PLAN.md değişmez`);
    assert.equal(oku(join(R, 'epic/8/is.md')), HAZIR, `Senaryo 5 (${ad}): is.md değişmez`);
  }
}

console.log('epic-sadelik-ongoru: tamam');
