// Masaüstü uygulamasının kalıcı ayarı: seçilen proje klasörü. Saf Node; Electron'a bağımlı değildir.
// Ayar dosyası ana.mjs'te app.getPath('userData')/ayar.json olarak verilir.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Ayar dosyasını okur. Dosya yoksa ya da bozuksa proje null döner (hata fırlatmaz).
// otomatikKosu (343): onaylanan plan "Koştur"a basılmadan koşar; varsayılan kapalı.
export function ayarOku(dosya) {
  try {
    const veri = JSON.parse(readFileSync(dosya, 'utf8'));
    return { proje: typeof veri?.proje === 'string' && veri.proje ? veri.proje : null, otomatikKosu: veri?.otomatikKosu === true };
  } catch {
    return { proje: null, otomatikKosu: false };
  }
}

// Ayarı yazar (verilmeyen alan eski değerini korur); üst klasör yoksa oluşturur.
export function ayarYaz(dosya, ayar) {
  mkdirSync(dirname(dosya), { recursive: true });
  const eski = ayarOku(dosya);
  const yeni = {
    proje: ayar && 'proje' in ayar ? ayar.proje ?? null : eski.proje,
    otomatikKosu: ayar && 'otomatikKosu' in ayar ? ayar.otomatikKosu === true : eski.otomatikKosu,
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
