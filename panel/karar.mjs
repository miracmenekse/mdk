import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const TURLER = ['onay', 'red', 'yorum'];

const ikiHane = (n) => String(n).padStart(2, '0');

// is.md metnine karar satırını ekler: `## Kararlar` bölümü yoksa açar, varsa bölüm sonuna yazar.
export function isMdKararSatiri(metin, karar) {
  const d = new Date(karar.ts);
  const damga = `${d.getFullYear()}-${ikiHane(d.getMonth() + 1)}-${ikiHane(d.getDate())} ${ikiHane(d.getHours())}:${ikiHane(d.getMinutes())}`;
  const yazi = typeof karar.metin === 'string' ? karar.metin.replace(/\r?\n/g, ' ') : '';
  const satir = `- ${damga} · ${karar.tur ?? ''}${yazi ? ': ' + yazi : ''}`;

  const temel = typeof metin === 'string' ? metin : '';
  const bitisli = temel === '' || temel.endsWith('\n') ? temel : temel + '\n';
  const bas = bitisli.lastIndexOf('## Kararlar');
  if (bas < 0) {
    return `${bitisli}${bitisli === '' ? '' : '\n'}## Kararlar\n${satir}\n`;
  }

  const baslikSonu = bitisli.indexOf('\n', bas);
  const bolum = bitisli.slice(baslikSonu + 1);
  const sonraki = bolum.search(/^## /m);
  if (sonraki < 0) return `${bitisli}${satir}\n`;

  const ekle = bitisli.slice(0, baslikSonu + 1 + sonraki);
  const kalan = bitisli.slice(baslikSonu + 1 + sonraki);
  return `${ekle}${ekle.endsWith('\n') ? '' : '\n'}${satir}\n${kalan}`;
}

export function kararEkle(kok, girdi, simdi = Date.now()) {
  if (girdi === null || typeof girdi !== 'object' || Array.isArray(girdi)) {
    throw new Error('karar bir nesne olmalı');
  }

  const { no, epic, tur } = girdi;
  const noVar = no !== undefined;
  const epicVar = epic !== undefined;
  if (noVar && epicVar) {
    throw new Error("no ile epic ikisi birden olamaz");
  }
  if (!noVar && !epicVar) {
    throw new Error('no ya da epic gerekli');
  }
  if (noVar && (!Number.isInteger(no) || no <= 0)) {
    throw new Error('no pozitif tam sayı olmalı');
  }
  if (epicVar && (typeof epic !== 'string' || !/^[0-9.]{1,20}$/.test(epic))) {
    throw new Error('epic 1-20 karakter ve yalnız rakam/nokta olmalı');
  }
  if (typeof tur !== 'string' || !(TURLER.includes(tur) || (epicVar && tur === 'figma'))) {
    throw new Error("tur 'onay', 'red', 'yorum' ya da epic ile 'figma' olmalı");
  }

  let metin = '';
  if (girdi.metin !== undefined) {
    if (typeof girdi.metin !== 'string') {
      throw new Error('metin yazı olmalı');
    }
    metin = girdi.metin.trim();
  }
  if ((tur === 'red' || tur === 'yorum') && metin === '') {
    throw new Error(`${tur} için metin gerekli`);
  }

  const karar = noVar ? { ts: simdi, no, tur, metin } : { ts: simdi, epic, tur, metin };
  const dizin = join(kok, 'etki');
  mkdirSync(dizin, { recursive: true });
  appendFileSync(join(dizin, 'kararlar.jsonl'), JSON.stringify(karar) + '\n');
  return karar;
}

export function kararlar(kok) {
  const dosya = join(kok, 'etki', 'kararlar.jsonl');
  if (!existsSync(dosya)) return [];
  const sonuc = [];
  for (const satir of readFileSync(dosya, 'utf8').split('\n')) {
    if (satir.trim() === '') continue;
    try {
      sonuc.push(JSON.parse(satir));
    } catch {
      // bozuk satır atlanır
    }
  }
  return sonuc;
}
