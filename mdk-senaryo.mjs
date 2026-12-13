// mdk-senaryo: story kabul satırının senaryolara ayrılması ve kapı testlerinin senaryo kapsamı denetimi.
// Kabul: "Verilen X, olunca Y, beklenen Z; ..." — her ";" parçası bir senaryodur (sıra = numara).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { kapiDosyalari } from './mdk-adim-kapi.mjs';

// bloktaki her "- Kabul:" satırının ";" parçaları, kırpılmış, boşlar atılmış, sırayla
export function senaryolar(blok) {
  const sonuc = [];
  for (const m of blok.matchAll(/^\s*-\s*Kabul:\s*(.*)$/gm))
    for (const parca of m[1].split(';')) {
      const t = parca.trim();
      if (t) sonuc.push(t);
    }
  return sonuc;
}

// "Senaryo N" etiketlerine göre: eksik = 1..sayi'de etiketi olmayanlar, fazla = sayi'den büyük etiketler
export function kapsam(sayi, metin) {
  const etiketler = new Set([...metin.matchAll(/Senaryo\s+(\d+)\b/g)].map((m) => Number(m[1])));
  const eksik = [];
  for (let i = 1; i <= sayi; i++) if (!etiketler.has(i)) eksik.push(i);
  const fazla = [...etiketler].filter((n) => n > sayi).sort((a, b) => a - b);
  return { eksik, fazla };
}

// senaryo varsa kapı dosyalarının (diskte olanların) birleşik metnine göre kapsam denetimi
export function kapsamDenetle(blok, kok = '.') {
  const sayi = senaryolar(blok).length;
  if (sayi === 0) return { gerekli: false, sayi: 0, eksik: [], fazla: [] };
  const kapilar = [...blok.matchAll(/^\s*-\s*Kapı:\s*(.*)$/gm)].map((m) => m[1]);
  const metin = kapiDosyalari(kapilar)
    .filter((f) => existsSync(join(kok, f)))
    .map((f) => readFileSync(join(kok, f), 'utf8'))
    .join('\n');
  return { gerekli: true, sayi, ...kapsam(sayi, metin) };
}

// zorunlu kabul onayı + senaryo kapsamı kapısı: null (geç) ya da { kod, ileti } (dur, model çağrılmaz)
// plan başında "Kabul onayı: zorunlu" yoksa eski davranış (null). Kapı dosyası diskte yoksa yalnız onay denetlenir.
export function senaryoKapisi({ plan, blok, n, kok = '.' }) {
  const ilk = plan.split(/^##\s/m)[0] || '';
  if (!/^Kabul onayı:\s*zorunlu\b/m.test(ilk)) return null;
  if (!/^\s*-\s*Kabul onayı:\s*evet\b/m.test(blok))
    return { kod: 5, ileti: `adım ${n} kabul ölçütleri onay bekliyor (panelde story kartından onayla)` };
  const kapilar = [...blok.matchAll(/^\s*-\s*Kapı:\s*(.*)$/gm)].map((m) => m[1]);
  if (!kapiDosyalari(kapilar).some((f) => existsSync(join(kok, f)))) return null;
  const sd = kapsamDenetle(blok, kok);
  if (sd.gerekli && (sd.eksik.length || sd.fazla.length))
    return { kod: 4, ileti: `adım ${n}: kapı senaryoları kapsamıyor (eksik: ${sd.eksik.join(', ') || 'yok'}; senaryo dışı: ${sd.fazla.join(', ') || 'yok'})` };
  return null;
}

// kapı istemine eklenecek senaryo bölümü; senaryo yoksa boş metin
export function senaryoIstemi(blok) {
  const liste = senaryolar(blok);
  if (liste.length === 0) return '';
  const satirlar = liste.map((s, i) => `Senaryo ${i + 1}: ${s}`);
  return [
    'Kabul senaryoları (her biri numaralı):',
    ...satirlar,
    'Her test vakasının üstüne `// Senaryo N` yorumu koy; her senaryo en az bir vaka; listede olmayan numara kullanma; vaka yalnız o senaryonun beklenenini sınar.',
    'Vakaları senaryo numarası sırasıyla yaz (1, 2, 3 …); numaralar geriye dönmez.',
    'Her assert ya da throw mesajı `Senaryo N:` ile başlasın.',
  ].join('\n');
}

// `// Senaryo N` etiketlerinin ilk görünüşleri artan sırada mı ve her etiket için
// tek/çift/ters tırnakla başlayan `Senaryo N:` mesajı var mı
export function siraDenetle(metin) {
  const yorumlar = [...metin.matchAll(/\/\/\s*Senaryo\s+(\d+)/g)].map((m) => Number(m[1]));
  const ilkler = [];
  const gorulen = new Set();
  for (const n of yorumlar) {
    if (gorulen.has(n)) continue;
    gorulen.add(n);
    ilkler.push(n);
  }
  for (let i = 1; i < ilkler.length; i++)
    if (ilkler[i] < ilkler[i - 1])
      return { sorun: `Senaryo etiketleri sıralı değil: ${ilkler[i - 1]} → ${ilkler[i]}` };
  // assert/throw mesajı olmayan (yalnız process.exit ile kırmızı) kapıda mesaj kuralı uygulanmaz
  const mesajli = /\bassert\.[A-Za-z]+\s*\([^\n]*['"`]|\bthrow\b[^\n]*['"`]/.test(metin);
  if (mesajli)
    for (const n of gorulen)
      if (!new RegExp(`['"\`]Senaryo ${n}:`).test(metin))
        return { sorun: `Senaryo ${n}: hiçbir assert/throw mesajı 'Senaryo ${n}:' ile başlamıyor` };
  return null;
}

// "olunca" ya da "beklenen" içermeyen senaryoların numaraları (Türkçe küçük harf)
export function bicimUyarilari(blok) {
  const uyarilar = [];
  senaryolar(blok).forEach((s, i) => {
    const k = s.toLocaleLowerCase('tr');
    if (!k.includes('olunca') || !k.includes('beklenen')) uyarilar.push(i + 1);
  });
  return uyarilar;
}
