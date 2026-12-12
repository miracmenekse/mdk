// Okunmamış kararları izler; Claude oturumu bunu Monitor ile çalıştırır.
// Kullanım: node karar-bekle.mjs [dizin] [--bir-kez]
//   dizin = "--" ile başlamayan ilk argüman (yoksa ".").
//   --bir-kez: bir kez tara, yaz ve çık (pid dosyası yazmaz).
//   Aksi hâlde: etki/.karar-izleyici'ye pid yazar, her 1 sn tarar;
//   SIGTERM/SIGINT'te pid dosyasını silip çıkar.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kararlar } from './panel/karar.mjs';
import { olaylariOku } from './mdk-olay.mjs';
import { indirge } from './mdk-fsm.mjs';

const argumanlar = process.argv.slice(2);
const birKez = argumanlar.includes('--bir-kez');
const dizinArg = argumanlar.find((a) => !a.startsWith('--'));
const kok = dizinArg ?? '.';

const etki = join(kok, 'etki');
const okunduDosya = join(etki, '.karar-okundu');
const pidDosya = join(etki, '.karar-izleyici');

function isaretOku() {
  if (!existsSync(okunduDosya)) return 0;
  const sayi = Number(readFileSync(okunduDosya, 'utf8').trim());
  return Number.isInteger(sayi) ? sayi : 0;
}

function iletilenler() {
  const kume = new Set();
  try {
    const epicler = indirge(olaylariOku(kok).olaylar).epicler;
    const liste = Array.isArray(epicler) ? epicler : Object.values(epicler || {});
    for (const ep of liste) {
      if (!ep || ep.no === undefined) continue;
      for (const karar of ep.kararlar || []) {
        if (karar?.iletildi) kume.add(`${ep.no}:${karar.ts}`);
      }
    }
  } catch {
    // olay günlüğü okunamazsa hiçbir karar iletilmiş sayılmaz
  }
  return kume;
}

function tara() {
  const isaret = isaretOku();
  const iletildi = iletilenler();
  let enBuyuk = isaret;
  for (const karar of kararlar(kok)) {
    if (!(karar.ts > isaret)) continue;
    if (karar.ts > enBuyuk) enBuyuk = karar.ts;
    if (karar.epic !== undefined && iletildi.has(`${karar.epic}:${karar.ts}`)) continue;
    const metin = typeof karar.metin === 'string' ? karar.metin.replace(/\r?\n/g, ' ') : '';
    const bas = karar.epic !== undefined
      ? `epic ${karar.epic} ${karar.tur}`
      : `adım ${karar.no} ${karar.tur}`;
    process.stdout.write(metin === '' ? `${bas}\n` : `${bas}: ${metin}\n`);
  }
  if (enBuyuk > isaret) {
    mkdirSync(etki, { recursive: true });
    writeFileSync(okunduDosya, String(enBuyuk));
  }
}

function durdur() {
  try {
    if (existsSync(pidDosya)) unlinkSync(pidDosya);
  } catch {
    // silinemezse yine çık
  }
  process.exit(0);
}

if (birKez) {
  tara();
  process.exit(0);
}

mkdirSync(etki, { recursive: true });
writeFileSync(pidDosya, String(process.pid));
process.on('SIGTERM', durdur);
process.on('SIGINT', durdur);
tara();
setInterval(tara, 1000);
