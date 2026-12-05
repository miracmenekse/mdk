// Hata sınıflandırma ve sade ileti sözlüğü. Yan etkisiz: yalnız gunlukHatasi dosya okur.
import { readFileSync } from 'node:fs';

const oku = (yol) => { try { return readFileSync(yol, 'utf8'); } catch { return ''; } };
const satirlar = (metin) => metin.split(/\r?\n/);

const KURALLAR = [
  {
    tur: 'kota',
    gecici: false,
    kaliplar: ['free usage limit', 'go usage limit', 'gousagelimiterror', 'provider.quota', 'insufficient_quota', 'quota exceeded'],
  },
  {
    tur: 'kimlik',
    gecici: false,
    kaliplar: ['401', '403', 'invalid api key', 'unauthorized', 'authentication'],
  },
  {
    tur: 'model_yok',
    gecici: false,
    kaliplar: ['model not found', 'providermodelnotfounderror', 'unknown model', 'no such model'],
  },
  {
    tur: 'oran',
    gecici: true,
    kaliplar: ['429', 'rate limit', 'too many requests'],
  },
  {
    tur: 'sunucu',
    gecici: true,
    kaliplar: ['overloaded', 'service unavailable', 'bad gateway', 'internal server error'],
    desenler: [/\b(500|502|503|504|529)\b/],
  },
  {
    tur: 'zaman_asimi',
    gecici: true,
    kaliplar: ['request timeout', 'gateway timeout', 'timed out', 'timeout', 'zaman aşımı'],
    desenler: [/\b408\b/],
  },
  {
    tur: 'ag',
    gecici: true,
    kaliplar: ['enotfound', 'econnreset', 'econnrefused', 'etimedout', 'eai_again', 'fetch failed', 'socket hang up'],
  },
];

export function retryAfterBul(girdi) {
  if (girdi === null || girdi === undefined) return null;
  if (typeof girdi === 'object') {
    const h = girdi.error || girdi;
    const d = h.data || h;
    const msAlan = d.retryAfterMs ?? d.retry_after_ms ?? h.retryAfterMs ?? h.retry_after_ms;
    if (typeof msAlan === 'number' && Number.isFinite(msAlan) && msAlan > 0) return Math.round(msAlan);
    const snAlan = d.retryAfter ?? d.retry_after ?? h.retryAfter ?? h.retry_after ??
      d.headers?.['retry-after'] ?? d.headers?.['Retry-After'] ?? h.headers?.['retry-after'] ?? h.headers?.['Retry-After'];
    if (snAlan !== undefined && snAlan !== null && snAlan !== '') {
      const n = Number(snAlan);
      if (Number.isFinite(n) && n > 0) return n > 600 ? Math.round(n) : Math.round(n * 1000);
    }
    const mesaj = [h.name, d.message, h.message].filter(Boolean).join(' ');
    return mesaj ? retryAfterBul(mesaj) : null;
  }
  const s = String(girdi).trim();
  if (!s) return null;
  if (s.startsWith('{')) {
    try {
      const j = JSON.parse(s);
      const r = retryAfterBul(j);
      if (r !== null) return r;
    } catch {}
  }
  const m = s.match(/(?:retry[-_\s]?after|try\s+again\s+in|retry\s+in)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(ms|milisaniye|milliseconds?|s|sec|seconds?|sn|saniye)?\b/i);
  if (!m) return null;
  const deger = Number(m[1]);
  if (!Number.isFinite(deger) || deger <= 0) return null;
  const birim = (m[2] || '').toLowerCase();
  if (birim.startsWith('ms') || birim.startsWith('mili')) return Math.round(deger);
  return Math.round(deger * 1000);
}

export function hataSinifla(metin) {
  if (metin === null || metin === undefined) return null;
  const s = String(metin).trim();
  if (!s) return null;
  const kucuk = s.toLowerCase();
  for (const k of KURALLAR) {
    if (k.kaliplar.some((p) => kucuk.includes(p))) return { tur: k.tur, gecici: k.gecici };
    if (k.desenler && k.desenler.some((d) => d.test(s))) return { tur: k.tur, gecici: k.gecici };
  }
  return { tur: 'bilinmeyen', gecici: false };
}

export function gunlukHatasi(logYolu) {
  const icerik = oku(logYolu);
  const errMetni = oku(logYolu + '.err');
  const ekleRetry = (sinif, kaynakMetin) => {
    if (!sinif || !sinif.gecici) return sinif;
    const ra = retryAfterBul(kaynakMetin) ?? retryAfterBul(errMetni);
    return ra !== null ? { ...sinif, retryAfterMs: ra } : sinif;
  };
  if (!icerik) {
    const err = hataSinifla(errMetni);
    return err && err.tur !== 'bilinmeyen' ? ekleRetry(err, errMetni) : null;
  }
  let bilinmeyen = false;
  for (const satir of satirlar(icerik)) {
    if (!satir.includes('"type":"error"')) continue;
    let metin = satir;
    let olayNesne = null;
    try {
      olayNesne = JSON.parse(satir);
      const hata = olayNesne && olayNesne.error;
      metin = [hata && hata.name, hata && hata.data && hata.data.message].filter(Boolean).join(' ');
    } catch {
      metin = satir;
    }
    const sinif = hataSinifla(metin);
    if (sinif && sinif.tur !== 'bilinmeyen') {
      const ra = (olayNesne ? retryAfterBul(olayNesne) : null) ?? retryAfterBul(metin) ?? retryAfterBul(errMetni);
      return sinif.gecici && ra !== null ? { ...sinif, retryAfterMs: ra } : sinif;
    }
    if (sinif) bilinmeyen = true;
  }
  const err = hataSinifla(errMetni);
  if (err && err.tur !== 'bilinmeyen') return ekleRetry(err, errMetni);
  return bilinmeyen ? { tur: 'bilinmeyen', gecici: false } : null;
}

export function bekleMs(tekrar, tabanMs = 5000, tavanMs = 60000, retryAfterMs = null) {
  if (typeof retryAfterMs === 'number' && Number.isFinite(retryAfterMs) && retryAfterMs > 0) {
    return Math.min(tavanMs, Math.round(retryAfterMs));
  }
  return Math.min(tavanMs, tabanMs * 3 ** (tekrar - 1));
}

const ILETILER = {
  kota: {
    ileti: 'Ücretsiz modelin bugünkü kullanım hakkı doldu.',
    oneri: 'Birkaç saat sonra yeniden dene ya da Modeller sekmesinden başka bir model seç.',
  },
  oran: {
    ileti: 'Sağlayıcı kısa süreliğine çok fazla istek aldığı için bekletiyor.',
    oneri: 'Bir iki dakika sonra yeniden dene; sorun sürerse modeli değiştir.',
  },
  sunucu: {
    ileti: 'Model sağlayıcısının sunucusunda geçici bir sorun var.',
    oneri: 'Kısa bir süre bekleyip yeniden dene.',
  },
  zaman_asimi: {
    ileti: 'Model sağlayıcısına yapılan istek zaman aşımına uğradı.',
    oneri: 'Kısa bir süre bekleyip yeniden dene; sorun sürerse başka bir model seç.',
  },
  ag: {
    ileti: 'İnternet bağlantısı ya da sağlayıcıya erişim kesildi.',
    oneri: 'Bağlantını denetle ve yeniden dene.',
  },
  kimlik: {
    ileti: 'Model sağlayıcısı oturum bilgisini kabul etmedi.',
    oneri: 'Ayarlardan yeniden giriş yap ya da anahtarı güncelle.',
  },
  model_yok: {
    ileti: 'Seçili model sağlayıcıda bulunamadı.',
    oneri: 'Modeller sekmesinden geçerli bir model seç.',
  },
  yanit_yok: {
    ileti: 'Model bu süre içinde yanıt vermedi.',
    oneri: 'Yeniden dene; sık olursa daha hızlı bir model seç.',
  },
  butce: {
    ileti: 'Bu koşu için ayrılan harcama sınırı aşıldı.',
    oneri: 'Sıradaki modele geçilir; hep oluyorsa işi daha küçük parçalara böldür.',
  },
  sure: {
    ileti: 'Adım tanımlı süreden uzun sürdü.',
    oneri: 'Yeniden denenir; hep oluyorsa işi daha küçük parçalara böldür.',
  },
  kapi: {
    ileti: 'Yazılan kod bu işin kabul testinden geçemedi.',
    oneri: 'Bir şey yapman gerekmiyor; sıradaki deneme hatayı görerek yeniden yazar.',
  },
  regresyon: {
    ileti: 'Yapılan değişiklik mevcut testlerden birini bozdu.',
    oneri: 'Bir şey yapman gerekmiyor; değişiklik geri alındı, sıradaki deneme bunu gözeterek yeniden yazar.',
  },
  kurcalama: {
    ileti: 'Model, işi sınayan test dosyasını değiştirmeye çalıştı; deneme geçersiz sayıldı.',
    oneri: 'Bir şey yapman gerekmiyor; değişiklik geri alındı ve yeniden denenecek.',
  },
  sorun: {
    ileti: 'Model işi yaparken bir engelle karşılaştı ve not bıraktı.',
    oneri: 'Notu Claude\'a göster; iş tanımının düzeltilmesi gerekebilir.',
  },
  eskale: {
    ileti: 'Sıradaki tüm modeller denendi, bu iş tamamlanamadı.',
    oneri: 'Claude\'a haber ver; işi daha güçlü bir modele verir ya da iş tanımını sadeleştirir.',
  },
  saglayici: {
    ileti: 'Model sağlayıcısında bir sorun oluştu.',
    oneri: 'Kısa bir süre sonra yeniden dene.',
  },
  kilit: {
    ileti: 'Modellerin hepsi şu an başka bir işte kullanılıyor.',
    oneri: 'Diğer işin bitmesini bekleyip yeniden başlat.',
  },
  kapi_hata: {
    ileti: 'Bu iş için kabul testi yazılamadı.',
    oneri: 'Claude\'a haber ver; işin kabul ölçütünün daha açık yazılması gerekiyor.',
  },
  ortam_hatasi: {
    ileti: 'Gerekli araç ya da ortam ayarı eksik.',
    oneri: 'Kurulumu denetle ve eksikleri tamamla.',
  },
  regresyon_kirmizi: {
    ileti: 'İş başlamadan önce mevcut testlerden biri zaten kırıktı.',
    oneri: 'Claude\'a haber ver; önce kırık test onarılmalı.',
  },
};

const GO_KALIPLARI = ['go usage limit', 'gousagelimiterror'];

const GO_KOTA = {
  ileti: 'Bu ay için aylık Go kotası doldu.',
  oneri: 'Abonelik modellerine (Claude/Antigravity) geç ya da ayın yenilenmesini bekle.',
};

const SS_DD = (dakika) => {
  const d = ((dakika % 1440) + 1440) % 1440;
  return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`;
};

// Hata metninden kotanın ne zaman yenileneceğini çıkarır: "resets at 3pm", "try again in 45 minutes", "reset in 5h".
export function yenilenme(metin, simdi = new Date()) {
  if (!metin) return null;
  const s = String(metin);
  const saatMatch = s.match(/resets?\s+at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (saatMatch) {
    let saat = Number(saatMatch[1]);
    const dk = Number(saatMatch[2] || 0);
    const ek = (saatMatch[3] || '').toLowerCase();
    if (ek === 'pm' && saat < 12) saat += 12;
    if (ek === 'am' && saat === 12) saat = 0;
    if (saat > 23 || dk > 59) return null;
    return { saat: SS_DD(saat * 60 + dk) };
  }
  const sureMatch = s.match(/(?:try\s+again\s+in|reset\s+in)\s+(\d+(?:\.\d+)?)\s*(hours?|h|minutes?|mins?|m)\b/i);
  if (sureMatch) {
    const n = Number(sureMatch[1]);
    if (!Number.isFinite(n) || n <= 0) return null;
    const birim = sureMatch[2].toLowerCase();
    const dakika = birim.startsWith('h') ? n * 60 : n;
    const simdiDk = simdi.getHours() * 60 + simdi.getMinutes();
    return { saat: SS_DD(simdiDk + Math.round(dakika)) };
  }
  return null;
}

// Kotanın açılış anını ISO metin olarak verir (yoksa null). Saat biçimi: ileride değilse ertesi güne kayar;
// süre biçimi ("resets in 1d 9h", "try again in 45 minutes"): şimdi + süre.
export function acilisZamani(metin, simdi = new Date()) {
  if (!metin) return null;
  const s = String(metin);
  if (/resets?\s+at\s+/i.test(s)) {
    const yen = yenilenme(s, simdi);
    if (!yen) return null;
    const [h, dk] = yen.saat.split(':').map(Number);
    const t = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate(), h, dk, 0, 0);
    if (t.getTime() < simdi.getTime()) t.setDate(t.getDate() + 1);
    return t.toISOString();
  }
  const sure = s.match(/(?:try\s+again\s+in|resets?\s+in|reset\s+in)\s+((?:\d+(?:\.\d+)?\s*(?:days?|d|hours?|h|minutes?|mins?|m)\b\s*)+)/i);
  if (!sure) return null;
  let dakika = 0;
  for (const p of sure[1].matchAll(/(\d+(?:\.\d+)?)\s*(days?|d|hours?|h|minutes?|mins?|m)\b/gi)) {
    const n = Number(p[1]);
    const birim = p[2].toLowerCase();
    dakika += birim.startsWith('d') ? n * 1440 : birim.startsWith('h') ? n * 60 : n;
  }
  if (!Number.isFinite(dakika) || dakika <= 0) return null;
  return new Date(simdi.getTime() + Math.round(dakika * 60e3)).toISOString();
}

export function iletiBul(durum, neden, metin, simdi = new Date()) {
  let kayit = null;
  if (neden && ILETILER[neden]) kayit = ILETILER[neden];
  else if (!neden && durum && ILETILER[durum]) kayit = ILETILER[durum];
  if (!kayit) return null;
  if (neden !== 'kota') return kayit;
  const kucuk = String(metin || '').toLowerCase();
  const go = GO_KALIPLARI.some((p) => kucuk.includes(p));
  const temel = go ? GO_KOTA : kayit;
  const yen = metin ? yenilenme(metin, simdi) : null;
  return yen ? { ...temel, ileti: `${temel.ileti} (yenilenme: ${yen.saat})` } : { ...temel };
}
