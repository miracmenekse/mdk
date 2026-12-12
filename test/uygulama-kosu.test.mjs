// Kapı: story 261 — koşu yöneticisi (uygulama/kosu.mjs, ana.mjs, preload.cjs).
// Sahte mdk-adim.mjs betiği gerçek çocuk süreç olarak çalışır, çıkış kodu ve durum.json yazar; zaman ve zamanlayıcı enjekte edilir.
// Kullanım: node test/uygulama-kosu.test.mjs
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';
import vm from 'node:vm';
import { KOK, gecici, oku } from './yardim.mjs';
import { cikisIletisi, kosuYoneticisi, yolGenislet } from '../uygulama/kosu.mjs';

const bekle = (kosul, ms = 8000, ad = 'koşul') => new Promise((coz, red) => {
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

// İletide düz dil kullanıldığını ve çıkış kodunun asla gösterilmediğini doğrular.
function duzDilDogrula(ileti, kod = null) {
  assert.equal(typeof ileti, 'string', 'ileti metin olmalı');
  assert.ok(ileti.trim().length >= 3, `ileti boş olmamalı: ${JSON.stringify(ileti)}`);
  assert.ok(!/çıkış\s*kodu|exit\s*code|\bkod\s*[:=]?\s*-?\d+/i.test(ileti), `çıkış kodu ifadesi gösterilmemeli: ${ileti}`);
  if (kod !== null && kod !== undefined) {
    assert.ok(!new RegExp(`\\b${kod}\\b`).test(ileti), `çıkış kodu sayısı (${kod}) iletide gösterilmemeli: ${ileti}`);
  }
}

// Sahte mdk-adim.mjs betiği: proje kökündeki .sahte-plan.json kurallarına göre çıktı, durum.json ve çıkış kodu üretir.
function sahteMdkKur() {
  const mdkKok = gecici('sahte-mdk-');
  const adimBetigi = join(mdkKok, 'mdk-adim.mjs');
  writeFileSync(adimBetigi, `import { appendFileSync, existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const no = String(process.argv[2] ?? '');
const kok = process.cwd();
const aktifDosya = join(kok, '.aktif-' + no + '-' + process.pid);
writeFileSync(aktifDosya, '1');
const aktifSayi = readdirSync(kok).filter((f) => f.startsWith('.aktif-')).length;
appendFileSync(join(kok, '.eszamanli.log'), aktifSayi + '\\n');

const sayacDosya = join(kok, '.sayac-' + no);
const cagri = Number(existsSync(sayacDosya) ? readFileSync(sayacDosya, 'utf8') : '0') + 1;
writeFileSync(sayacDosya, String(cagri));

appendFileSync(join(kok, '.kayit.jsonl'), JSON.stringify({
  no,
  cagri,
  cwd: kok,
  electronRunAsNode: process.env.ELECTRON_RUN_AS_NODE ?? null,
  path: process.env.PATH ?? '',
}) + '\\n');

let plan = {};
try { plan = JSON.parse(readFileSync(join(kok, '.sahte-plan.json'), 'utf8')); } catch {}
const dizi = Array.isArray(plan[no]) ? plan[no] : [plan[no] || { kod: 0 }];
const kural = dizi[Math.min(cagri - 1, dizi.length - 1)] || { kod: 0 };

if (kural.satirSayisi) {
  for (let i = 1; i <= kural.satirSayisi; i++) {
    process.stdout.write('SATIR-' + String(i).padStart(3, '0') + '\\n');
  }
}
if (kural.bekleDosya) {
  writeFileSync(join(kok, '.basladi-' + no), '1');
  while (!existsSync(kural.bekleDosya)) {
    await new Promise((r) => setTimeout(r, 15));
  }
}
if (kural.durumSil) {
  try { unlinkSync(join(kok, 'durum.json')); } catch {}
} else if (kural.durumHam !== undefined) {
  writeFileSync(join(kok, 'durum.json'), kural.durumHam);
} else if (kural.durum !== undefined) {
  writeFileSync(join(kok, 'durum.json'), JSON.stringify(kural.durum));
}

try { unlinkSync(aktifDosya); } catch {}
process.exit(kural.kod ?? 0);
`);
  return { mdkKok, adimBetigi };
}

function projeKur(nolar, kurallar = {}) {
  const kok = gecici('kosu-proje-');
  const satirlar = [
    'Yürütücü: opencode',
    'Kabul onayı: zorunlu',
    '',
    '## Epic 1 — Deneme',
    '- Durum: gelistirme',
    '',
    ...nolar.flatMap((n) => [
      `- [ ] ${n}. Story ${n}`,
      '  - Kabul: Verilen a, olunca b, beklenen c',
      '  - Kabul onayı: evet',
      '  - Kapı: `node -e 0`',
      '',
    ]),
  ];
  writeFileSync(join(kok, 'PLAN.md'), satirlar.join('\n'));
  writeFileSync(join(kok, '.sahte-plan.json'), JSON.stringify(kurallar));
  return kok;
}

const kayitlarOku = (kok) => oku(join(kok, '.kayit.jsonl')).split('\n').filter(Boolean).map((s) => JSON.parse(s));

function sahteSaat(baslangicIso) {
  let an = Date.parse(baslangicIso);
  const zamanlayicilar = [];
  return {
    simdi: () => an,
    ayarla: (iso) => { an = Date.parse(iso); },
    ilerlet: (ms) => { an += ms; },
    zamanlayicilar,
    zamanlayici: (fn, ms) => {
      const k = { fn, ms, tetiklendi: false, ref() { return this; }, unref() { return this; } };
      zamanlayicilar.push(k);
      return k;
    },
  };
}

function preloadYukle() {
  let acilan = null;
  const cagrilar = [];
  const dinleyiciler = new Map();
  const sahteElectron = {
    contextBridge: { exposeInMainWorld: (ad, nesne) => { if (ad === 'mdk') acilan = nesne; } },
    ipcRenderer: {
      invoke: async (kanal, ...arg) => { cagrilar.push([kanal, ...arg]); return { tamam: true }; },
      on: (kanal, fn) => { dinleyiciler.set(kanal, fn); },
      removeListener: (kanal, fn) => { if (dinleyiciler.get(kanal) === fn) dinleyiciler.delete(kanal); },
      off: (kanal, fn) => { if (dinleyiciler.get(kanal) === fn) dinleyiciler.delete(kanal); },
    },
  };
  const kod = readFileSync(join(KOK, 'uygulama', 'preload.cjs'), 'utf8');
  vm.runInNewContext(kod, {
    require: (ad) => {
      if (ad === 'electron') return sahteElectron;
      throw new Error('beklenmeyen modül: ' + ad);
    },
  });
  return { mdk: acilan, cagrilar, dinleyiciler };
}

const { mdkKok, adimBetigi } = sahteMdkKur();

// Senaryo 1: tek story proje klasöründe koşar, sonuç düz dille bildirilir ve hiç çıkış kodu gösterilmez
{
  // cikisIletisi: bilinen kodlar (0, 2, 3, 4, 5, 6, 8) düz dil döner; bilinmeyen kod "beklenmeyen bir sorun" verir
  const bilinenler = [0, 2, 3, 4, 5, 6, 8];
  for (const kod of bilinenler) {
    const ileti = cikisIletisi(kod);
    duzDilDogrula(ileti, kod);
    assert.ok(!/beklenmeyen bir sorun/i.test(ileti), `bilinen kod (${kod}) bilinmeyen sayılmamalı: ${ileti}`);
  }
  for (const hataKodu of [2, 3, 4, 5, 6, 8]) {
    assert.notEqual(cikisIletisi(0), cikisIletisi(hataKodu), `0 ile ${hataKodu} iletisi farklı olmalı`);
  }
  for (const bilinmeyen of [1, 7, 99, -1, null, undefined]) {
    const ileti = cikisIletisi(bilinmeyen);
    assert.match(ileti, /beklenmeyen bir sorun/i, `bilinmeyen kod (${bilinmeyen}) için beklenen ileti`);
    duzDilDogrula(ileti, typeof bilinmeyen === 'number' ? Math.abs(bilinmeyen) : null);
  }

  // yolGenislet: macOS/Linux'ta eksik standart dizinleri ekler, var olanı tekrarlamaz; Windows'ta dokunmaz
  const ev = homedir();
  const g1 = yolGenislet({ PATH: `/usr/bin${delimiter}/opt/homebrew/bin`, HOME: ev });
  if (process.platform === 'win32') {
    assert.equal(g1.PATH, `/usr/bin${delimiter}/opt/homebrew/bin`);
  } else {
    const parcalar = g1.PATH.split(delimiter);
    for (const beklenenDizin of ['/usr/bin', '/opt/homebrew/bin', '/usr/local/bin', join(ev, '.local', 'bin'), join(ev, '.opencode', 'bin')]) {
      assert.ok(parcalar.includes(beklenenDizin), `PATH içermeli: ${beklenenDizin}`);
    }
    assert.equal(parcalar.filter((p) => p === '/opt/homebrew/bin').length, 1, 'mevcut dizin tekrarlanmaz');
  }

  // Varsayılan adimBetigi = join(mdkKok, 'mdk-adim.mjs') ile proje klasöründe çalışma, çıktı satır sınırı ve düz dil sonuç
  const kok = projeKur([101, 102, 103], {
    101: { kod: 0, satirSayisi: 250 },
    102: { kod: 2 },
    103: { kod: 4 },
  });
  const olaylar = [];
  const y = kosuYoneticisi({ tavan: () => 1, kok, mdkKok, spawn, olay: (o) => olaylar.push(o) });

  y.kostur([101]);
  await bekle(() => y.durum().calisan === null && y.durum().son?.[101], 8000, 'story 101 bitişi');

  const kayitlar = kayitlarOku(kok);
  assert.equal(kayitlar.length, 1);
  assert.equal(kayitlar[0].no, '101');
  assert.equal(realpathSync(kayitlar[0].cwd), realpathSync(kok), 'işçi proje klasöründe çalışmalı (macOS /var → /private/var bağı çözülür)');
  assert.equal(kayitlar[0].electronRunAsNode, '1', 'ELECTRON_RUN_AS_NODE=1 verilmeli');
  if (process.platform !== 'win32') {
    assert.ok(kayitlar[0].path.split(delimiter).includes('/opt/homebrew/bin'), 'spawn yolGenislet ortamıyla yapılmalı');
  }

  const d1 = y.durum();
  assert.equal(d1.calisan, null);
  assert.deepEqual(d1.sira, []);
  assert.equal(d1.bekleyen, null);
  assert.equal(d1.son[101].kod, 0);
  duzDilDogrula(d1.son[101].ileti, 0);

  // Çıktı satırları dışarı açılıyorsa yalnız son 200 satır tutulmalı
  const adayCiktilar = [d1.cikti, d1.satirlar, d1.son[101].cikti, d1.son[101].satirlar].filter(Boolean);
  for (const c of adayCiktilar) {
    const satirlar = Array.isArray(c) ? c : String(c).split('\n').filter(Boolean);
    if (satirlar.some((s) => s.includes('SATIR-250'))) {
      assert.ok(satirlar.length <= 200, `en çok 200 satır tutulmalı (tutulan: ${satirlar.length})`);
      assert.ok(!satirlar.some((s) => s.includes('SATIR-001')), 'eski satırlar düşmeli');
    }
  }

  assert.ok(olaylar.some((o) => o.tur === 'basla' && String(o.no) === '101' && o.durum), 'basla olayı');
  const bitti101 = olaylar.find((o) => o.tur === 'bitti' && String(o.no) === '101');
  assert.ok(bitti101 && bitti101.durum, 'bitti olayı ve durum nesnesi');
  duzDilDogrula(bitti101.ileti, 0);

  // Hata durumlarında da (eskale=2, ön koşul/kirli ağaç=4) sonuç düz dille bildirilir, çıkış kodu gösterilmez
  for (const [no, kod] of [[102, 2], [103, 4]]) {
    olaylar.length = 0;
    y.kostur([no]);
    await bekle(() => y.durum().calisan === null && y.durum().son?.[no], 8000, `story ${no} bitişi`);
    assert.equal(y.durum().son[no].kod, kod);
    duzDilDogrula(y.durum().son[no].ileti, kod);
    const sonucOlayi = olaylar.find((o) => (o.tur === 'bitti' || o.tur === 'durdu') && o.ileti);
    assert.ok(sonucOlayi, `story ${no} için sonuç olayı`);
    duzDilDogrula(sonucOlayi.ileti, kod);
  }

  // Preload, ana süreç IPC kanalları ve paketleme ayarı
  const p = preloadYukle();
  assert.ok(p.mdk?.kosu, 'window.mdk.kosu tanımlı olmalı');
  await p.mdk.kosu.baslat({ nolar: [101] });
  await p.mdk.kosu.durdur();
  await p.mdk.kosu.durum();
  assert.deepEqual(p.cagrilar.map((c) => c[0]), ['kosu:baslat', 'kosu:durdur', 'kosu:durum']);
  assert.ok(JSON.stringify(p.cagrilar[0][1]).includes('101'), 'baslat story numaralarını iletmeli');
  const alinanOlaylar = [];
  const abonelikBirak = p.mdk.kosu.olay((v) => alinanOlaylar.push(v));
  assert.ok(p.dinleyiciler.has('kosu:olay'), 'kosu:olay dinlenmeli');
  p.dinleyiciler.get('kosu:olay')({}, { tur: 'basla', no: 101 });
  assert.equal(alinanOlaylar.length, 1);
  assert.equal(alinanOlaylar[0].no, 101);
  abonelikBirak();
  assert.equal(p.dinleyiciler.has('kosu:olay'), false, 'abonelik bırakılabilmeli');

  const anaMetin = readFileSync(join(KOK, 'uygulama', 'ana.mjs'), 'utf8');
  for (const kanal of ['kosuYoneticisi', 'kosu:baslat', 'kosu:durdur', 'kosu:durum', 'kosu:olay']) {
    assert.ok(anaMetin.includes(kanal), `ana.mjs içermeli: ${kanal}`);
  }
  const pj = JSON.parse(readFileSync(join(KOK, 'uygulama', 'package.json'), 'utf8'));
  assert.ok(pj.build?.files?.includes('kosu.mjs'), 'package.json build.files kosu.mjs içermeli');
}

// Senaryo 2: Epic'in bitmemiş story'leri sırayla koşar; biri başarısız olursa sıra orada durur
{
  // Hepsi geçince sırayla tamamlanır
  const kokTam = projeKur([11, 12, 13], { 11: { kod: 0 }, 12: { kod: 0 }, 13: { kod: 0 } });
  const yTam = kosuYoneticisi({ tavan: () => 1, kok: kokTam, mdkKok, adimBetigi, spawn });
  yTam.kostur([11, 12, 13]);
  await bekle(() => yTam.durum().calisan === null && yTam.durum().son?.[13], 8000, '11-12-13 sırası');
  assert.deepEqual(kayitlarOku(kokTam).map((k) => k.no), ['11', '12', '13'], 'story\'ler sırayla koşmalı');
  assert.equal(yTam.durum().son[11].kod, 0);
  assert.equal(yTam.durum().son[12].kod, 0);
  assert.equal(yTam.durum().son[13].kod, 0);

  // Aradaki story başarısız olunca (çıkış 2 ve çıkış 4) sıra tam orada durur, sonraki story başlamaz
  const kokDur = projeKur([21, 22, 23, 24, 25], {
    21: { kod: 0 },
    22: { kod: 2 },
    23: { kod: 0 },
    24: { kod: 4 },
    25: { kod: 0 },
  });
  const olaylar = [];
  const yDur = kosuYoneticisi({ tavan: () => 1, kok: kokDur, mdkKok, adimBetigi, spawn, olay: (o) => olaylar.push(o) });
  yDur.kostur([21, 22, 23]);
  await bekle(() => yDur.durum().calisan === null && yDur.durum().son?.[22], 8000, '22\'de durma');
  await new Promise((r) => setTimeout(r, 80));

  assert.deepEqual(kayitlarOku(kokDur).map((k) => k.no), ['21', '22'], 'başarısız story\'den sonraki 23 çalışmamalı');
  assert.equal(yDur.durum().son[21].kod, 0);
  assert.equal(yDur.durum().son[22].kod, 2);
  assert.equal(yDur.durum().son[23], undefined);
  assert.deepEqual(yDur.durum().sira, []);
  assert.equal(yDur.durum().bekleyen, null);

  yDur.kostur([24, 25]);
  await bekle(() => yDur.durum().calisan === null && yDur.durum().son?.[24], 8000, '24\'te durma');
  await new Promise((r) => setTimeout(r, 80));
  assert.deepEqual(kayitlarOku(kokDur).map((k) => k.no), ['21', '22', '24'], '24 başarısız olunca 25 çalışmamalı');
}

// Senaryo 3: story kota dolduğu için durur ve açılış saati biliniyorsa o saatte kendiliğinden yeniden başlar
{
  const acilis = '2026-12-06T11:15:00.000Z';
  const saat = sahteSaat('2026-12-06T10:00:00.000Z');
  const kok = projeKur([31, 32], {
    31: [
      { kod: 6, durum: { adim: 31, durum: 'saglayici', neden: 'kota', acilis } },
      { kod: 0 },
    ],
    32: { kod: 0 },
  });
  const olaylar = [];
  const y = kosuYoneticisi({ tavan: () => 1,
    kok,
    mdkKok,
    adimBetigi,
    spawn,
    simdi: saat.simdi,
    zamanlayici: saat.zamanlayici,
    olay: (o) => olaylar.push(o),
  });

  y.kostur([31, 32]);
  await bekle(() => saat.zamanlayicilar.length === 1, 8000, 'kota bekleme zamanlayıcısı');

  assert.equal(saat.zamanlayicilar[0].ms, 75 * 60 * 1000, 'bilinen açılış saatine kalan süre kadar beklenmeli');
  const dBekle = y.durum();
  assert.equal(dBekle.calisan, null);
  assert.ok(dBekle.bekleyen, 'durum.bekleyen dolu olmalı');
  assert.equal(dBekle.bekleyen.acilis, acilis);
  assert.deepEqual(dBekle.bekleyen.nolar.map(String), ['31', '32'], 'aynı story ve kalan sıra beklemeli');

  const bekleyenDosya = join(kok, '.mdk-bekleyen.json');
  assert.ok(existsSync(bekleyenDosya), '.mdk-bekleyen.json yazılmalı');
  const diskteki = JSON.parse(readFileSync(bekleyenDosya, 'utf8'));
  assert.equal(diskteki.acilis, acilis);
  assert.deepEqual(diskteki.nolar.map(String), ['31', '32']);

  const bekliyorOlayi = olaylar.find((o) => o.tur === 'bekliyor');
  assert.ok(bekliyorOlayi, 'bekliyor olayı yayınlanmalı');
  assert.equal(String(bekliyorOlayi.no), '31');
  assert.equal(bekliyorOlayi.acilis, acilis);
  assert.ok(!/çıkış\s*kodu|exit\s*code|\bkod\s*[:=]?\s*6\b/i.test(bekliyorOlayi.ileti), 'bekliyor iletisinde çıkış kodu gösterilmez');

  assert.deepEqual(kayitlarOku(kok).map((k) => `${k.no}#${k.cagri}`), ['31#1'], 'açılış saatinden önce yeniden başlamamalı');

  // Saat açılış anına gelir ve zamanlayıcı ateşlenir
  saat.ayarla(acilis);
  saat.zamanlayicilar[0].fn();
  await bekle(() => y.durum().calisan === null && y.durum().son?.[32]?.kod === 0, 8000, 'bekleme sonrası 31 ve 32 tamamlama');

  assert.deepEqual(kayitlarOku(kok).map((k) => `${k.no}#${k.cagri}`), ['31#1', '31#2', '32#1'], 'açılış saatinde 31 ve kalan 32 koşmalı');
  assert.equal(y.durum().bekleyen, null, 'bitince bekleyen temizlenmeli');
  assert.equal(existsSync(bekleyenDosya), false, 'bitince .mdk-bekleyen.json silinmeli');
}

// Senaryo 4: açılış saati bilinmiyorsa 30 dakika sonra yeniden denenir
{
  const saat = sahteSaat('2026-12-06T14:00:00.000Z');
  const beklenenIso = '2026-12-06T14:30:00.000Z';
  const kok = projeKur([41, 42], {
    // 41: durum.json var ama acilis alanı yok; 42: durum.json hiç yok (sınır durumu)
    41: [
      { kod: 6, durum: { adim: 41, durum: 'saglayici', neden: 'kota' } },
      { kod: 0 },
    ],
    42: [
      { kod: 6, durumSil: true },
      { kod: 0 },
    ],
  });
  const y = kosuYoneticisi({ tavan: () => 1,
    kok,
    mdkKok,
    adimBetigi,
    spawn,
    simdi: saat.simdi,
    zamanlayici: saat.zamanlayici,
  });

  // Varsayılan beklemeDk = 30 dakika
  y.kostur([41]);
  await bekle(() => saat.zamanlayicilar.length === 1, 8000, '30 dk zamanlayıcısı');
  assert.equal(saat.zamanlayicilar[0].ms, 30 * 60 * 1000, 'varsayılan bekleme 30 dakika olmalı');
  assert.equal(y.durum().bekleyen?.acilis, beklenenIso);

  saat.ilerlet(30 * 60 * 1000);
  saat.zamanlayicilar[0].fn();
  await bekle(() => y.durum().calisan === null && y.durum().son?.[41]?.kod === 0, 8000, '30 dk sonra 41 geçişi');
  assert.deepEqual(kayitlarOku(kok).map((k) => `${k.no}#${k.cagri}`), ['41#1', '41#2']);

  // Sınır durumu: durum.json hiç yokken de 30 dakika sonra yeniden dener
  y.kostur([42]);
  await bekle(() => saat.zamanlayicilar.length === 2, 8000, 'durum.json yokken 30 dk zamanlayıcısı');
  assert.equal(saat.zamanlayicilar[1].ms, 30 * 60 * 1000);
  saat.ilerlet(30 * 60 * 1000);
  saat.zamanlayicilar[1].fn();
  await bekle(() => y.durum().calisan === null && y.durum().son?.[42]?.kod === 0, 8000, 'durum.json yokken 42 geçişi');
}

// Senaryo 5: uygulama kapanıp açıldığında bekleyen story varsa bekleme kaldığı yerden sürer
{
  // .mdk-bekleyen.json git tarafından yok sayılmalı
  const gi = spawnSync('git', ['check-ignore', '-q', '.mdk-bekleyen.json'], { cwd: KOK });
  assert.equal(gi.status, 0, '.gitignore .mdk-bekleyen.json içermeli');

  const acilis = '2026-12-06T16:45:00.000Z';
  const saat1 = sahteSaat('2026-12-06T16:00:00.000Z');
  const kok = projeKur([51, 52], {
    51: [
      { kod: 6, durum: { adim: 51, durum: 'saglayici', neden: 'kota', acilis } },
      { kod: 0 },
    ],
    52: { kod: 0 },
  });

  // 1. uygulama oturumu: 51 kota yüzünden beklemeye girer
  const y1 = kosuYoneticisi({ tavan: () => 1,
    kok,
    mdkKok,
    adimBetigi,
    spawn,
    simdi: saat1.simdi,
    zamanlayici: saat1.zamanlayici,
  });
  y1.kostur([51, 52]);
  await bekle(() => saat1.zamanlayicilar.length === 1, 8000, 'ilk oturum bekleme');
  assert.ok(existsSync(join(kok, '.mdk-bekleyen.json')), 'kapanmadan önce .mdk-bekleyen.json diskte');

  // Uygulama 15 dakika sonra yeniden açılır: bekleyen dosya okunur, kalan 30 dakika için zamanlayıcı kurulur
  const saat2 = sahteSaat('2026-12-06T16:15:00.000Z');
  const y2 = kosuYoneticisi({ tavan: () => 1,
    kok,
    mdkKok,
    adimBetigi,
    spawn,
    simdi: saat2.simdi,
    zamanlayici: saat2.zamanlayici,
  });
  assert.ok(y2.durum().bekleyen, 'yeniden açılışta bekleyen durumu yüklenmeli');
  assert.equal(y2.durum().bekleyen.acilis, acilis);
  assert.deepEqual(y2.durum().bekleyen.nolar.map(String), ['51', '52']);
  assert.equal(saat2.zamanlayicilar.length, 1, 'açılışta zamanlayıcı kurulmalı');
  assert.equal(saat2.zamanlayicilar[0].ms, 30 * 60 * 1000, 'kalan süre (30 dk) kadar beklenmeli');

  saat2.ayarla(acilis);
  saat2.zamanlayicilar[0].fn();
  await bekle(() => y2.durum().calisan === null && y2.durum().son?.[52]?.kod === 0, 8000, 'yeniden açılış sonrası 51 ve 52 tamamlama');
  assert.deepEqual(kayitlarOku(kok).map((k) => `${k.no}#${k.cagri}`), ['51#1', '51#2', '52#1']);
  assert.equal(existsSync(join(kok, '.mdk-bekleyen.json')), false, 'tamamlanınca .mdk-bekleyen.json silinmeli');

  // Sınır durumu: durdur() çağrılırsa bekleme iptal olur ve .mdk-bekleyen.json silinir; bozuk dosya açılışı çökertmez
  writeFileSync(join(kok, '.mdk-bekleyen.json'), JSON.stringify({ nolar: [52], acilis: '2026-12-06T18:00:00.000Z' }));
  const saat3 = sahteSaat('2026-12-06T17:00:00.000Z');
  const durOlaylari = [];
  const y3 = kosuYoneticisi({ tavan: () => 1, kok, mdkKok, adimBetigi, spawn, simdi: saat3.simdi, zamanlayici: saat3.zamanlayici, olay: (o) => durOlaylari.push(o) });
  assert.ok(y3.durum().bekleyen);
  await y3.durdur();
  assert.equal(y3.durum().bekleyen, null, 'durdur bekleyeni temizlemeli');
  assert.equal(existsSync(join(kok, '.mdk-bekleyen.json')), false, 'durdur .mdk-bekleyen.json dosyasını silmeli');
  assert.ok(durOlaylari.some((o) => o.tur === 'durdu'), 'durdur durdu olayı yayınlamalı');

  const kokBozuk = projeKur([51]);
  mkdirSync(kokBozuk, { recursive: true });
  writeFileSync(join(kokBozuk, '.mdk-bekleyen.json'), '{bozuk-json');
  assert.doesNotThrow(() => kosuYoneticisi({ tavan: () => 1, kok: kokBozuk, mdkKok, adimBetigi, spawn }));
}

// Senaryo 6: bir koşu sürerken ikinci koşu istenirse ikinci story sıraya girer, aynı anda iki koşu olmaz
{
  const kok = gecici('kosu-sira-');
  const sal61 = join(kok, '.sal-61');
  const sal62 = join(kok, '.sal-62');
  writeFileSync(join(kok, 'PLAN.md'), [
    '## Epic 1 — Sıra',
    '- Durum: gelistirme',
    '- [ ] 61. Bir',
    '  - Kapı: `node -e 0`',
    '- [ ] 62. İki',
    '  - Kapı: `node -e 0`',
    '- [ ] 63. Üç',
    '  - Kapı: `node -e 0`',
  ].join('\n'));
  writeFileSync(join(kok, '.sahte-plan.json'), JSON.stringify({
    61: { kod: 0, bekleDosya: sal61 },
    62: { kod: 0, bekleDosya: sal62 },
    63: { kod: 0 },
  }));

  const y = kosuYoneticisi({ tavan: () => 1, kok, mdkKok, adimBetigi, spawn });
  y.kostur([61]);
  await bekle(() => existsSync(join(kok, '.basladi-61')), 8000, '61 başlaması');

  assert.equal(String(y.durum().calisan), '61');
  assert.deepEqual(y.durum().sira, []);

  // 61 hala çalışırken ikinci ve üçüncü koşular istenir
  y.kostur([62]);
  y.kostur([63]);
  await new Promise((r) => setTimeout(r, 80));

  assert.equal(String(y.durum().calisan), '61', 'çalışan story değişmemeli');
  assert.deepEqual(y.durum().sira.map(String), ['62', '63'], 'yeni istenen story\'ler sıraya girmeli');
  assert.deepEqual(kayitlarOku(kok).map((k) => k.no), ['61'], '61 bitmeden 62 başlamamalı');
  assert.equal(existsSync(join(kok, '.basladi-62')), false, '62 henüz başlamamış olmalı');

  // 61 bırakılınca 62 başlar, 63 hala sıradadır
  writeFileSync(sal61, '1');
  await bekle(() => existsSync(join(kok, '.basladi-62')), 8000, '62 başlaması');
  assert.equal(String(y.durum().calisan), '62');
  assert.deepEqual(y.durum().sira.map(String), ['63']);

  // 62 bırakılınca 63 de çalışıp biter
  writeFileSync(sal62, '1');
  await bekle(() => y.durum().calisan === null && y.durum().son?.[63]?.kod === 0, 8000, '62 ve 63 tamamlama');

  assert.deepEqual(kayitlarOku(kok).map((k) => k.no), ['61', '62', '63']);
  const eszamanliSayilar = oku(join(kok, '.eszamanli.log')).split('\n').filter(Boolean).map(Number);
  assert.equal(eszamanliSayilar.length, 3);
  assert.equal(Math.max(...eszamanliSayilar), 1, 'hiçbir anda aynı anda iki koşu olmamalı');
}

console.log('uygulama-kosu ok');
process.exit(0);
