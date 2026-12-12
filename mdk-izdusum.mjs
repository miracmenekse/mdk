// İzdüşüm: olay durumundan PLAN.md, yapilacaklar.json ve arşiv kendiliğinden yazılır.
// Yalnız değişen dosya yazılır; ikinci koşu bayt üretmez.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { planDurumu } from './mdk-fsm.mjs';
import { arsivUygula } from './mdk-arsiv.mjs';

const sayi = (x) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

const kayitlar = (m) => (Array.isArray(m) ? m : Object.values(m || {}));

// Geçmiş story'lerin numaraları.
function gecenStoryler(durum) {
  const gecen = new Set();
  for (const story of kayitlar(durum?.storyler)) {
    if (story && (story.durum === 'gecti' || story.durum === 'birlesti')) {
      const no = sayi(story.no);
      if (no !== null) gecen.add(no);
    }
  }
  return gecen;
}

// Geçen story'lerin `- [ ] N.` satırını `- [x] N.` yapar; diğer satırlara dokunmaz.
function storyIsaretle(metin, gecen) {
  if (gecen.size === 0) return metin;
  return metin
    .split('\n')
    .map((satir) => {
      const m = satir.match(/^(\s*-\s+)\[([ xX])\]\s+(\d+)\.(.*)$/);
      if (!m) return satir;
      const no = sayi(m[3]);
      if (no === null || !gecen.has(no) || m[2].toLowerCase() === 'x') return satir;
      return `${m[1]}[x] ${m[3]}.${m[4]}`;
    })
    .join('\n');
}

// Epic iç durumunu PLAN'daki bugünkü `- Durum:` değerine eşler. Yalnız var olan `- Durum:` satırını
// değiştirir; satırı olmayan Epic'e satır eklemez (bayt bayt eski PLAN korunur).
function epicDurumYaz(metin, durum) {
  const esleme = new Map();
  for (const epic of kayitlar(durum?.epicler)) {
    const no = sayi(epic?.no);
    if (no !== null && epic?.durum) esleme.set(no, planDurumu(epic.durum));
  }
  if (esleme.size === 0) return metin;

  const satirlar = metin.split('\n');
  const cikti = [];
  let i = 0;
  while (i < satirlar.length) {
    const satir = satirlar[i];
    cikti.push(satir);
    i += 1;

    const baslik = satir.match(/^##\s+(?:Epic|Faz)\s+(\d+)\b/);
    if (!baslik) continue;

    const deger = esleme.get(sayi(baslik[1])) || null;
    while (i < satirlar.length && !/^##\s/.test(satirlar[i])) {
      const alan = satirlar[i].match(/^(\s*-\s+Durum:\s*)(.*)$/);
      cikti.push(alan && deger ? `${alan[1]}${deger}` : satirlar[i]);
      i += 1;
    }
  }
  return cikti.join('\n');
}

// Tamamlanan Epic'lerin panodaki maddesini "bitti" yapar; pano yoksa sessizce atlar.
function panoYaz(kok, durum) {
  const yol = join(kok, 'yapilacaklar.json');
  if (!existsSync(yol)) return false;

  let liste;
  try {
    liste = JSON.parse(readFileSync(yol, 'utf8'));
  } catch {
    return false;
  }
  if (!Array.isArray(liste)) return false;

  const biten = new Set();
  for (const epic of kayitlar(durum?.epicler)) {
    const id = sayi(epic?.pano);
    if (id !== null && (epic.durum === 'tamamlandi' || epic.durum === 'arsiv')) biten.add(id);
  }
  for (const pano of kayitlar(durum?.pano)) {
    const id = sayi(pano?.id);
    if (id !== null && pano.durum === 'bitti') biten.add(id);
  }

  let degisti = false;
  for (const madde of liste) {
    if (!madde || typeof madde !== 'object') continue;
    if (biten.has(sayi(madde.id)) && madde.durum !== 'bitti') {
      madde.durum = 'bitti';
      degisti = true;
    }
  }
  if (!degisti) return false;

  writeFileSync(yol, JSON.stringify(liste, null, 2));
  return true;
}

// Durumu PLAN.md, yapilacaklar.json ve PLAN-gecmis.md'ye yazar; değişen yolları döndürür.
export async function izdusumUygula(kok, durum) {
  const yollar = [];
  const ekle = (y) => { if (!yollar.includes(y)) yollar.push(y); };

  const planYolu = join(kok, 'PLAN.md');
  // 1) Geçen story'leri [x] işaretle; arşiv bitmiş story'leri bununla tanır.
  if (existsSync(planYolu)) {
    const onceki = readFileSync(planYolu, 'utf8');
    const yeni = storyIsaretle(onceki, gecenStoryler(durum));
    if (yeni !== onceki) {
      writeFileSync(planYolu, yeni);
      ekle('PLAN.md');
    }
  }

  // 2) Arşiv, Epic durumu yazılmadan önce çalışır: aynı olayla yeni iptal edilen story'siz Epic
  //    PLAN'dan hemen düşmesin, `- Durum: iptal` görünsün; sonraki izdüşümde arşive taşınır.
  const arsiv = arsivUygula(kok, { tut: 2 });
  for (const yol of arsiv.yollar || []) ekle(yol);

  // 3) Epic durumunu arşivden sonra güncel PLAN metnine yaz.
  if (existsSync(planYolu)) {
    const onceki = readFileSync(planYolu, 'utf8');
    const yeni = epicDurumYaz(onceki, durum);
    if (yeni !== onceki) {
      writeFileSync(planYolu, yeni);
      ekle('PLAN.md');
    }
  }

  if (panoYaz(kok, durum)) ekle('yapilacaklar.json');

  return yollar;
}

// ---------------------------------------------------------------------------
// PLAN.md tam izdüşüm (342): PLAN.md kayıpsız bloklara bölünür; olaylar blok metinlerini ve sırasını taşır.
// Bloklar: "bas" (ilk `## `'e kadar), "epic:N" (Epic başlığından ilk story'ye), "story:N" (story satırı ve altı,
// yalnız Epic bölümlerinde), "bolum:<başlık>" (Epic dışı `## ` bölümü). Yinelenen kimliğe "#2", "#3" eklenir.
// Blokların art arda eklenmesi dosyanın kendisidir (bayt bayt).
const EPIC_BASLIK = /^## (?:Epic|Faz) (\d+)\b/;
const STORY_SATIR = /^- \[[ xX]\] (\d+)\./;

export function planBloklari(metin) {
  const satirlar = String(metin ?? '').split(/(?<=\n)/); // satır sonları korunur
  const bloklar = [];
  const gorulen = new Map();
  const yeni = (kimlik) => {
    const n = (gorulen.get(kimlik) || 0) + 1;
    gorulen.set(kimlik, n);
    bloklar.push({ kimlik: n === 1 ? kimlik : `${kimlik}#${n}`, metin: '' });
  };
  yeni('bas');
  let epicte = false;
  for (const s of satirlar) {
    const e = s.match(EPIC_BASLIK);
    if (e) { epicte = true; yeni(`epic:${e[1]}`); }
    else if (s.startsWith('## ')) { epicte = false; yeni(`bolum:${s.slice(3).trim()}`); }
    else if (epicte && STORY_SATIR.test(s)) yeni(`story:${s.match(STORY_SATIR)[1]}`);
    bloklar[bloklar.length - 1].metin += s;
  }
  return bloklar;
}

// Olay durumundaki bloklardan PLAN.md metni; blok kaydı yoksa null.
export function planUret(durum) {
  const p = durum?.plan;
  if (!p || !Array.isArray(p.sira)) return null;
  return p.sira.map((k) => p.bloklar?.[k] ?? '').join('');
}

// Diskteki PLAN.md ile olay durumu arasındaki fark: { sira: bool, bloklar: [kimlik] } (blok kaydı yoksa null)
export function planFarki(metin, durum) {
  const p = durum?.plan;
  if (!p || !Array.isArray(p.sira)) return null;
  const disk = planBloklari(metin);
  const diskSira = disk.map((b) => b.kimlik);
  const farkli = disk.filter((b) => (p.bloklar?.[b.kimlik] ?? null) !== b.metin).map((b) => b.kimlik);
  for (const k of p.sira) if (!diskSira.includes(k)) farkli.push(k);
  return { sira: diskSira.join('\n') !== p.sira.join('\n'), bloklar: [...new Set(farkli)] };
}
