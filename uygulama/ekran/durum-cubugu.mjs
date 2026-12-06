// Durum çubuğu (story 247): abonelik payı/kota, Orca ve git durumu.
// Saf işlev; DOM yok, modül içe aktarılınca bir şey yapmaz.
// Hiçbir girdi düşürülmez: eksik veri "girilmedi" / "okunamadı" yazılır, tutar uydurulmaz.

const sembol = (birim) => ({ USD: '$', TRY: '₺', EUR: '€' })[birim] ?? (birim || '');

// Türkçe ondalık: 0.9 → "0,90"; tam sayı ise ondalıksız: 20 → "20"
const sayi = (n, basamak = 2) => (Number.isInteger(n) ? String(n) : n.toFixed(basamak).replace('.', ','));

const tutar = (n, birim) => `${sayi(n)} ${sembol(birim)}`.trim();

const sayiMi = (n) => typeof n === 'number' && Number.isFinite(n);

const saat = (iso) => {
  const t = new Date(iso);
  if (!Number.isFinite(t.getTime())) return null;
  return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
};

// Bir aboneliğin parçası: "Claude Pro 0,91 $ / 20 $ · %100"
function abonelikParcasi(a) {
  const birim = a?.paraBirimi ?? 'USD';
  let metin = a?.ad ?? 'Abonelik';
  if (!sayiMi(a?.ucret)) {
    metin += ' · ücret girilmedi';
  } else if (sayiMi(a.pay)) {
    metin += ` ${a.pay.toFixed(2).replace('.', ',')} ${sembol(birim)} / ${tutar(a.ucret, birim)}`;
  } else {
    metin += ` · ücret ${tutar(a.ucret, birim)} · pay hesaplanamadı`;
  }
  if (sayiMi(a?.kotaYuzde)) metin += ` · %${Math.round(a.kotaYuzde)}`;
  return { metin, tur: sayiMi(a?.ucret) ? 'normal' : 'uyari' };
}

// cubukVerisi(maliyet, orca, depo, kosu) → [{ metin, tur }]
//   maliyet: mdk-maliyet --json çıktısı ({ abonelikler } ya da { hata }) veya null
//   orca:    { hazir: bool } veya null
//   depo:    { surum, yayimlanmamis } veya null
//   kosu:    mdk.kosu.durum() ({ calisan, calisanlar, sira, bekleyen, son }) veya null
export function cubukVerisi(maliyet, orca, depo, kosu = null) {
  const parcalar = [];

  if (Array.isArray(maliyet?.abonelikler) && !maliyet.hata) {
    for (const a of maliyet.abonelikler) parcalar.push(abonelikParcasi(a));
  } else {
    parcalar.push({ metin: 'maliyet okunamadı', tur: 'uyari' });
  }

  if (typeof orca?.hazir === 'boolean') {
    parcalar.push(orca.hazir ? { metin: 'Orca bağlı', tur: 'normal' } : { metin: 'Orca kapalı', tur: 'uyari' });
  } else {
    parcalar.push({ metin: 'Orca bilinmiyor', tur: 'uyari' });
  }

  if (depo) {
    if (depo.surum) parcalar.push({ metin: `git ${depo.surum}`, tur: 'normal' });
    const bekleyen = Array.isArray(depo.yayimlanmamis) ? depo.yayimlanmamis.length : Number(depo.yayimlanmamis) || 0;
    if (bekleyen > 0) parcalar.push({ metin: `${bekleyen} commit yayımlanmamış`, tur: 'uyari' });
  } else {
    parcalar.push({ metin: 'git bilinmiyor', tur: 'uyari' });
  }

  if (Array.isArray(kosu?.calisanlar) && kosu.calisanlar.length > 1) {
    parcalar.push({ metin: `${kosu.calisanlar.length} story koşuyor`, tur: 'normal' });
  }

  if (kosu?.son && typeof kosu.son === 'object') {
    const hazir = Object.values(kosu.son).filter((s) => s?.kod === 10).length;
    if (hazir > 0) {
      parcalar.push({ metin: `${hazir} story birleştirmeye hazır`, tur: 'uyari' });
    }
  }

  if (kosu?.bekleyen) {
    const bekleyenler = Array.isArray(kosu.bekleyen.nolar) ? kosu.bekleyen.nolar : [];
    const acilis = saat(kosu.bekleyen.acilis);
    if (bekleyenler.length > 0) {
      const ne = `${bekleyenler.length} story bekliyor`;
      parcalar.push({ metin: acilis ? `Kota ${acilis}'te açılıyor · ${ne}` : `Kota açılıyor · ${ne}`, tur: 'uyari' });
    }
  }

  return parcalar;
}
