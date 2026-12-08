// Kapı: PLAN adım 320 — olay günlüğü sıralı ve tekrar güvenli bir kayıt olur.
// Geçici projelerde olayEkle / olaylariOku davranışını çalıştırarak sınar.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { olayEkle, olaylariOku } from '../mdk-olay.mjs';

const OLAY_YOLU = fileURLToPath(new URL('../mdk-olay.mjs', import.meta.url));

const gecici = () => mkdtempSync(join(tmpdir(), 'mdk-olay-'));
const gunluk = (kok) => join(kok, '.mdk', 'olaylar.jsonl');
const satirlar = (kok) => readFileSync(gunluk(kok), 'utf8').split('\n').filter(Boolean);
const kayitlar = (kok) => satirlar(kok).map((s) => JSON.parse(s));

// (seq, ts, anahtar) sırası
const sirala = (a, b) =>
  a.seq - b.seq || a.ts - b.ts || (a.anahtar < b.anahtar ? -1 : a.anahtar > b.anahtar ? 1 : 0);

const olay = (anahtar, ek = {}) => ({ tur: 'test', varlik: 'epik:1', veri: {}, aktor: 'kod', anahtar, ...ek });

// Senaryo 1: boş projeye ilk olay → .mdk/olaylar.jsonl oluşur, seq 1 ile yazılır.
{
  const kok = gecici();
  const sonuc = await olayEkle(kok, olay('ilk'));
  assert.equal(sonuc.seq, 1, 'ilk olayın seq i 1 olmalı');
  assert.equal(sonuc.yeni, true, 'ilk ekleme yeni olmalı');
  assert.ok(existsSync(gunluk(kok)), '.mdk/olaylar.jsonl oluşmalı');
  const kayit = kayitlar(kok);
  assert.equal(kayit.length, 1, 'tek satır yazılmalı');
  assert.equal(kayit[0].seq, 1, 'satırdaki seq 1 olmalı');
  assert.equal(kayit[0].anahtar, 'ilk', 'anahtar korunmalı');
}

// Senaryo 2: aynı anahtarlı olay ikinci kez → yeni satır yok, ilk olayın seq i döner.
{
  const kok = gecici();
  const ilk = await olayEkle(kok, olay('tek'));
  const ikinci = await olayEkle(kok, olay('tek', { veri: { farkli: true } }));
  assert.equal(ikinci.seq, ilk.seq, 'aynı anahtarda ilk seq dönmeli');
  assert.equal(ikinci.yeni, false, 'tekrarda yeni false olmalı');
  assert.equal(kayitlar(kok).length, 1, 'tekrar için yeni satır yazılmamalı');
}

// Senaryo 3: beklenen seq son seq ile uyuşmazsa → "çakışma" hatası, dosya değişmez.
{
  const kok = gecici();
  await olayEkle(kok, olay('ilk'));
  const once = readFileSync(gunluk(kok), 'utf8');
  let hata = null;
  try {
    await olayEkle(kok, olay('ikinci'), { beklenenSeq: 5 });
  } catch (e) {
    hata = e;
  }
  assert.ok(hata, 'uyuşmayan beklenenSeq hata fırlatmalı');
  assert.match(String(hata.message), /çakışma/i, 'hata iletisi çakışma içermeli');
  assert.equal(readFileSync(gunluk(kok), 'utf8'), once, 'çakışmada dosya değişmemeli');
}

// Senaryo 4: son satır yarım (çökme) → yarım satır atlanır, uyarı döner.
{
  const kok = gecici();
  await olayEkle(kok, olay('bir'));
  await olayEkle(kok, olay('iki'));
  appendFileSync(gunluk(kok), '{"seq":3,"ts":');
  const sonuc = olaylariOku(kok);
  assert.equal(sonuc.olaylar.length, 2, 'yarım satır atlanmalı');
  assert.ok(sonuc.uyari, 'yarım satır için uyarı dönmeli');
  assert.ok(sonuc.olaylar.every((e) => Number.isInteger(e.seq)), 'yalnız geçerli olaylar dönmeli');
}

// Senaryo 5: iki süreç aynı anda 20 şer olay ekler → seq ler tekil ve ardışık 1..40.
{
  const kok = gecici();
  const betik = `(async () => {
    const { olayEkle } = await import(process.env.OLAY_MODUL);
    for (let i = 0; i < 20; i++) {
      await olayEkle(process.env.OLAY_KOK, {
        tur: 'test', varlik: 'epik:1', veri: { i }, aktor: 'kod', anahtar: process.env.OLAY_ONEK + i,
      });
    }
  })().catch((e) => { console.error(e); process.exit(1); });`;
  const kos = (onek) =>
    new Promise((coz) => {
      const cocuk = spawn(process.execPath, ['-e', betik], {
        env: { ...process.env, OLAY_MODUL: pathToFileURL(OLAY_YOLU).href, OLAY_KOK: kok, OLAY_ONEK: onek },
        stdio: ['ignore', 'ignore', 'pipe'],
      });
      let hata = '';
      cocuk.stderr.on('data', (d) => { hata += d; });
      cocuk.on('exit', (kod) => coz({ kod, hata }));
    });
  const [a, b] = await Promise.all([kos('a'), kos('b')]);
  assert.equal(a.kod, 0, `birinci süreç başarısız: ${a.hata}`);
  assert.equal(b.kod, 0, `ikinci süreç başarısız: ${b.hata}`);
  const seqler = kayitlar(kok).map((e) => e.seq).sort((x, y) => x - y);
  assert.equal(seqler.length, 40, 'kırk olay yazılmalı');
  assert.deepEqual(seqler, Array.from({ length: 40 }, (_, i) => i + 1), 'seq ler tekil ve ardışık 1..40 olmalı');
}

// Senaryo 6: iki makinenin birleşmesi → (seq, ts, anahtar) sırası, yinelenen anahtar tek,
// sonraki ekleme en büyük seq + 1.
{
  const kok = gecici();
  mkdirSync(join(kok, '.mdk'), { recursive: true });
  const birlesik = [
    { seq: 1, ts: 10, tur: 'a', varlik: 'v1', veri: {}, aktor: 'kod', anahtar: 'dup' },
    { seq: 2, ts: 20, tur: 'b', varlik: 'v2', veri: {}, aktor: 'kod', anahtar: 'p' },
    { seq: 2, ts: 30, tur: 'c', varlik: 'v3', veri: {}, aktor: 'insan', anahtar: 'q' },
    { seq: 3, ts: 40, tur: 'a', varlik: 'v1', veri: {}, aktor: 'kod', anahtar: 'dup' },
    { seq: 4, ts: 50, tur: 'd', varlik: 'v4', veri: {}, aktor: 'kod', anahtar: 'r' },
  ];
  writeFileSync(gunluk(kok), birlesik.map((e) => JSON.stringify(e)).join('\n') + '\n');
  const { olaylar } = olaylariOku(kok);
  assert.equal(olaylar.length, 4, 'yinelenen anahtar teke inmeli');
  assert.equal(olaylar.filter((e) => e.anahtar === 'dup').length, 1, 'yinelenen anahtar tek kalmalı');
  assert.ok(olaylar.every((e, i) => i === 0 || sirala(olaylar[i - 1], e) <= 0), 'sıra (seq, ts, anahtar) ile belirlenmeli');
  assert.deepEqual(olaylar.filter((e) => e.seq === 2).map((e) => e.anahtar), ['p', 'q'], 'aynı seq li olaylar ts ile sıralanmalı');
  const sonraki = await olayEkle(kok, olay('w'));
  assert.equal(sonraki.seq, 5, 'sonraki ekleme en büyük seq + 1 almalı');
}

console.log('mdk-olay.test ok');
