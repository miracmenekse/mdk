// Kapı (adım 361): kapı üretimi — süre dolunca değerlendirme, model başına deneme,
// başarısız denemede dosyayı koruma, sonraki isteme ipucu, sıralı/etiketli senaryo kuralı.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { commit, depo, git } from './yardim.mjs';
import { kapiUret } from '../mdk-adim-kapi.mjs';
import { kapsamDenetle } from '../mdk-senaryo.mjs';

// yeni saf yardımcı: henüz yoksa testin tamamı çökmesin, ilgili senaryoda açıkça kırmızı olsun
const { siraDenetle } = await import('../mdk-senaryo.mjs');

const KAPI = 'test/k.test.mjs';
const BLOK2 = `- [ ] 1. İş
  - Kabul: Verilen boş, olunca yaz, beklenen cikti; Verilen dolu, olunca sil, beklenen boş
  - Kapı: \`node test/k.test.mjs\``;
const BLOK3 = `- [ ] 1. İş
  - Kabul: Verilen a, olunca b, beklenen c; Verilen d, olunca e, beklenen f; Verilen g, olunca h, beklenen i
  - Kapı: \`node test/k.test.mjs\``;

// kapı içeriği yardımcıları: yorum ve assert mesajındaki senaryo numarası üretimde dolar
const yorum = (n) => `// Senaryo ${n}\n`;
const mesaj = (n, m = 'henüz davranış yok') => `'Senaryo ${n}: ${m}'`;

// iki senaryoyu da kapsayan, sözdizimi geçerli ve doğru nedenle kırmızı kapı
const GECERLI = yorum(1) + yorum(2) + `import assert from 'node:assert/strict';\nassert.ok(false, ${mesaj(1)});\nassert.ok(false, ${mesaj(2)});\n`;

function depoKur(blok = BLOK2) {
  const R = depo({
    'PLAN.md': 'Kurallar (tüm adımlar için):\n\n## Epic 1 — A\n' + blok + '\n',
    'baska.txt': 'ilk',
  });
  mkdirSync(join(R, '.mdk-log'), { recursive: true });
  return { R, cp: commit(R, 'ilk') };
}

// b'de a'ya göre fazladan eklenen metin (ipucu); ipucu başa ya da sona eklenebilir
function eklenen(a, b) {
  if (b.includes(a)) return b.replace(a, '');
  if (a.includes(b)) return a.replace(b, '');
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return b.slice(i, b.length - j);
}

async function kos(blok, calistir, { R, cp, deneme = 2 } = {}) {
  const istemler = [], metrikler = [];
  const once = process.cwd();
  process.chdir(R);
  try {
    const sonuc = await kapiUret({
      n: 1, blok, kapilar: ['node test/k.test.mjs'], planMetni: 'Görev kapi: m/a\n', kurallar: 'KURALLAR', projeKural: '', cp,
      logd: join(R, '.mdk-log'), selfDir: R, modeller: ['m/a'], deneme, senaryoZorunlu: true,
      yazDurum: () => {}, yazMetrik: (m) => metrikler.push(m),
      calistir: async (km, bas, istem, klog) => {
        istemler.push(istem);
        writeFileSync(klog, '');
        mkdirSync('test', { recursive: true });
        return await calistir(istemler.length, istem);
      },
    });
    return { sonuc, istemler, metrikler };
  } finally { process.chdir(once); }
}

const neden = (n) => ({ neden: n, yurm: 'opencode', t0: Math.floor(Date.now() / 1000) });

// Senaryo 1: dosya diskteyken süre dolsa da sözdizimi, kapsam, senaryo ve kırmızılık denetimlerinden geçer; kapı commit edilir
{
  const { R, cp } = depoKur();
  const r = await kos(BLOK2, async () => { writeFileSync(KAPI, GECERLI); return neden('sure'); }, { R, cp });
  assert.ok(r.sonuc, 'Senaryo 1: dosya diskteyse kapı üretilmeliydi');
  assert.equal(r.metrikler.at(-1).neden, null, 'Senaryo 1: kabul edilen deneme nedensiz olmalı');
  assert.equal(r.metrikler.at(-1).gecti, true, 'Senaryo 1: deneme geçti olarak yazılmalı');
  assert.equal(spawnSync(process.execPath, ['--check', join(R, KAPI)]).status, 0, 'Senaryo 1: kapı sözdizimi geçerli');
  assert.notEqual(spawnSync(process.execPath, [join(R, KAPI)]).status, 0, 'Senaryo 1: kapı kırmızı olmalı');
  const kd = kapsamDenetle(BLOK2, R);
  assert.deepEqual([kd.gerekli, kd.eksik, kd.fazla], [true, [], []], 'Senaryo 1: kapı senaryoları kapsıyor');
  assert.equal(typeof siraDenetle, 'function', 'Senaryo 1: siraDenetle dışa aktarılmalı');
  const sd = siraDenetle(GECERLI);
  assert.ok(sd === null || !sd.sorun, 'Senaryo 1: sıra ve mesaj kuralı sağlanıyor');
  assert.equal(git(R, 'log', '-1', '--format=%s').stdout.trim(), 'adım 1 kapısı: test/k.test.mjs (m/a)', 'Senaryo 1: kapı commit edilmeli');
  assert.equal(r.sonuc, git(R, 'rev-parse', 'HEAD').stdout.trim(), 'Senaryo 1: yeni HEAD dönmeli');
}

// Senaryo 2: ilk deneme iki senaryodan yalnız birini etiketler; dosya silinmez, ikinci istem eksik numarayı söyler, kapı kabul edilir
{
  const { R, cp } = depoKur();
  let ikinciVar = null, ikinciIcerik = '';
  const r = await kos(BLOK2, async (cagri) => {
    if (cagri === 1) {
      writeFileSync(KAPI, yorum(1) + `import assert from 'node:assert/strict';\nassert.ok(false, ${mesaj(1, 'henüz yok')});\n`);
      return neden('sure');
    }
    ikinciVar = existsSync(KAPI);
    ikinciIcerik = readFileSync(KAPI, 'utf8');
    writeFileSync(KAPI, ikinciIcerik + yorum(2) + `assert.ok(false, ${mesaj(2, 'henüz yok')});\n`);
    return neden('sure');
  }, { R, cp });
  assert.ok(r.sonuc, 'Senaryo 2: eksik etiket eklenince kapı kabul edilmeli');
  assert.equal(ikinciVar, true, 'Senaryo 2: dosya ikinci çağrıdan önce silinmemiş');
  assert.ok(ikinciIcerik.includes('Senaryo 1') && !ikinciIcerik.includes('Senaryo 2'), 'Senaryo 2: ilk deneme dosyası diskte');
  const d = eklenen(r.istemler[0], r.istemler[1]);
  assert.match(d, /\b2\b/, 'Senaryo 2: ikinci istem eksik senaryo numarasını içerir');
  assert.match(d, /(senaryo|eksik|fazla)/i, 'Senaryo 2: ipucu senaryo eksiğini söyler');
  assert.equal(r.metrikler[0].deneme, 1, 'Senaryo 2: ilk deneme numarası');
  assert.equal(r.metrikler[0].neden, 'kapi_senaryo', 'Senaryo 2: ilk deneme senaryo nedeniyle reddedilir');
  assert.equal(r.metrikler[1].deneme, 2, 'Senaryo 2: ikinci deneme numarası');
  assert.equal(r.metrikler.at(-1).neden, null, 'Senaryo 2: ikinci deneme kabul edilir');
}

// Senaryo 3: kapı istemi, test adımın yazılmamış davranışı yüzünden kırmızıysa bitir; yalnız test çökerse düzelt kuralını içerir
{
  const { R, cp } = depoKur();
  const r = await kos(BLOK2, async () => neden('sure'), { R, cp, deneme: 1 });
  const istem = r.istemler[0];
  assert.match(istem, /Testi bir kez koş/, 'Senaryo 3: testi bir kez koş kuralı');
  assert.match(istem, /henüz yazılmamış davranışı yüzünden kırmızıysa/i, 'Senaryo 3: yazılmamış davranış yüzünden kırmızı');
  assert.match(istem, /iş bitti:\s*dur/i, 'Senaryo 3: kırmızıysa iş bitti, dur');
  assert.match(istem, /Yalnız test kendi hatasıyla çöküyorsa/i, 'Senaryo 3: yalnız test çökerse düzelt');
  assert.match(istem, /(sözdizimi|import|kurulum)/i, 'Senaryo 3: test çökme örneklerini sayar');
}

// Senaryo 4: istenen kapı dosyasının yanında başka dosya değiştirilirse deneme reddedilir; başka dosya geri alınır, kapı dosyası kalır
{
  const { R, cp } = depoKur();
  let ikinciVar = null, ikinciBaska = '';
  const r = await kos(BLOK2, async (cagri) => {
    if (cagri === 1) {
      writeFileSync(KAPI, GECERLI);
      writeFileSync('baska.txt', 'x');
    } else {
      ikinciVar = existsSync(KAPI);
      ikinciBaska = readFileSync('baska.txt', 'utf8');
      writeFileSync(KAPI, GECERLI);
    }
    return { neden: '', yurm: 'opencode', t0: Math.floor(Date.now() / 1000) };
  }, { R, cp });
  assert.ok(r.sonuc, 'Senaryo 4: ikinci deneme kabul edilmeli');
  assert.equal(r.metrikler[0].neden, 'kapi_kapsam', 'Senaryo 4: başka dosyaya dokunma reddedilir');
  assert.equal(ikinciBaska, 'ilk', 'Senaryo 4: başka dosya geri alınır');
  assert.equal(ikinciVar, true, 'Senaryo 4: kapı dosyası sonraki denemeye kalır');
  const d = eklenen(r.istemler[0], r.istemler[1]);
  assert.match(d, /(yalnız|sadece)/i, 'Senaryo 4: ipucu yalnız istenen dosyaya yaz der');
  assert.match(d, /(dosya|yaz)/i, 'Senaryo 4: ipucu yazma kuralını söyler');
}

// Senaryo 5: hiçbir dosya yazmadan süresi dolan deneme → sonuç null, çalışma ağacı temiz
{
  const { R, cp } = depoKur();
  const r = await kos(BLOK2, async () => neden('sure'), { R, cp });
  assert.equal(r.sonuc, null, 'Senaryo 5: dosya yazılmadıysa kapı üretilemez');
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 5: çalışma ağacı temiz');
  assert.ok(!existsSync(join(R, KAPI)), 'Senaryo 5: kapı dosyası kalmaz');
}

// Senaryo 6: etiketler 1,3,2 sırasındaysa ya da bir senaryonun assert mesajı "Senaryo N:" ile başlamıyorsa kapı reddedilir; istem sıra/mesaj kuralını söyler
{
  // sıra bozuk: numaralar tam ama yorumlar 1,3,2
  const SIRASIZ = yorum(1) + yorum(3) + yorum(2) + `import assert from 'node:assert/strict';\nassert.ok(false, ${mesaj(1, 'yok')});\nassert.ok(false, ${mesaj(2, 'yok')});\nassert.ok(false, ${mesaj(3, 'yok')});\n`;
  const { R, cp } = depoKur(BLOK3);
  const r = await kos(BLOK3, async () => { writeFileSync(KAPI, SIRASIZ); return neden('sure'); }, { R, cp });
  assert.equal(r.sonuc, null, 'Senaryo 6: sırasız kapı reddedilir');
  assert.equal(r.metrikler.at(-1).neden, 'kapi_senaryo', 'Senaryo 6: sırasız kapı senaryo nedeniyle reddedilir');
  assert.equal(typeof siraDenetle, 'function', 'Senaryo 6: siraDenetle dışa aktarılmalı');
  assert.ok(siraDenetle(SIRASIZ)?.sorun, 'Senaryo 6: siraDenetle sıra sorununu bulur');
  const dSirali = eklenen(r.istemler[0], r.istemler[1]);
  assert.match(dSirali, /(sıra|sıralı|mesaj|Senaryo\s+\d+:)/i, 'Senaryo 6: sonraki istem sıra kuralını söyler');

  // mesaj bozuk: numaralar tam ama hiçbir assert mesajı "Senaryo N:" ile başlamıyor
  const MESAJLI = yorum(1) + yorum(2) + `import assert from 'node:assert/strict';\nassert.ok(false, 'davranış yok');\n`;
  const { R: R2, cp: cp2 } = depoKur(BLOK2);
  const r2 = await kos(BLOK2, async () => { writeFileSync(KAPI, MESAJLI); return neden('sure'); }, { R: R2, cp: cp2 });
  assert.equal(r2.sonuc, null, 'Senaryo 6: mesajı etiketsiz kapı reddedilir');
  assert.equal(r2.metrikler.at(-1).neden, 'kapi_senaryo', 'Senaryo 6: etiketsiz mesaj senaryo nedeniyle reddedilir');
  assert.ok(siraDenetle(MESAJLI)?.sorun, 'Senaryo 6: siraDenetle mesaj kuralı sorununu bulur');
  const dMesaj = eklenen(r2.istemler[0], r2.istemler[1]);
  assert.match(dMesaj, /(sıra|sıralı|mesaj|Senaryo\s+\d+:)/i, 'Senaryo 6: sonraki istem mesaj kuralını söyler');
}

console.log('kapi-devam: tamam');
