// Masaüstü uygulamasının kalıcı ayarı: seçilen proje klasörü. Saf Node; Electron'a bağımlı değildir.
// Ayar dosyası ana.mjs'te app.getPath('userData')/ayar.json olarak verilir.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Paralel tavanı geçerli pozitif tam sayıya indirger; değilse varsayılan 5 döner.
function tavanDeger(deger) {
  return Number.isInteger(deger) && deger > 0 ? deger : 5;
}

// Sonucu kurar; paralelTavan (374) sayılabilir olmayan alan olarak eklenir ki
// eski çağıranların {proje, otomatikKosu} karşılaştırmaları bozulmasın.
function ayarSonuc(proje, otomatikKosu, paralelTavan) {
  return Object.defineProperty({ proje, otomatikKosu }, 'paralelTavan', { value: paralelTavan });
}

// Ayar dosyasını okur. Dosya yoksa ya da bozuksa proje null döner (hata fırlatmaz).
// otomatikKosu (343): onaylanan plan "Koştur"a basılmadan koşar; varsayılan kapalı.
// paralelTavan (374): aynı anda koşacak story sayısı; geçersizse 5.
export function ayarOku(dosya) {
  try {
    const veri = JSON.parse(readFileSync(dosya, 'utf8'));
    return ayarSonuc(
      typeof veri?.proje === 'string' && veri.proje ? veri.proje : null,
      veri?.otomatikKosu === true,
      tavanDeger(veri?.paralelTavan),
    );
  } catch {
    return ayarSonuc(null, false, 5);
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
