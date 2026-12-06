// Sadelik öngörüsü: plandaki `## Sadelik öngörüsü` bölümünü okur, seviyesini hesaplar.
// Saf işlevler; içe aktarımda yan etki yok. Kullanım (mdk-epic.mjs plan-onay):
//   ongoruOku(planMetni) → { kullanici, kod, sadelestirme, govde } | null | { hata }
//   seviye(o)            → { kullanici, kod, genel }   ('dusuk' | 'orta' | 'yuksek')
//   ongoruSatiri(o)      → 'Sadelik öngörüsü: orta · kullanıcıya yeni 2 · kod ~330 satır, +1 dosya, +0 bağımlılık'

const ETIKET = { dusuk: 'düşük', orta: 'orta', yuksek: 'yüksek' };

export const ORNEK_BOLUM = [
  '## Sadelik öngörüsü',
  '- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: …)',
  '- Kod: dosya 2, satır ~120, yeni dosya 0, yeni bağımlılık 0',
  '- Sadeleştirme: … (yüksek seviyede zorunlu)',
].join('\n');

// Bölüm gövdesinden `ad N` parçalarını virgüllerle ayırıp eşler; eşleşmeyen anahtar null kalır.
function parcalar(satir, anahtarlar) {
  const sonuc = {};
  for (const parca of satir.split(',')) {
    const s = parca.trim().toLocaleLowerCase('tr');
    for (const [ad, re] of anahtarlar) {
      const m = s.match(re);
      if (m && sonuc[ad] === undefined) sonuc[ad] = Number(m[1]);
    }
  }
  return sonuc;
}

const KULLANICI_ANAHTAR = [
  ['ekran', /^ekran (\d+)/],
  ['dugme', /^düğme\/karar (\d+)/],
  ['terim', /^terim (\d+)/],
  ['durum', /^durum (\d+)/],
];
const KOD_ANAHTAR = [
  ['yeniDosya', /^yeni dosya (\d+)/],
  ['bagimlilik', /^yeni bağımlılık (\d+)/],
  ['dosya', /^dosya (\d+)/],
  ['satir', /^satır ~?(\d+)/],
];

export function ongoruOku(metin) {
  const satirlar = String(metin ?? '').split(/\r?\n/);
  const i = satirlar.findIndex((s) => /^#{2,3}[ \t]+sadelik öngörüsü[ \t\r]*$/.test(s.toLocaleLowerCase('tr')));
  if (i < 0) return null;
  let son = satirlar.length;
  for (let j = i + 1; j < satirlar.length; j++) {
    if (/^#/.test(satirlar[j])) { son = j; break; }
  }
  const govdeSatirlari = satirlar.slice(i + 1, son).filter((s) => s.trim());
  const govde = govdeSatirlari.join('\n');
  const bul = (on) => govdeSatirlari.find((s) => s.trim().toLocaleLowerCase('tr').startsWith(on));
  const kulSatir = bul('- kullanıcıya yeni:');
  const kodSatir = bul('- kod:');
  const sadeSatir = bul('- sadeleştirme:');
  const sadelestirme = sadeSatir ? sadeSatir.slice(sadeSatir.indexOf(':') + 1).trim() || null : null;
  if (!kulSatir || !kodSatir) {
    return { hata: 'Sadelik öngörüsü bölümünde "- Kullanıcıya yeni:" ve "- Kod:" satırları olmalı' };
  }
  const kullanici = parcalar(kulSatir.slice(kulSatir.indexOf(':') + 1), KULLANICI_ANAHTAR);
  const kod = parcalar(kodSatir.slice(kodSatir.indexOf(':') + 1), KOD_ANAHTAR);
  const eksik = [...KULLANICI_ANAHTAR.map(([a]) => a).filter((a) => kullanici[a] === undefined).map((a) => `kullanıcıya yeni: ${a}`),
    ...KOD_ANAHTAR.map(([a]) => a).filter((a) => kod[a] === undefined).map((a) => `kod: ${a}`)];
  if (eksik.length) return { hata: `Sadelik öngörüsü sayısı okunamadı (${eksik.join(', ')})` };
  const sayi = (o, a) => o[a] ?? 0;
  return {
    kullanici: { ekran: sayi(kullanici, 'ekran'), dugme: sayi(kullanici, 'dugme'), terim: sayi(kullanici, 'terim'), durum: sayi(kullanici, 'durum') },
    kod: { dosya: kod.dosya, satir: kod.satir, yeniDosya: kod.yeniDosya, bagimlilik: kod.bagimlilik },
    sadelestirme,
    govde,
  };
}

export function seviye({ kullanici, kod }) {
  const toplam = kullanici.ekran + kullanici.dugme + kullanici.terim + kullanici.durum;
  const kulSev = toplam <= 2 ? 'dusuk' : toplam <= 5 ? 'orta' : 'yuksek';
  let kodSev = 'yuksek';
  if (kod.satir <= 300 && kod.bagimlilik === 0 && kod.yeniDosya <= 2) kodSev = 'dusuk';
  else if (kod.satir <= 800 && kod.bagimlilik <= 1) kodSev = 'orta';
  const sira = { dusuk: 0, orta: 1, yuksek: 2 };
  const genel = sira[kulSev] >= sira[kodSev] ? kulSev : kodSev;
  return { kullanici: kulSev, kod: kodSev, genel };
}

export function ongoruSatiri(o) {
  const s = seviye(o);
  const k = o.kullanici;
  const toplam = k.ekran + k.dugme + k.terim + k.durum;
  return `Sadelik öngörüsü: ${ETIKET[s.genel]} · kullanıcıya yeni ${toplam} · kod ~${o.kod.satir} satır, +${o.kod.yeniDosya} dosya, +${o.kod.bagimlilik} bağımlılık`;
}

// İş dosyasına yazılacak bölüm: başlık, tek satırlık seviye, sonra plandaki gövde.
export function bolumMetni(o) {
  return `## Sadelik öngörüsü\n${ongoruSatiri(o)}\n${o.govde}\n`;
}
