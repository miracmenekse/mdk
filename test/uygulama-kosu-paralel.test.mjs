// Kapı: story 289 — paralel koşu zamanlayıcısı (uygulama/kosu.mjs).
// Enjekte spawn ve gerçek çocuk süreç olarak çalışan sahte isciBetigi / adimBetigi ile paralel koşu, çakışma, kota ve durdurma davranışlarını doğrular.
// Kullanım: node test/uygulama-kosu-paralel.test.mjs
import assert from 'node:assert/strict';
import { spawn as gercekSpawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { canli } from '../mdk-ortak.mjs';
import { cikisIletisi, kosuYoneticisi } from '../uygulama/kosu.mjs';
import { gecici, oku, uyu } from './yardim.mjs';

const bekle = (kosul, ms = 4000, ad = 'koşul') => new Promise((coz, red) => {
  const bas = Date.now();
  const t = setInterval(() => {
    try {
      if (kosul()) { clearInterval(t); coz(); }
      else if (Date.now() - bas > ms) { clearInterval(t); red(new Error(`zaman aşımı: ${ad}`)); }
    } catch (hata) {
      clearInterval(t);
      red(hata);
    }
  }, 15);
});

// Sahte mdk-isci.mjs ve mdk-adim.mjs betiklerini üretir:
// .basladi-<no> yazar, .sal-<no> dosyasını bekler, eşzamanlı çalışan sayısını .eszamanli.log'a ekler.
function sahteBetiklerKur() {
  const mdkKok = gecici('sahte-mdk-paralel-');
  const isciBetigi = join(mdkKok, 'mdk-isci.mjs');
  const adimBetigi = join(mdkKok, 'mdk-adim.mjs');

  const betikGovdesi = (tur) => `import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';

const tur = ${JSON.stringify(tur)};
const no = String(process.argv[2] ?? '');
const kok = process.cwd();

const sayacDosya = join(kok, '.sayac-' + no);
const cagri = Number(existsSync(sayacDosya) ? readFileSync(sayacDosya, 'utf8') : '0') + 1;
writeFileSync(sayacDosya, String(cagri));

let plan = {};
try { plan = JSON.parse(readFileSync(join(kok, '.sahte-plan.json'), 'utf8')); } catch {}
const dizi = Array.isArray(plan[no]) ? plan[no] : [plan[no] || { kod: 0 }];
const kural = dizi[Math.min(cagri - 1, dizi.length - 1)] || { kod: 0 };

const aktifDosya = join(kok, '.aktif-' + no + '-' + process.pid);
writeFileSync(aktifDosya, '1');
const aktifSayi = readdirSync(kok).filter((f) => f.startsWith('.aktif-')).length;
appendFileSync(join(kok, '.eszamanli.log'), aktifSayi + '\\n');

const temizle = () => { try { unlinkSync(aktifDosya); } catch {} };
process.on('SIGTERM', () => { temizle(); process.exit(143); });

if (kural.altSurec) {
  const alt = spawn(process.execPath, ['-e', 'setInterval(() => {}, 60000)'], { stdio: 'ignore' });
  writeFileSync(join(kok, '.altpid-' + no), String(alt.pid));
}

appendFileSync(join(kok, '.kayit.jsonl'), JSON.stringify({
  no,
  cagri,
  tur,
  cwd: kok,
  pid: process.pid,
  electronRunAsNode: process.env.ELECTRON_RUN_AS_NODE ?? null,
}) + '\\n');

writeFileSync(join(kok, '.basladi-' + no), String(cagri));
if (cagri > 1) {
  writeFileSync(join(kok, '.basladi-' + no + '-' + cagri), '1');
}

const salYolu = kural.salDosya ? join(kok, kural.salDosya) : join(kok, '.sal-' + no);
if (kural.bekle !== false) {
  while (!existsSync(salYolu)) {
    await new Promise((r) => setTimeout(r, 15));
  }
}

if (kural.durum !== undefined) {
  writeFileSync(join(kok, 'durum.json'), JSON.stringify(kural.durum));
}
if (kural.isciDurum !== undefined) {
  const hedef = join(kok, '.mdk-log', 'durum', no + '.json');
  mkdirSync(dirname(hedef), { recursive: true });
  writeFileSync(hedef, JSON.stringify(kural.isciDurum));
}

process.stdout.write(tur + ':' + no + '#' + cagri + '\\n');
temizle();
process.exit(kural.kod ?? 0);
`;

  writeFileSync(isciBetigi, betikGovdesi('isci'));
  writeFileSync(adimBetigi, betikGovdesi('adim'));
  return { mdkKok, isciBetigi, adimBetigi };
}

function izliSpawnKur() {
  const cagrilar = [];
  const cocuklar = [];
  const spawn = (komut, args, secenekler) => {
    const cocuk = gercekSpawn(komut, args, secenekler);
    cagrilar.push({ komut, args: [...(args || [])], secenekler: { ...(secenekler || {}) }, pid: cocuk.pid });
    cocuklar.push(cocuk);
    return cocuk;
  };
  const zorlaTemizle = () => {
    for (const c of cocuklar) {
      try { if (c.pid) process.kill(-c.pid, 'SIGKILL'); } catch {}
      try { c.kill('SIGKILL'); } catch {}
    }
  };
  return { spawn, cagrilar, zorlaTemizle };
}

function sahteSaat(baslangicIso) {
  let an = Date.parse(baslangicIso);
  const zamanlayicilar = [];
  return {
    simdi: () => an,
    ayarla: (iso) => { an = Date.parse(iso); },
    ilerlet: (ms) => { an += ms; },
    zamanlayicilar,
    zamanlayici: (fn, ms) => {
      const k = { fn, ms, ref() { return this; }, unref() { return this; } };
      zamanlayicilar.push(k);
      return k;
    },
  };
}

function projeKur(planSatirlari, kurallar = {}) {
  const kok = gecici('kosu-paralel-proje-');
  writeFileSync(join(kok, 'PLAN.md'), planSatirlari.join('\n') + '\n');
  writeFileSync(join(kok, '.sahte-plan.json'), JSON.stringify(kurallar));
  return kok;
}

const kayitlarOku = (kok) => oku(join(kok, '.kayit.jsonl')).split('\n').filter(Boolean).map((s) => JSON.parse(s));
const eszamanliOku = (kok) => oku(join(kok, '.eszamanli.log')).split('\n').filter(Boolean).map(Number);
const sal = (kok, ad) => writeFileSync(join(kok, ad.startsWith('.') ? ad : `.sal-${ad}`), '1');

const { mdkKok, isciBetigi, adimBetigi } = sahteBetiklerKur();

// Senaryo 1: "Epic'i koştur" denince birbirinden bağımsız story'ler aynı anda başlar
{
  const iz = izliSpawnKur();
  const kok = projeKur([
    'Yürütücü: opencode',
    'Görev kod: m1, m2',
    'Kabul onayı: zorunlu',
    '',
    '## Epic 1 — Paralel',
    '- Durum: gelistirme',
    '',
    '- [ ] 91. Story A',
    '  - Kabul: a',
    '  - Kabul onayı: evet',
    '  - Ne: `a.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '',
    '- [ ] 92. Story B',
    '  - Kabul: b',
    '  - Kabul onayı: evet',
    '  - Ne: `b.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '',
    '- [ ] 94. Story D',
    '  - Kabul: d',
    '  - Kabul onayı: evet',
    '  - Ne: `d.mjs:1-5`',
    '  - Kapı: `node -e 0`',
  ], {
    91: { kod: 0 },
    92: { kod: 0 },
    94: { kod: 0 },
  });

  const olaylar = [];
  // Varsayılan isciBetigi = join(mdkKok, 'mdk-isci.mjs') parametresiz de çalışmalı; burada açıkça da doğruluyoruz
  const y = kosuYoneticisi({ tavan: () => 2,
    kok,
    mdkKok,
    isciBetigi,
    adimBetigi,
    spawn: iz.spawn,
    olay: (o) => olaylar.push(o),
  });

  try {
    assert.equal(y.durum().calisan, null);
    assert.deepEqual(y.durum().calisanlar, []);

    // (a) 91 ve 92 (ve tavan sınırı için 94): .sal yazılmadan 91 ve 92'nin ikisinin de .basladi dosyası oluşur
    y.kostur([91, 92, 94]);
    await bekle(
      () => existsSync(join(kok, '.basladi-91')) && existsSync(join(kok, '.basladi-92')),
      2500,
      '91 ve 92 aynı anda başlamalı (.sal yazılmadan)',
    );
    await uyu(80);

    const dAktif = y.durum();
    assert.ok(Array.isArray(dAktif.calisanlar), 'durum().calisanlar dizi olmalı');
    assert.deepEqual(dAktif.calisanlar.map(Number), [91, 92], 'durum().calisanlar 91 ve 92\'yi içermeli');
    assert.equal(Number(dAktif.calisan), 91, 'durum().calisan ilk koşan story olarak korunmalı');
    assert.deepEqual(dAktif.sira.map(Number), [94], 'Görev kod: m1, m2 tavanı (2) yüzünden 3. story sırada beklemeli');
    assert.equal(existsSync(join(kok, '.basladi-94')), false, 'tavan doluyken 94 başlamamalı');

    // Enjekte spawn kullanılmış ve tekil olmayan story'ler isciBetigi ile cwd: kok altında başlatılmış olmalı
    assert.equal(iz.cagrilar.length, 2, 'enjekte spawn 2 kez çağrılmış olmalı');
    assert.equal(iz.cagrilar[0].args[0], isciBetigi, 'tekil olmayan story isciBetigi ile koşmalı');
    assert.equal(iz.cagrilar[1].args[0], isciBetigi, 'tekil olmayan story isciBetigi ile koşmalı');

    // 91 bitince 94 başlar (92 hala koşarken eşzamanlı en çok 2 kalır)
    sal(kok, '91');
    await bekle(() => existsSync(join(kok, '.basladi-94')), 2500, '91 bitince 94 başlaması');
    assert.deepEqual(y.durum().calisanlar.map(Number), [92, 94]);
    assert.equal(Number(y.durum().calisan), 92, '91 bitince ilk koşan story 92 olmalı');

    sal(kok, '92');
    sal(kok, '94');
    await bekle(
      () => y.durum().calisan === null && y.durum().calisanlar?.length === 0 && y.durum().son?.[94],
      3000,
      '92 ve 94 bitişi',
    );

    const sayilar = eszamanliOku(kok);
    assert.ok(sayilar.includes(2), `eşzamanlı 2 koşu görülmeli: ${sayilar}`);
    assert.ok(Math.max(...sayilar) <= 2, `eşzamanlı koşu sayısı en çok 2 olmalı: ${sayilar}`);

    const kayitlar = kayitlarOku(kok);
    assert.equal(kayitlar.length, 3);
    for (const k of kayitlar) {
      assert.equal(k.tur, 'isci', 'dosyası belli story isciBetigi ile çalışmalı');
      assert.equal(realpathSync(k.cwd), realpathSync(kok), 'cwd: kok olmalı');
    }
  } finally {
    sal(kok, '91');
    sal(kok, '92');
    sal(kok, '94');
    iz.zorlaTemizle();
  }
}

// Senaryo 1: paralel işçi çıkış kodları (10 birleştirmeye hazır, 8 meşgulde sıranın başına dönme, 9 çakışma hatası) ve varsayılan isciBetigi
{
  assert.equal(cikisIletisi(9), 'ana dala alınırken çakıştı');
  assert.equal(cikisIletisi(10), 'birleştirmeye hazır (ana kopyada commit edilmemiş iş var)');

  const iz = izliSpawnKur();
  const kok = projeKur([
    'Görev kod: m1, m2',
    '',
    '## Epic 1 — Çıkış Kodları',
    '- Durum: gelistirme',
    '- [ ] 91. Story 91',
    '  - Ne: `a.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 92. Story 92',
    '  - Ne: `b.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 94. Story 94',
    '  - Ne: `d.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 95. Story 95',
    '  - Ne: `e.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 96. Story 96',
    '  - Ne: `f.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 97. Story 97',
    '  - Ne: `g.mjs:1-5`',
    '  - Kapı: `node -e 0`',
  ], {
    // 91 kod 10 (birleştirmeye hazır = başarı), 92 ilk denemede 8 (meşgul, 91 sürerken sıranın başına döner) sonra 0, 94 kod 0
    91: { kod: 10 },
    92: [
      { kod: 8, salDosya: '.sal-92-1' },
      { kod: 0, salDosya: '.sal-92-2' },
    ],
    94: { kod: 0 },
    // Hata durumu: 95 kod 9 (çakışma) verirken 96 koşmaya devam eder, sıradaki 97 temizlenir
    95: { kod: 9 },
    96: { kod: 0 },
    97: { kod: 0 },
  });

  const olaylar = [];
  // isciBetigi verilmediğinde varsayılan join(mdkKok, 'mdk-isci.mjs') kullanılmalı
  const y = kosuYoneticisi({ tavan: () => 2, kok, mdkKok, adimBetigi, spawn: iz.spawn, olay: (o) => olaylar.push(o) });

  try {
    y.kostur([91, 92, 94]);
    await bekle(
      () => existsSync(join(kok, '.basladi-91')) && existsSync(join(kok, '.basladi-92')),
      2500,
      '91 ve 92 başlaması',
    );
    assert.equal(iz.cagrilar[0].args[0], join(mdkKok, 'mdk-isci.mjs'), 'varsayılan isciBetigi join(mdkKok, mdk-isci.mjs) olmalı');

    // 91 hala koşarken 92 kod 8 ile döner -> 92 sıranın başına döner, 94 önüne geçemez ve durdu olayı olmaz
    sal(kok, '.sal-92-1');
    await bekle(
      () => y.durum().sira.map(Number).includes(92) || existsSync(join(kok, '.basladi-92-2')),
      2500,
      '92 kod 8 sonrası sıranın başına dönmeli',
    );
    await uyu(60);
    assert.equal(olaylar.some((o) => o.tur === 'durdu'), false, 'başka koşu sürerken kod 8 durdurmamalı');
    assert.equal(existsSync(join(kok, '.basladi-94')), false, '92 sıranın başına döndüğü için 91 bitmeden 94 başlamamalı');

    // 91 kod 10 ile biter -> başarı sayılır, son[91] kaydedilir ve 92 (ikinci deneme) ile 94 başlar
    sal(kok, '91');
    await bekle(
      () => existsSync(join(kok, '.basladi-92-2')) && existsSync(join(kok, '.basladi-94')),
      2500,
      'kod 10 sonrası 92#2 ve 94 başlaması',
    );
    assert.equal(y.durum().son?.[91]?.kod, 10, 'kod 10 son tablosuna başarı olarak yazılmalı');
    assert.equal(y.durum().son?.[91]?.ileti, 'birleştirmeye hazır (ana kopyada commit edilmemiş iş var)');

    sal(kok, '.sal-92-2');
    sal(kok, '94');
    await bekle(() => y.durum().calisanlar?.length === 0 && y.durum().son?.[94]?.kod === 0, 2500, '92 ve 94 bitişi');
    assert.equal(y.durum().son?.[92]?.kod, 0);

    // Başka hata (kod 9): sıra temizlenir, koşmakta olan 96 sürer, durdu olayı gönderilir
    olaylar.length = 0;
    y.kostur([95, 96, 97]);
    await bekle(
      () => existsSync(join(kok, '.basladi-95')) && existsSync(join(kok, '.basladi-96')),
      2500,
      '95 ve 96 başlaması',
    );
    sal(kok, '95');
    await bekle(() => y.durum().son?.[95]?.kod === 9, 2500, '95 kod 9 hatası');
    await uyu(80);

    assert.deepEqual(y.durum().sira, [], 'hata sonrası sıra temizlenmeli');
    assert.deepEqual(y.durum().calisanlar.map(Number), [96], 'hata geldiğinde zaten koşan 96 sürmeli');
    assert.equal(existsSync(join(kok, '.basladi-97')), false, 'sıradaki 97 başlamamalı');
    const durduOlayi = olaylar.find((o) => o.tur === 'durdu' && Number(o.no) === 95);
    assert.ok(durduOlayi, 'durdu olayı gönderilmeli');
    assert.equal(durduOlayi.ileti, 'ana dala alınırken çakıştı');

    sal(kok, '96');
    await bekle(() => y.durum().calisanlar?.length === 0 && y.durum().son?.[96]?.kod === 0, 2500, 'koşan 96 tamamlama');
  } finally {
    for (const f of ['91', '.sal-92-1', '.sal-92-2', '94', '95', '96', '97']) sal(kok, f);
    iz.zorlaTemizle();
  }
}

// Senaryo 2: bir Epic koşarken başka bir Epic'in bağımsız story'si beklemeden başlar
{
  const iz = izliSpawnKur();
  const kok = projeKur([
    'Görev kod: m1, m2',
    '',
    '## Epic 1 — Birinci',
    '- Durum: gelistirme',
    '- [ ] 91. Epic 1 story',
    '  - Ne: `a.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '',
    '## Epic 2 — İkinci',
    '- Durum: gelistirme',
    '- [ ] 93. Epic 2 bağımsız story',
    '  - Ne: `c.mjs:1-5`',
    '  - Kapı: `node -e 0`',
  ], {
    91: { kod: 0 },
    93: { kod: 0 },
  });

  const y = kosuYoneticisi({ tavan: () => 2, kok, mdkKok, isciBetigi, adimBetigi, spawn: iz.spawn });
  try {
    // (c) 91 koşarken kostur([93]) (farklı Epic, c.mjs) 93'ü hemen başlatır
    y.kostur([91]);
    await bekle(() => existsSync(join(kok, '.basladi-91')), 2500, '91 başlaması');
    assert.deepEqual(y.durum().calisanlar.map(Number), [91]);

    y.kostur([93]);
    await bekle(() => existsSync(join(kok, '.basladi-93')), 2500, '91 bitmeden farklı Epic\'teki 93 hemen başlamalı');

    assert.deepEqual(y.durum().calisanlar.map(Number), [91, 93], 'her iki Epic story\'si aynı anda çalışmalı');
    assert.equal(Number(y.durum().calisan), 91);

    sal(kok, '91');
    sal(kok, '93');
    await bekle(() => y.durum().calisan === null && y.durum().calisanlar?.length === 0, 2500, '91 ve 93 bitişi');
    assert.equal(y.durum().son?.[91]?.kod, 0);
    assert.equal(y.durum().son?.[93]?.kod, 0);
  } finally {
    sal(kok, '91');
    sal(kok, '93');
    iz.zorlaTemizle();
  }
}

// Senaryo 3: aynı dosyaya dokunan story'ler sırayla koşar
{
  const iz = izliSpawnKur();
  const kok = projeKur([
    'Görev kod: m1, m2',
    '',
    '## Epic 1 — Çakışan Dosya',
    '- Durum: gelistirme',
    '- [ ] 91. İlk a.mjs işi',
    '  - Ne: `a.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 92. İkinci a.mjs işi',
    '  - Ne: `a.mjs:10-20`',
    '  - Kapı: `node -e 0`',
  ], {
    91: { kod: 0 },
    92: { kod: 0 },
  });

  const y = kosuYoneticisi({ tavan: () => 2, kok, mdkKok, isciBetigi, adimBetigi, spawn: iz.spawn });
  try {
    // (b) İkisi de a.mjs ise 92, 91 bitene kadar başlamaz
    y.kostur([91, 92]);
    await bekle(() => existsSync(join(kok, '.basladi-91')), 2500, '91 başlaması');
    await uyu(120);

    assert.equal(existsSync(join(kok, '.basladi-92')), false, 'aynı dosyaya dokunan 92, 91 bitmeden başlamamalı');
    assert.deepEqual(y.durum().calisanlar.map(Number), [91]);
    assert.deepEqual(y.durum().sira.map(Number), [92]);

    sal(kok, '91');
    await bekle(() => existsSync(join(kok, '.basladi-92')), 2500, '91 bittikten sonra 92 başlamalı');
    assert.deepEqual(y.durum().calisanlar.map(Number), [92]);

    sal(kok, '92');
    await bekle(() => y.durum().calisan === null && y.durum().son?.[92]?.kod === 0, 2500, '92 bitişi');

    const sayilar = eszamanliOku(kok);
    assert.equal(Math.max(...sayilar), 1, `aynı dosyaya dokunan story'ler aynı anda koşmamalı: ${sayilar}`);
  } finally {
    sal(kok, '91');
    sal(kok, '92');
    iz.zorlaTemizle();
  }
}

// Senaryo 4: kota dolunca yeni koşu başlamaz, kalanlar açılış saatini bekler
{
  const erkenAcilis = '2026-12-07T02:15:00.000Z';
  const ortaAcilis = '2026-12-07T02:45:00.000Z';
  const gecAcilis = '2026-12-07T03:30:00.000Z';
  const saat = sahteSaat('2026-12-07T02:00:00.000Z');
  const iz = izliSpawnKur();

  const kok = projeKur([
    'Görev kod: m1, m2',
    '',
    '## Epic 1 — Kota',
    '- Durum: gelistirme',
    '- [ ] 91. Kota dolduran story',
    '  - Ne: `a.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 92. Süren story',
    '  - Ne: `b.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 93. Sıradaki story',
    '  - Ne: `c.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 94. Kök durum.json daha geç story',
    '  - Ne: `d.mjs:1-5`',
    '  - Kapı: `node -e 0`',
  ], {
    91: [
      { kod: 6, salDosya: '.sal-91-1', isciDurum: { adim: 91, durum: 'saglayici', neden: 'kota', acilis: gecAcilis } },
      { kod: 0, salDosya: '.sal-91-2', bekle: false },
    ],
    92: { kod: 0 },
    93: { kod: 0, bekle: false },
    94: [
      {
        kod: 6,
        bekle: false,
        durum: { adim: 94, acilis: '2026-12-07T05:00:00.000Z' },
        isciDurum: { adim: 94, acilis: '2026-12-07T04:15:00.000Z' },
      },
      { kod: 0, bekle: false },
    ],
  });

  // durum.json ve .mdk-log/durum/*.json içinde farklı açılış saatleri (ve bozuk dosya sınır durumu)
  writeFileSync(join(kok, 'durum.json'), JSON.stringify({ adim: 90, acilis: erkenAcilis }));
  mkdirSync(join(kok, '.mdk-log', 'durum'), { recursive: true });
  writeFileSync(join(kok, '.mdk-log', 'durum', '90.json'), JSON.stringify({ adim: 90, acilis: ortaAcilis }));
  writeFileSync(join(kok, '.mdk-log', 'durum', 'bozuk.json'), '{bozuk');

  const olaylar = [];
  const y = kosuYoneticisi({ tavan: () => 2,
    kok,
    mdkKok,
    isciBetigi,
    adimBetigi,
    spawn: iz.spawn,
    simdi: saat.simdi,
    zamanlayici: saat.zamanlayici,
    olay: (o) => olaylar.push(o),
  });

  try {
    // (d) 91 kod 6 dönerken 92 koşuyorsa yeni story (93) başlamaz; 92 bitince durum().bekleyen.nolar 91'i içerir
    y.kostur([91, 92, 93]);
    await bekle(
      () => existsSync(join(kok, '.basladi-91')) && existsSync(join(kok, '.basladi-92')),
      2500,
      '91 ve 92 başlaması',
    );

    sal(kok, '.sal-91-1');
    await bekle(() => y.durum().calisanlar?.length === 1, 2500, '91 kod 6 ile çıkışı');
    await uyu(100);

    assert.deepEqual(y.durum().calisanlar.map(Number), [92], '92 hala koşuyor olmalı');
    assert.equal(existsSync(join(kok, '.basladi-93')), false, 'kota dolduktan sonra sıradaki 93 başlamamalı');
    assert.equal(saat.zamanlayicilar.length, 0, 'koşan 92 bitmeden bekleme zamanlayıcısı kurulmamalı');

    // 92 bitince kalan sıra (93) ve 6 veren story (91) en geç açılış saatiyle beklemeye geçer
    sal(kok, '92');
    await bekle(() => y.durum().bekleyen !== null, 2500, '92 bitince beklemeye geçiş');

    const dBekle = y.durum();
    assert.equal(dBekle.calisan, null);
    assert.deepEqual(dBekle.calisanlar, []);
    const bekleyenNolar = dBekle.bekleyen.nolar.map(Number);
    assert.ok(bekleyenNolar.includes(91), 'bekleyen.nolar 6 veren 91\'i içermeli');
    assert.ok(bekleyenNolar.includes(93), 'bekleyen.nolar kalan sıradaki 93\'ü içermeli');
    assert.ok(!bekleyenNolar.includes(92), 'başarıyla biten 92 bekleyen.nolar içinde olmamalı');
    assert.equal(dBekle.bekleyen.acilis, gecAcilis, 'durum.json ve .mdk-log/durum/*.json içindeki en geç acilis seçilmeli');
    assert.equal(saat.zamanlayicilar.length, 1);
    assert.equal(saat.zamanlayicilar[0].ms, 90 * 60 * 1000, 'en geç açılışa kalan 90 dk beklenmeli');
    assert.ok(olaylar.some((o) => o.tur === 'bekliyor' && o.acilis === gecAcilis), 'bekliyor olayı en geç açılışla gönderilmeli');

    // Açılış saati gelince bekleyen 91 ve 93 çalışıp tamamlanır
    saat.ayarla(gecAcilis);
    saat.zamanlayicilar[0].fn();
    await bekle(
      () => y.durum().calisan === null && y.durum().son?.[91]?.kod === 0 && y.durum().son?.[93]?.kod === 0,
      3000,
      'açılış saatinde 91 ve 93 tamamlama',
    );
    assert.equal(y.durum().bekleyen, null);

    // Kök durum.json içindeki acilis .mdk-log/durum/*.json'dakilerden daha geçse kök durum.json seçilmeli
    y.kostur([94]);
    await bekle(() => y.durum().bekleyen !== null, 2500, '94 kota beklemesi');
    assert.equal(y.durum().bekleyen.acilis, '2026-12-07T05:00:00.000Z', 'durum.json daha geç olduğunda o seçilmeli');
    await y.durdur();
  } finally {
    sal(kok, '.sal-91-1');
    sal(kok, '.sal-91-2');
    sal(kok, '92');
    sal(kok, '93');
    iz.zorlaTemizle();
  }
}

// Senaryo 5: "Durdur" bütün koşuları durdurur
{
  const iz = izliSpawnKur();
  const kok = projeKur([
    'Görev kod: m1, m2',
    '',
    '## Epic 1 — Durdur',
    '- Durum: gelistirme',
    '- [ ] 91. Süren A',
    '  - Ne: `a.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 92. Süren B',
    '  - Ne: `b.mjs:1-5`',
    '  - Kapı: `node -e 0`',
    '- [ ] 93. Sıradaki C',
    '  - Ne: `c.mjs:1-5`',
    '  - Kapı: `node -e 0`',
  ], {
    91: { kod: 0, altSurec: true },
    92: { kod: 0 },
    93: { kod: 0 },
  });

  const olaylar = [];
  const y = kosuYoneticisi({ tavan: () => 2, kok, mdkKok, isciBetigi, adimBetigi, spawn: iz.spawn, olay: (o) => olaylar.push(o) });
  let altPid91 = 0;

  try {
    y.kostur([91, 92, 93]);
    await bekle(
      () => existsSync(join(kok, '.basladi-91')) && existsSync(join(kok, '.basladi-92')) && existsSync(join(kok, '.altpid-91')),
      2500,
      '91, alt süreci ve 92 başlaması',
    );
    altPid91 = Number(oku(join(kok, '.altpid-91')).trim());
    assert.ok(altPid91 > 0 && canli(altPid91), '91 alt süreci canlı başlamalı');

    const kayitlar = kayitlarOku(kok);
    const pid91 = kayitlar.find((k) => k.no === '91')?.pid;
    const pid92 = kayitlar.find((k) => k.no === '92')?.pid;
    assert.ok(pid91 && pid92, 'her iki işçinin PID kaydı olmalı');

    // (e) durdur() her çocuğu agacOldur(pid, 'SIGTERM') ile öldürür; sonrasında calisanlar boş, calisan null
    const dSon = await Promise.race([
      y.durdur(),
      uyu(4000).then(() => { throw new Error('durdur() çalışan süreçleri kapatamadı (zaman aşımı)'); }),
    ]);

    assert.deepEqual(dSon.calisanlar, [], 'durdur() dönüşünde calisanlar boş olmalı');
    assert.equal(dSon.calisan, null, 'durdur() dönüşünde calisan null olmalı');
    assert.deepEqual(y.durum().calisanlar, [], 'durum().calisanlar boş olmalı');
    assert.equal(y.durum().calisan, null, 'durum().calisan null olmalı');
    assert.deepEqual(y.durum().sira, [], 'sıra temizlenmeli');
    assert.equal(existsSync(join(kok, '.basladi-93')), false, 'durdur sonrası sıradaki 93 başlamamalı');
    assert.ok(olaylar.some((o) => o.tur === 'durdu'), 'durdu olayı yayınlanmalı');

    await bekle(() => !canli(pid91) && !canli(pid92) && !canli(altPid91), 2500, 'tüm çocukların ve alt süreç ağacının kapanması');
  } finally {
    if (altPid91) { try { process.kill(altPid91, 'SIGKILL'); } catch {} }
    iz.zorlaTemizle();
  }
}

// Senaryo 6: dosyası belli olmayan story'ler eskisi gibi tek tek koşar
{
  const iz = izliSpawnKur();
  const kok = projeKur([
    'Görev kod: m1, m2',
    '',
    '## Epic 1 — Tekil',
    '- Durum: gelistirme',
    '- [ ] 91. Dosyası belirsiz 1',
    '  - Kabul: a',
    '  - Kapı: `node -e 0`',
    '- [ ] 92. Dosyası belirsiz 2',
    '  - Kabul: b',
    '  - Ne: genel açıklama, dosya yolu yok',
    '  - Kapı: `node -e 0`',
    '- [ ] 93. Dosyası belli ama tekilin arkasında',
    '  - Ne: `c.mjs:1-5`',
    '  - Kapı: `node -e 0`',
  ], {
    91: { kod: 0 },
    92: { kod: 0 },
    93: { kod: 0 },
  });

  const y = kosuYoneticisi({ tavan: () => 2, kok, mdkKok, isciBetigi, adimBetigi, spawn: iz.spawn });
  try {
    y.kostur([91, 92, 93]);
    await bekle(() => existsSync(join(kok, '.basladi-91')), 2500, 'tekil 91 başlaması');
    await uyu(120);

    assert.deepEqual(y.durum().calisanlar.map(Number), [91], 'tekil story yalnız başına koşmalı');
    assert.equal(existsSync(join(kok, '.basladi-92')), false, '91 bitmeden tekil 92 başlamamalı');
    assert.equal(existsSync(join(kok, '.basladi-93')), false, 'tekil story koşarken 93 de başlamamalı');

    sal(kok, '91');
    await bekle(() => existsSync(join(kok, '.basladi-92')), 2500, '91 bitince tekil 92 başlaması');
    await uyu(100);
    assert.equal(existsSync(join(kok, '.basladi-93')), false, 'tekil 92 bitmeden 93 başlamamalı');

    sal(kok, '92');
    await bekle(() => existsSync(join(kok, '.basladi-93')), 2500, '92 bitince 93 başlaması');

    sal(kok, '93');
    await bekle(() => y.durum().calisan === null && y.durum().son?.[93]?.kod === 0, 2500, '93 bitişi');

    const sayilar = eszamanliOku(kok);
    assert.equal(Math.max(...sayilar), 1, `tekil story'ler varken eşzamanlı sayı 1 olmalı: ${sayilar}`);

    const kayitlar = kayitlarOku(kok);
    assert.deepEqual(
      kayitlar.map((k) => `${k.no}:${k.tur}`),
      ['91:adim', '92:adim', '93:isci'],
      'tekil story\'ler adimBetigi ile, dosyası belli story isciBetigi ile koşmalı',
    );
    for (const k of kayitlar) {
      assert.equal(realpathSync(k.cwd), realpathSync(kok), 'ikisinde de cwd: kok olmalı');
    }
  } finally {
    sal(kok, '91');
    sal(kok, '92');
    sal(kok, '93');
    iz.zorlaTemizle();
  }
}

console.log('uygulama-kosu-paralel ok');
process.exit(0);
