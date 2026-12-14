// Masaüstü uygulamasının kalıcı ayarı: seçilen proje klasörü. Saf Node; Electron'a bağımlı değildir.
// Ayar dosyası ana.mjs'te app.getPath('userData')/ayar.json olarak verilir.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Paralel tavanı geçerli pozitif tam sayıya indirger; değilse varsayılan 5 döner.
function tavanDeger(deger) {
  return Number.isInteger(deger) && deger > 0 ? deger : 5;
}

// Yük tavanı (398): geçerli pozitif tam sayı; değilse null.
function yukTavanDeger(deger) {
  return Number.isInteger(deger) && deger > 0 ? deger : null;
}

// Ayar dosyasını okur. Dosya yoksa ya da bozuksa proje null döner (hata fırlatmaz).
// otomatikKosu (343): onaylanan plan "Koştur"a basılmadan koşar; varsayılan kapalı.
// paralelTavan (374): aynı anda koşacak story sayısı; geçersizse 5.
// yukTavan (398): koşulara geçen yük tavanı; yok/geçersizse null.
export function ayarOku(dosya) {
  try {
    const veri = JSON.parse(readFileSync(dosya, 'utf8'));
    return {
      proje: typeof veri?.proje === 'string' && veri.proje ? veri.proje : null,
      otomatikKosu: veri?.otomatikKosu === true,
      paralelTavan: tavanDeger(veri?.paralelTavan),
      yukTavan: yukTavanDeger(veri?.yukTavan),
    };
  } catch {
    return { proje: null, otomatikKosu: false, paralelTavan: 5, yukTavan: null };
  }
}

// Ayarı yazar (verilmeyen alan eski değerini korur); üst klasör yoksa oluşturur.
export function ayarYaz(dosya, ayar) {
  mkdirSync(dirname(dosya), { recursive: true });
  const eski = ayarOku(dosya);
  const yeni = {
    proje: ayar && 'proje' in ayar ? ayar.proje ?? null : eski.proje,
    otomatikKosu: ayar && 'otomatikKosu' in ayar ? ayar.otomatikKosu === true : eski.otomatikKosu,
    paralelTavan: ayar && 'paralelTavan' in ayar ? tavanDeger(ayar.paralelTavan) : eski.paralelTavan,
    yukTavan: ayar && 'yukTavan' in ayar ? yukTavanDeger(ayar.yukTavan) : eski.yukTavan,
  };
  writeFileSync(dosya, JSON.stringify(yeni, null, 2) + '\n');
}

// Proje geçerli mi: klasör var ve içinde PLAN.md bulunur.
export function projeGecerli(dizin) {
  if (typeof dizin !== 'string' || !dizin || !existsSync(dizin)) return false;
  try {
    return statSync(dizin).isDirectory() && existsSync(join(dizin, 'PLAN.md'));
  } catch {
    return false;
  }
}
