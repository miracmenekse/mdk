// Yapılacaklar listesi: saf işlevler + yapilacaklar.json okuma/yazma (kökte, git'te izlenir).
// Öğe: { id, baslik, not, durum: bekliyor|ertelendi|bitti, epic: null|no, ts }.
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const DURUMLAR = ['bekliyor', 'ertelendi', 'bitti'];

export function yapilacakOku(dir) {
  try {
    const liste = JSON.parse(readFileSync(join(dir, 'yapilacaklar.json'), 'utf8'));
    return Array.isArray(liste) ? liste : [];
  } catch {
    return [];
  }
}

// Ham metnin ilk boş olmayan satırından tek satırlık, en çok 80 karakterlik başlık üretir.
export function ozetBaslik(metin) {
  const ilk = String(metin ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .find(Boolean) || '';
  const tek = ilk.replace(/\s+/g, ' ').trim();
  if (tek.length <= 80) return tek;
  let kes = tek.slice(0, 79);
  const bosluk = kes.lastIndexOf(' ');
  if (bosluk > 0) kes = kes.slice(0, bosluk);
  return kes.trimEnd() + '…';
}

export function yapilacakEkle(liste, { baslik, not, ekler } = {}, ts) {
  const ham = String(baslik ?? '');
  const ekListe = Array.isArray(ekler) ? ekler.filter((e) => e && typeof e === 'string') : [];
  let b = ozetBaslik(ham);
  if (!b && ekListe.length) b = `Ek: ${basename(String(ekListe[0]))}`;
  if (!b) throw new Error('İstek boş olamaz');
  let n = String(not ?? '');
  const cokSatirli = /[\r\n]/.test(ham);
  if (cokSatirli || (!n && ham.trim() !== b)) n = n ? `${ham}\n\n${n}` : ham;
  const id = Math.max(0, ...liste.map((o) => o.id)) + 1;
  const oge = { id, baslik: b, not: n, durum: 'bekliyor', epic: null, ts };
  if (ekListe.length) oge.ekler = ekListe;
  return [...liste, oge];
}

// Ekleri yapilacak-ek/<id>/ altına güvenli adlarla yazar; depo köküne göre yolları döndürür.
export function yapilacakEkYaz(dir, id, ekler) {
  const liste = Array.isArray(ekler) ? ekler.filter((e) => e && e.ad != null) : [];
  if (!liste.length) return [];
  const hedef = join(dir, 'yapilacak-ek', String(id));
  mkdirSync(hedef, { recursive: true });
  const kullanilan = new Set();
  const yollar = [];
  for (const ek of liste) {
    let ham = basename(String(ek.ad)).replace(/[^\w.-]+/g, '_');
    if (!ham || ham === '.' || ham === '..') ham = 'ek';
    const nokta = ham.lastIndexOf('.');
    const kok = nokta > 0 ? ham.slice(0, nokta) : ham;
    const uzanti = nokta > 0 ? ham.slice(nokta) : '';
    let ad = ham;
    let sayac = 2;
    while (kullanilan.has(ad) || existsSync(join(hedef, ad))) {
      ad = `${kok}-${sayac}${uzanti}`;
      sayac += 1;
    }
    kullanilan.add(ad);
    writeFileSync(join(hedef, ad), Buffer.from(String(ek.veri ?? ''), 'base64'));
    yollar.push(`yapilacak-ek/${id}/${ad}`);
  }
  return yollar;
}

export function yapilacakDurum(liste, id, durum) {
  if (!DURUMLAR.includes(durum)) throw new Error('geçersiz durum');
  if (!liste.some((o) => o.id === id)) throw new Error('iş bulunamadı');
  return liste.map((o) => (o.id === id ? { ...o, durum } : o));
}

export function yapilacakTasi(liste, id, yon) {
  if (yon !== -1 && yon !== 1) throw new Error('yön -1 ya da 1 olmalı');
  const i = liste.findIndex((o) => o.id === id);
  if (i < 0) throw new Error('iş bulunamadı');
  const j = i + (yon < 0 ? -1 : 1);
  if (j < 0 || j >= liste.length) return [...liste];
  const sonuc = [...liste];
  [sonuc[i], sonuc[j]] = [sonuc[j], sonuc[i]];
  return sonuc;
}

export function yapilacakSil(liste, id) {
  if (!liste.some((o) => o.id === id)) throw new Error('iş bulunamadı');
  return liste.filter((o) => o.id !== id);
}

export function yapilacakYaz(dir, liste) {
  const yol = join(dir, 'yapilacaklar.json');
  const gecici = `${yol}.${process.pid}.tmp`;
  writeFileSync(gecici, JSON.stringify(liste, null, 2) + '\n');
  renameSync(gecici, yol);
}
