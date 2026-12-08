// Olay günlüğü: .mdk/olaylar.jsonl dosyasına sıralı ve tekrar güvenli kayıt.
// olaylariOku yalnız okur; olayEkle kilit altında tek satır ekler. İçe aktarımda yan etki yok.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kilitAl, kilitBirak } from './mdk-ortak.mjs';

const gunlukYolu = (kok) => join(kok, '.mdk', 'olaylar.jsonl');
const uyu = (ms) => new Promise((coz) => setTimeout(coz, ms));

// (seq, ts, anahtar) sırası; eşit seq li birleşik kayıtlarda ts belirler.
const sirala = (a, b) =>
  a.seq - b.seq || (a.ts ?? 0) - (b.ts ?? 0) || (a.anahtar < b.anahtar ? -1 : a.anahtar > b.anahtar ? 1 : 0);

// Günlüğü çözer: yarım/bozuk satırı atlar ve uyarı döner; yinelenen anahtarı teke indirir.
export function olaylariOku(kok) {
  let ham = '';
  try { ham = readFileSync(gunlukYolu(kok), 'utf8'); } catch { return { olaylar: [], uyari: null }; }

  const olaylar = [];
  let uyari = null;
  for (const satir of ham.split('\n')) {
    if (!satir.trim()) continue;
    let kayit;
    try { kayit = JSON.parse(satir); } catch { uyari = 'yarım olay satırı atlandı'; continue; }
    if (!kayit || typeof kayit !== 'object' || !Number.isInteger(kayit.seq) || typeof kayit.anahtar !== 'string') {
      uyari = 'geçersiz olay satırı atlandı';
      continue;
    }
    olaylar.push(kayit);
  }

  olaylar.sort(sirala);
  const gorulen = new Set();
  const tekil = [];
  for (const olay of olaylar) {
    if (gorulen.has(olay.anahtar)) continue;
    gorulen.add(olay.anahtar);
    tekil.push(olay);
  }
  return { olaylar: tekil, uyari };
}

// 50 ms aralıkla en çok 10 sn kilit bekler.
async function kilitBekle(kok) {
  const dizin = join(kok, '.mdk-log');
  mkdirSync(dizin, { recursive: true });
  // .mdk-log'u gitignore etmeyen projede kilit dosyası ağacı kirletmesin
  const yoksay = join(dizin, '.gitignore');
  if (!existsSync(yoksay)) writeFileSync(yoksay, '*\n');
  const bitis = Date.now() + 10_000;
  for (;;) {
    const kilit = kilitAl(dizin, 'olay');
    if (kilit) return kilit;
    if (Date.now() >= bitis) throw new Error('olay kilidi alınamadı (zaman aşımı)');
    await uyu(50);
  }
}

export async function olayEkle(kok, { tur, varlik, veri, aktor, anahtar }, { beklenenSeq } = {}) {
  mkdirSync(join(kok, '.mdk'), { recursive: true });
  const kilit = await kilitBekle(kok);
  try {
    const { olaylar } = olaylariOku(kok);
    const mevcut = olaylar.find((olay) => olay.anahtar === anahtar);
    if (mevcut) return { seq: mevcut.seq, yeni: false };

    const sonSeq = olaylar.reduce((en, olay) => Math.max(en, olay.seq), 0);
    if (beklenenSeq !== undefined && beklenenSeq !== sonSeq) {
      throw new Error(`olay çakışması: beklenen seq ${beklenenSeq}, son seq ${sonSeq}`);
    }

    const seq = sonSeq + 1;
    const kayit = { seq, ts: Date.now(), tur, varlik, veri: veri ?? {}, aktor, anahtar };
    const yol = gunlukYolu(kok);
    // Yarım kalan son satır varsa yeni kayıt ona yapışmasın.
    let ayirici = '';
    try {
      const onceki = readFileSync(yol, 'utf8');
      if (onceki && !onceki.endsWith('\n')) ayirici = '\n';
    } catch {}
    appendFileSync(yol, ayirici + JSON.stringify(kayit) + '\n');
    return { seq, yeni: true };
  } finally {
    kilitBirak(kilit);
  }
}
