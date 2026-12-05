// Masaüstü uygulamasının kalıcı ayarı: seçilen proje klasörü. Saf Node; Electron'a bağımlı değildir.
// Ayar dosyası ana.mjs'te app.getPath('userData')/ayar.json olarak verilir.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Ayar dosyasını okur. Dosya yoksa ya da bozuksa proje null döner (hata fırlatmaz).
export function ayarOku(dosya) {
  try {
    const veri = JSON.parse(readFileSync(dosya, 'utf8'));
    return { proje: typeof veri?.proje === 'string' && veri.proje ? veri.proje : null };
  } catch {
    return { proje: null };
  }
}

// Ayarı yazar; üst klasör yoksa oluşturur.
export function ayarYaz(dosya, ayar) {
  mkdirSync(dirname(dosya), { recursive: true });
  writeFileSync(dosya, JSON.stringify({ proje: ayar?.proje ?? null }, null, 2) + '\n');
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
