// Plan taslağının yapılandırılması: bağlam, hazır çözüm, senaryolar ve story'ler.
// Saf fonksiyon; yan etki yok. Story çıkarımı mdk-plan-onay.mjs'ten, senaryo ayrımı mdk-senaryo.mjs'ten yeniden kullanılır.
import { planStoryleri, hazirCozumBolumu, kapiKomutlari } from '../mdk-plan-onay.mjs';
import { senaryolar } from '../mdk-senaryo.mjs';

// Başlığı `baslik` olan (2–6 # düzeyi) bölümün gövdesi; yoksa boş metin.
function bolumGovdesi(metin, baslik) {
  const satirlar = String(metin).split(/\r?\n/);
  const hedef = baslik.toLocaleLowerCase('tr');
  const bas = satirlar.findIndex((s) => {
    const m = /^#{1,6}[ \t]+(.+?)[ \t]*$/.exec(s);
    return m !== null && m[1].toLocaleLowerCase('tr') === hedef;
  });
  if (bas < 0) return '';
  let son = satirlar.length;
  for (let i = bas + 1; i < satirlar.length; i++) {
    if (/^#{1,6}[ \t]+/.test(satirlar[i])) { son = i; break; }
  }
  return satirlar.slice(bas + 1, son).join('\n').trim();
}

// Bir senaryo metnini Verilen/olunca/beklenen parçalarına ayırır; ayrılamazsa metni korur.
function senaryoParcala(metin) {
  const m = /^\s*Verilen\s+(.+?)\s*,?\s*olunca\s+(.+?)\s*,?\s*beklenen\s+(.+?)\s*$/i.exec(metin);
  if (!m) return { metin };
  return { verilen: m[1].trim(), olunca: m[2].trim(), beklenen: m[3].trim() };
}

// Story bloğundaki `- Ne:` değeri; yoksa null.
function neBul(blok) {
  const m = /^\s*-\s+Ne:\s*(.*)$/m.exec(blok);
  return m && m[1].trim() ? m[1].trim() : null;
}

// Story nesnesi: no, başlık, Verilen/olunca/beklenen'e ayrılmış kabul, ne, kapı.
function storyYapisi(s) {
  return {
    no: s.no,
    baslik: s.baslik,
    kabul: senaryolar(s.blok).map(senaryoParcala),
    ne: neBul(s.blok),
    kapi: s.kapi ?? null,
  };
}

// Plan metninden yapılandırılmış taslak; eksik Kapı uyarıları `uyarilar` içinde döner.
export function planYapisi(metin) {
  const kaynak = planStoryleri(metin);
  const storyler = kaynak.map(storyYapisi);
  const uyarilar = [];
  for (const s of kaynak) {
    if (!s.kapi) uyarilar.push(`story ${s.no}: Kapı eksik`);
    else if (kapiKomutlari(s.blok).length === 0) uyarilar.push(`story ${s.no}: Kapı komutu ters tırnak içinde olmalı`);
  }
  return {
    baglam: bolumGovdesi(metin, 'bağlam'),
    hazirCozum: hazirCozumBolumu(metin) ?? '',
    senaryolar: senaryolar(metin),
    storyler,
    uyarilar,
  };
}
