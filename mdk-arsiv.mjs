// Bitmiş Epic'leri PLAN.md'den PLAN-gecmis.md'ye taşır; plan dosyası küçülür.
// Kullanım: node mdk-arsiv.mjs [kök=.] [--tut N]
// Yerinde kalır: baş kısım, açık Epic'ler, adımsız Epic'ler, son N adım içeren Epic (varsayılan 2).
// Commit etmez. Arşiv yalnız sonuna eklenerek büyür.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ARSIV = 'PLAN-gecmis.md';

const EPIC_BASLIK = /^## (Epic|Faz) /;
const ACIK_ADIM = /^- \[ \] \d+\./m;
const BITMIS_ADIM = /^- \[x\] \d+\./m;

// Metni `## ` başlıklı bölümlere ayırır. Bölüm satırları özgün sırayla tutulur; ilk bölüm baş kısımdır.
function bolumle(metin) {
  const satirlar = metin.split('\n');
  const bolumler = [];
  let mevcut = { satirlar: [], baslik: null };
  bolumler.push(mevcut);
  for (const satir of satirlar) {
    if (satir.startsWith('## ')) {
      mevcut = { satirlar: [], baslik: satir };
      bolumler.push(mevcut);
    }
    mevcut.satirlar.push(satir);
  }
  return bolumler.map((b) => {
    const govde = b.satirlar.join('\n');
    return {
      baslik: b.baslik,
      metin: govde,
      epic: b.baslik !== null && EPIC_BASLIK.test(b.baslik),
      adimli: BITMIS_ADIM.test(govde) || ACIK_ADIM.test(govde),
      // İptal edilmiş Epic adımsız olsa da bitmiş sayılır ve arşive taşınır.
      bitmis: /^\s*-\s+Durum:\s*iptal\s*$/m.test(govde) || (BITMIS_ADIM.test(govde) && !ACIK_ADIM.test(govde)),
      satirlar: b.satirlar,
    };
  });
}

export function arsivle(metin, { tut = 2 } = {}) {
  const bolumler = bolumle(metin);
  // Son `tut` adım içeren Epic bölümü (açık olanlar da dahil) yerinde kalır
  const adimliEpicler = bolumler.filter((b) => b.epic && b.adimli);
  const korunan = new Set(adimliEpicler.slice(Math.max(0, adimliEpicler.length - tut)));
  const tasinacak = bolumler.filter((b) => b.epic && b.bitmis && !korunan.has(b));
  const tasinan = tasinacak.map((b) => b.metin);
  const adlar = tasinacak.map((b) => b.baslik);
  const kalan = bolumler.filter((b) => !tasinacak.includes(b)).flatMap((b) => b.satirlar).join('\n');
  return { kalan, tasinan, adlar };
}

// PLAN.md metni; arşiv varsa ilk `# ` satırı atılıp sonuna eklenir (okuyucu için tek metin)
export function tumPlanMetni(kok) {
  const plan = readFileSync(join(kok, 'PLAN.md'), 'utf8');
  const arsivYolu = join(kok, ARSIV);
  if (!existsSync(arsivYolu)) return plan;
  const satirlar = readFileSync(arsivYolu, 'utf8').split('\n');
  const ilk = satirlar.findIndex((s) => s.startsWith('# '));
  if (ilk >= 0) satirlar.splice(ilk, 1);
  // Panel sırası korunsun: arşiv, planda kalan ilk Epic/Faz bölümünün önüne (yoksa "Sonraki iyileştirmeler"in önüne) girer
  const arsivMetni = satirlar.join('\n').replace(/^\n+/, '').replace(/\n*$/, '\n\n');
  const planSatir = plan.split('\n');
  let yer = planSatir.findIndex((s) => /^## (Epic|Faz) /.test(s));
  if (yer < 0) yer = planSatir.findIndex((s) => /^## Sonraki iyileştirmeler/.test(s));
  if (yer < 0) {
    const p = plan.endsWith('\n') ? plan : `${plan}\n`;
    return p + arsivMetni;
  }
  return [...planSatir.slice(0, yer), arsivMetni + planSatir.slice(yer).join('\n')].join('\n');
}

// PLAN.md'deki bitmiş Epic'leri PLAN-gecmis.md'ye taşır; değişen yolları döndürür.
export function arsivUygula(kok, { tut = 2 } = {}) {
  const planYolu = join(kok, 'PLAN.md');
  if (!existsSync(planYolu)) return { kod: 4, yollar: [], tasinan: 0 };

  const { kalan, tasinan } = arsivle(readFileSync(planYolu, 'utf8'), { tut });
  if (tasinan.length === 0) return { kod: 0, yollar: [], tasinan: 0 };

  const arsivYolu = join(kok, ARSIV);
  let arsiv = existsSync(arsivYolu)
    ? readFileSync(arsivYolu, 'utf8')
    : "# PLAN geçmişi (mdk-arsiv.mjs; bitmiş Epic'ler)\n";
  if (!arsiv.endsWith('\n')) arsiv += '\n';
  // Önce arşiv, sonra plan: aradaki kesintide Epic kaybolmaz, en fazla çift kalır
  writeFileSync(arsivYolu, arsiv + tasinan.join('\n'));
  writeFileSync(planYolu, kalan);
  return { kod: 0, yollar: ['PLAN.md', ARSIV], tasinan: tasinan.length };
}

function calistir(argv) {
  let kok = '.';
  let tut = 2;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--tut') {
      tut = Number(argv[++i]);
      if (!Number.isInteger(tut) || tut < 0) {
        process.stderr.write('--tut 0 ya da pozitif tam sayı olmalı\n');
        return 2;
      }
    } else {
      kok = argv[i];
    }
  }
  if (!existsSync(join(kok, 'PLAN.md'))) {
    process.stderr.write('PLAN.md yok\n');
    return 4;
  }
  const sonuc = arsivUygula(kok, { tut });
  if (sonuc.tasinan === 0) {
    process.stdout.write('taşınacak Epic yok\n');
    return 0;
  }
  process.stdout.write(`taşındı: ${sonuc.tasinan} Epic\n`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exitCode = calistir(process.argv.slice(2));
}
