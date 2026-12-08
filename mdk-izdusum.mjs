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

// Epic iç durumunu PLAN'daki bugünkü `- Durum:` değerine eşler (yeni değer yazmaz).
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
    const bolumBas = cikti.length;
    let durumVar = false;
    while (i < satirlar.length && !/^##\s/.test(satirlar[i])) {
      const alan = satirlar[i].match(/^(\s*-\s+Durum:\s*)(.*)$/);
      if (alan) {
        durumVar = true;
        cikti.push(deger ? `${alan[1]}${deger}` : satirlar[i]);
      } else {
        cikti.push(satirlar[i]);
      }
      i += 1;
    }
    if (deger && !durumVar) cikti.splice(bolumBas, 0, `- Durum: ${deger}`);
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

  const planYolu = join(kok, 'PLAN.md');
  if (existsSync(planYolu)) {
    const onceki = readFileSync(planYolu, 'utf8');
    let yeni = storyIsaretle(onceki, gecenStoryler(durum));
    yeni = epicDurumYaz(yeni, durum);
    if (yeni !== onceki) {
      writeFileSync(planYolu, yeni);
      yollar.push('PLAN.md');
    }
  }

  if (panoYaz(kok, durum)) yollar.push('yapilacaklar.json');

  const arsiv = arsivUygula(kok, { tut: 2 });
  for (const yol of arsiv.yollar || []) {
    if (!yollar.includes(yol)) yollar.push(yol);
  }

  return yollar;
}
