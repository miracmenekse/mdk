// Epic ekranı: Epic listesi, Epic ayrıntısı (durum adımları, story'ler, senaryolar, Kabul onayı), kararlar.
// Saf işlevler DOM gerektirmez; modül içe aktarılınca DOM'a dokunmaz.

import { asamaSeridiHtml, planKartlariHtml, senaryoKartiHtml, tartismaHtml } from './plan-gorunum.mjs';

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ASAMALAR = [['Analiz', /^analiz/i], ['Tasarım', /^tasar/i], ['Geliştirme', /^geli/i], ['Tamamlandı', /^tamamland/i]];

// Numaralı Epic: no sayısal (ör. 61, 10.1). "Panel" gibi numarasızlar listeye girmez.
const numarali = (epic) => epic?.no !== null && epic?.no !== undefined && /^\d+(\.\d+)?$/.test(String(epic.no));

// Story onay bekliyor: bitmemiş, kabul ölçütü var, Kabul onayı yok (pano ile aynı kural).
const onayBekliyor = (s) => !s.bitti && s.kabulOnay !== true && (s.kabul?.length ?? 0) > 0;

// Story'si olan ve hepsi biten Epic "Tamamlandı" (plan.mjs epicDurum kuralının aynısı; içe aktarılmaz).
const hepsiBitti = (e) => Array.isArray(e?.adimlar) && e.adimlar.length > 0 && e.adimlar.every((a) => a?.bitti === true);

// Epic'in aşaması: iptal her zaman önce gelir; hepsi bittiyse 'tamamlandi'; yoksa durum alanı; o da yoksa story varsa 'gelistirme', yoksa null.
const epicAsamasi = (e) => {
  if (String(e?.durum ?? '').trim().toLocaleLowerCase('tr') === 'iptal') return 'iptal';
  return hepsiBitti(e) ? 'tamamlandi' : e.durum ?? (Array.isArray(e.adimlar) && e.adimlar.length > 0 ? 'gelistirme' : null);
};

export function epicListesi(durum = {}) {
  const epikler = Array.isArray(durum?.epikler) ? durum.epikler : Array.isArray(durum?.epicler) ? durum.epicler : [];
  return (durum.plan?.kategoriler ?? [])
    .filter(numarali)
    .map((e) => {
      const ep = epikler.find((x) => String(x?.no) === String(e.no));
      const kararlar = Array.isArray(ep?.kararlar) ? ep.kararlar : [];
      const kararBekliyor = kararlar.length
        ? kararlar.some((k) => k && k.iletildi !== true)
        : Boolean(ep?.karar) && ep?.alindi !== true;
      return {
        no: e.no,
        ad: e.ad,
        durum: epicAsamasi(e),
        onayBekliyor: (e.adimlar ?? []).some(onayBekliyor),
        kararBekliyor,
      };
    })
    .sort((a, b) => {
      const ai = a.durum === 'iptal' ? 1 : 0;
      const bi = b.durum === 'iptal' ? 1 : 0;
      return ai - bi || Number(b.no) - Number(a.no);
    });
}

// İptal onay penceresinin metni: koşan story'ler varsa onları adıyla yazar.
export function iptalOnayMetni(calisanNolar = []) {
  const sayilar = (Array.isArray(calisanNolar) ? calisanNolar : [calisanNolar])
    .map(Number)
    .filter(Number.isFinite);
  return sayilar.length
    ? `Story ${sayilar.join(', ')} koşuyor. Epic'i yine de iptal etmek istiyor musun?`
    : "Bu Epic iptal edilsin mi?";
}

export function epicAyrinti(durum = {}, no) {
  const e = (durum.plan?.kategoriler ?? []).find((k) => numarali(k) && String(k.no) === String(no));
  if (!e) return null;
  return {
    no: e.no,
    ad: e.ad,
    durum: epicAsamasi(e),
    adimlar: (e.adimlar ?? []).map((s) => ({
      no: s.no,
      baslik: s.baslik,
      bitti: s.bitti === true,
      senaryolar: s.kabul ?? [],
      onayli: s.kabulOnay === true,
    })),
  };
}

const asamaDizini = (durum) => ASAMALAR.findIndex(([, re]) => re.test(String(durum ?? '')));

const doluMetin = (...degerler) => degerler.map((v) => (typeof v === 'string' ? v.trim() : '')).find(Boolean) || null;

// /api/durum ve /api/epic?no= yanıtlarından Epic'in karar/bağlantı alanlarını birleştirir.
export function epicVerisi(durum = {}, no, detay = null) {
  const kat = (durum?.plan?.kategoriler ?? []).find((k) => numarali(k) && String(k.no) === String(no));
  // Panel durum.epikler'i yazar; eski durum.epicler yedek olarak okunur.
  const epikListesi = Array.isArray(durum?.epikler) ? durum.epikler : Array.isArray(durum?.epicler) ? durum.epicler : [];
  const ep = epikListesi.find((x) => String(x?.no) === String(no));
  const pl = detay?.plan && typeof detay.plan === 'object' ? detay.plan : null;
  if (!kat && !ep && !pl) return null;
  // Story'leri hepsi bitmiş Epic, kayıtlı durumu ne olursa olsun "Tamamlandı" olur.
  const asama = kat && hepsiBitti(kat) ? 'tamamlandi' : doluMetin(ep?.durum, kat?.durum, pl?.durum, ep?.statu, kat?.statu, pl?.statu);
  return {
    no: String(ep?.no ?? kat?.no ?? pl?.no ?? no),
    ad: ep?.ad ?? kat?.ad ?? pl?.ad ?? '',
    durum: asama,
    statu: doluMetin(ep?.statu, kat?.statu, pl?.statu) ?? asama,
    onay: Boolean(ep?.onay ?? kat?.onay ?? pl?.onay),
    etki: doluMetin(ep?.etki, kat?.etki, pl?.etki),
    figma: doluMetin(ep?.figma, kat?.figma, pl?.figma),
    senaryo: doluMetin(ep?.senaryo, kat?.senaryo, pl?.senaryo),
    karar: ep?.karar ?? kat?.karar ?? pl?.karar ?? null,
  };
}

// "Ad: \"cümle\"" biçimindeki kritik cümle satırını persona ve alıntıya ayırır.
function kritikParcala(metin) {
  const m = /^(.+?):\s*(.*)$/.exec(metin);
  if (!m) return { persona: '', metin: metin.replace(/^["'“]|["'”]$/g, '') };
  return {
    persona: m[1].trim(),
    metin: m[2].trim().replace(/^["'“]|["'”]$/g, ''),
  };
}

// Çözüm metnini bölümlere ayırır: Sentez, Kritik cümleler, story başlığı ve eski "Çözüm" özeti.
function cozumAyristir(tartisma) {
  const bos = { ozetler: [], storyler: [], sentez: [], kritikler: [] };
  if (!tartisma || typeof tartisma !== 'object') return bos;
  const ham = typeof tartisma.cozum === 'string' ? tartisma.cozum : String(tartisma.cozum?.metin ?? tartisma.ozet ?? '');
  const ozetler = [];
  const sentez = [];
  const kritikler = [];
  const storyler = Array.isArray(tartisma.storyler) ? tartisma.storyler.map((s) => String(s ?? '').trim()).filter(Boolean) : [];
  let bolum = '';
  for (const satir of ham.split(/\r?\n/)) {
    const t = satir.trim();
    if (!t) continue;
    const baslik = /^#{1,6}\s+(.*)$/.exec(t);
    if (baslik) {
      const b = baslik[1].toLocaleLowerCase('tr');
      bolum = /sentez/.test(b) ? 'sentez' : /kritik/.test(b) ? 'kritik' : /story/.test(b) ? 'story' : '';
      continue;
    }
    const madde = t.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    const metin = madde ? madde[1].trim() : t;
    if (bolum === 'story') storyler.push(metin);
    else if (bolum === 'sentez') sentez.push(metin);
    else if (bolum === 'kritik') kritikler.push(kritikParcala(metin));
    else ozetler.push(t.replace(/^(?:[-*•])\s+/, ''));
  }
  const turlar = Array.isArray(tartisma.turlar) ? tartisma.turlar : [];
  if (!ozetler.length && tartisma.durum === 'bitti' && turlar.length) {
    for (const tur of turlar) {
      for (const m of Array.isArray(tur?.mesajlar) ? tur.mesajlar : []) {
        if (m?.metin) ozetler.push(`${m.persona ? `${m.persona}: ` : ''}${String(m.metin).trim()}`);
      }
    }
  }
  return { ozetler, storyler, sentez, kritikler };
}

// Tartışma çözüm özeti (belgede cozum bölümü ve karar kutusu kullanır); özet yoksa ''.
export function tartismaOzetHtml(tartisma = null) {
  const { ozetler } = cozumAyristir(tartisma);
  return ozetler.length
    ? `<div class="tartisma-ozet"><h3>Tartışma özeti</h3>${ozetler.map((p) => `<p>${kac(p)}</p>`).join('')}</div>`
    : '';
}

// Sentez maddeleri ayrı listede; kritik cümleler persona adıyla ayrı öğelerde çizilir.
function sentezKritikHtml(sentez, kritikler) {
  const sentezHtml = sentez.length
    ? `<div class="tartisma-sentez"><h3>Sentez</h3><ul>${sentez.map((s) => `<li>${kac(s)}</li>`).join('')}</ul></div>`
    : '';
  const kritikHtml = kritikler.length
    ? `<div class="tartisma-kritik"><h3>Kritik cümleler</h3>${kritikler.map((k) => `<p class="kritik-cumle">${k.persona ? `<span class="kritik-persona">${kac(k.persona)}</span> ` : ''}“${kac(k.metin)}”</p>`).join('')}</div>`
    : '';
  return sentezHtml + kritikHtml;
}

// Karar geçmişi: zaman · tür · metin · iletilme rozeti; kayıt yoksa "Karar yok".
export function kararGecmisiHtml(kararlar = []) {
  const liste = Array.isArray(kararlar) ? kararlar.filter(Boolean) : [];
  if (!liste.length) return '<div class="karar-gecmisi"><p class="bos">Karar yok</p></div>';
  const satirlar = liste.map((k) => {
    const zaman = saat(k?.ts);
    const tur = typeof k?.tur === 'string' ? k.tur : '';
    const metin = typeof k?.metin === 'string' ? k.metin : '';
    const rozet = k?.iletildi === true
      ? '<span class="rozet iletilen">İletildi</span>'
      : '<span class="rozet bekleyen">Bekliyor</span>';
    return `<li>${zaman ? `<span class="karar-zaman">${kac(zaman)}</span>` : ''}${tur ? `<span class="karar-tur">${kac(tur)}</span>` : ''}<span class="karar-metin">${kac(metin)}</span>${rozet}</li>`;
  }).join('');
  return `<div class="karar-gecmisi"><h3>Karar geçmişi</h3><ul>${satirlar}</ul></div>`;
}

// Karar tek satırı: karar-bekle çıktısıyla aynı biçim (epic <no> <tür>: <metin>).
export function kararSatiri(epic, karar) {
  const metin = typeof karar?.metin === 'string' ? karar.metin.replace(/\r?\n/g, ' ') : '';
  const bas = `epic ${epic} ${karar?.tur ?? ''}`.replace(/\s+$/, '');
  return metin === '' ? bas : `${bas}: ${metin}`;
}

// Sağ bölmedeki Epic karar kutusu: tartışma özeti, tahmini story'ler, etki krokisi, Figma ve onay/ret kontrolleri.
export function epicKararHtml(epik = null, tartisma = null, { ozet = true } = {}) {
  const { storyler, sentez, kritikler } = cozumAyristir(tartisma);
  const ozetHtml = (ozet ? tartismaOzetHtml(tartisma) : '') + sentezKritikHtml(sentez, kritikler);
  const storyListeHtml = storyler.length
    ? `<div class="tahmini-storyler"><h3>Tahmini story listesi</h3><ul class="senaryolar">${storyler.map((s) => `<li>${kac(s)}</li>`).join('')}</ul></div>`
    : '';
  const etki = typeof epik?.etki === 'string' ? epik.etki.trim() : '';
  const figma = typeof epik?.figma === 'string' && !/^\s*javascript:/i.test(epik.figma) ? epik.figma.trim() : '';
  const baglar = [
    etki ? `<wa-button class="etki-ac" data-etki="${kac(etki)}">Etki krokisi</wa-button>` : '',
    figma ? `<a class="figma-bag" href="${kac(figma)}" target="_blank" rel="noopener noreferrer">Figma'da aç</a>` : '',
  ].filter(Boolean).join('');
  const bagHtml = baglar ? `<div class="epic-baglar">${baglar}</div>` : '';
  const asama = String(epik?.durum ?? epik?.statu ?? '').trim();
  if (/^iptal$/i.test(asama)) return '';
  const aksiyonlar = /^(analiz|tasar)/i.test(asama)
    ? `<div class="epic-karar-dugmeler"><wa-button class="epic-onay" variant="brand" data-epic-karar="onay">Onayla</wa-button><wa-button class="epic-figma" data-epic-karar="figma">Figma'da çiz</wa-button></div><form class="epic-red" data-epic="${kac(epik?.no ?? '')}"><wa-textarea name="metin" placeholder="Ret notu yaz…"></wa-textarea><wa-button class="epic-reddet" data-epic-karar="red">Reddet (not)</wa-button></form>`
    : '';
  const iptalDugme = /^tamamland/i.test(asama)
    ? ''
    : `<wa-button class="epic-iptal" variant="danger" data-epic-iptal="1">Epic'i iptal et</wa-button>`;
  if (!ozetHtml && !storyListeHtml && !bagHtml && !aksiyonlar && !iptalDugme) return '';
  return `<div class="epic-karar-kutu">${ozetHtml}${storyListeHtml}${bagHtml}${aksiyonlar}${iptalDugme}<p class="bos epic-karar-durum"></p></div>`;
}

// Sol bölmenin Epic listesi (ekran.mjs de kullanır).
export const epicListeHtml = (epicler, ayrinti) => {
  if (!epicler.length) return '<p class="bos">Numaralı Epic yok</p>';
  return `<ul class="liste">${epicler.map((e) => {
    const iptal = e.durum === 'iptal';
    return `<li><button type="button" class="epic-sec${ayrinti && String(ayrinti.no) === String(e.no) ? ' secili' : ''}${iptal ? ' iptal' : ''}" data-epic="${kac(e.no)}"><strong>${kac(e.ad)}</strong></button>${iptal ? '<span class="rozet iptal">İptal</span>' : ''}${e.onayBekliyor ? '<span class="rozet">Onay bekliyor</span>' : ''}${e.kararBekliyor ? '<span class="rozet karar-bekliyor">Karar bekliyor</span>' : ''}</li>`;
  }).join('')}</ul>`;
};

const saat = (iso) => {
  const t = new Date(iso);
  if (!Number.isFinite(t.getTime())) return null;
  return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
};

const binToken = (n) => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  return n >= 1000 ? `${Math.round(n / 1000)} bin token` : `${Math.round(n)} token`;
};

const tutar = (n) => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  return `${n.toFixed(2).replace('.', ',')} $`;
};

const ayniNo = (a, b) => String(a) === String(b);

const nolar = (liste) => (Array.isArray(liste) ? liste : []).map(String);

// Koşan story'nin canlı satırı: önce calisanlar ve simdiler içindeki kendi kaydına bakar, yoksa eski simdi'ye düşer.
const canliKayit = (s, kosu) => {
  const simdiler = kosu?.simdiler ?? s.simdiler;
  if (Array.isArray(simdiler)) {
    const kendi = simdiler.find((k) => k && ayniNo(k.adim, s.no));
    if (kendi) return kendi;
  }
  const simdi = kosu?.simdi ?? s.simdi;
  return simdi && ayniNo(simdi.adim, s.no) ? simdi : null;
};

const kosuyor = (s, kosu) => {
  const kayit = canliKayit(s, kosu);
  if (nolar(kosu?.calisanlar).includes(String(s.no))) {
    return !kayit || kayit.durum !== 'gecti';
  }
  return Boolean(kayit) && kayit.durum !== 'gecti';
};

const canliSatir = (s, kosu) => {
  if (!kosuyor(s, kosu)) return '';
  const kayit = canliKayit(s, kosu);
  const hamDeneme = kayit?.deneme;
  const deneme = hamDeneme !== null && hamDeneme !== undefined && hamDeneme !== '' && Number.isFinite(Number(hamDeneme))
    ? `deneme ${hamDeneme}/2`
    : null;
  const parcalar = ['koşuyor', kayit?.model, deneme, kayit?.aciklama].filter(Boolean);
  return `<p class="kosu-canli">${kac(parcalar.join(' · '))}</p>`;
};

// Story satırının koşu durumu: sonuç iletisi, kota beklemesi ya da sırada.
const durumSatiri = (s, kosu) => {
  const son = kosu?.son?.[s.no] ?? kosu?.son?.[String(s.no)];
  if (son?.ileti) return { metin: son.ileti, tur: 'sonuc' };
  if (kosu?.bekleyen && nolar(kosu.bekleyen.nolar).includes(String(s.no))) {
    const ss = saat(kosu.bekleyen.acilis);
    return { metin: ss ? `kota bekleniyor · ${ss}` : 'kota bekleniyor', tur: 'bekliyor' };
  }
  if (nolar(kosu?.sira).includes(String(s.no))) return { metin: 'sırada', tur: 'sira' };
  return null;
};

const maliyetSatiri = (s, maliyet) => {
  if (!s.bitti) return '';
  const m = maliyet?.storyler?.[s.no] ?? maliyet?.storyler?.[String(s.no)];
  if (!m) return '';
  const parcalar = [binToken(m.token), tutar(m.maliyet)].filter(Boolean);
  return parcalar.length ? `<p class="story-maliyet">${kac(parcalar.join(' · '))}</p>` : '';
};

export const storyHtml = (s, kosu = null, maliyet = null) => {
  const senaryo = s.senaryolar.length
    ? `<ul class="senaryolar">${s.senaryolar.map((k) => `<li>${kac(k)}</li>`).join('')}</ul>`
    : '<p class="bos">Kabul ölçütü yok</p>';
  const onay = s.onayli
    ? '<wa-badge variant="success">Kabul onaylandı</wa-badge>'
    : `<wa-button class="kabul-onay" variant="brand" data-adim="${kac(s.no)}">Kabul onayla</wa-button>`;
  const kostur = !s.bitti && s.onayli
    ? `<wa-button class="kostur" variant="brand" data-kostur="${kac(s.no)}"${kosuyor(s, kosu) ? ' loading' : ''}>Koştur</wa-button>`
    : '';
  const durum = durumSatiri(s, kosu);
  const durumHtml = durum ? `<p class="kosu-durum ${durum.tur}">${kac(durum.metin)}</p>` : '';
  return `<wa-card class="story"><strong>${kac(s.no)} · ${kac(s.baslik)}</strong>${s.bitti ? ' <span class="sayi">bitti</span>' : ''}${senaryo}<div class="onay">${onay}${kostur}</div>${canliSatir(s, kosu)}${durumHtml}${maliyetSatiri(s, maliyet)}</wa-card>`;
};

// Orta bölme: Epic'in iş dosyası (yoksa açıklama).
export function epicOrtaHtml(is = null) {
  return `<section class="epic-orta"><h2>İş dosyası</h2>${is ? `<pre class="is">${kac(is)}</pre>` : '<p class="bos">İş dosyası yok</p>'}</section>`;
}

// Sadelik satırı: is.md'de "## Sadelik raporu" varsa onun (öngörü → gerçek), yoksa "## Sadelik öngörüsü"nün ilk satırı.
// Seviye rozeti: düşük → success, orta → warning, yüksek → danger. Yüksekte "Sadeleştirme:" önerisi yanında.
const SADELIK_VARIANT = { 'düşük': 'success', orta: 'warning', 'yüksek': 'danger' };
export function sadelikSatiriHtml(is = null) {
  if (!is) return '';
  const satirlar = String(is).split(/\r?\n/);
  const bolumSatiri = (baslik) => {
    const i = satirlar.findIndex((s) => new RegExp(`^#{2,3}[ \\t]+${baslik}[ \\t\\r]*$`, 'i').test(s.toLocaleLowerCase('tr')));
    if (i < 0) return null;
    const k = satirlar.slice(i + 1).findIndex((s) => s.trim() !== '' && !/^#/.test(s.trim()));
    return k < 0 ? null : satirlar[i + 1 + k].trim();
  };
  const rapor = bolumSatiri('sadelik raporu');
  const ongoru = bolumSatiri('sadelik öngörüsü');
  const satir = rapor ?? ongoru;
  if (!satir) return '';
  // Rapor: "... → gerçek kod <seviye> ..."; öngörü: "Sadelik öngörüsü: <seviye> · ...".
  const seviye = (rapor ? /gerçek kod\s+(düşük|orta|yüksek)/i : /öngörüsü:\s*(düşük|orta|yüksek)/i).exec(satir)?.[1]?.toLocaleLowerCase('tr');
  if (!seviye) return '';
  const oneri = seviye === 'yüksek' ? (/^-[ \t]*Sadeleştirme:[ \t]*(.+)$/m.exec(String(is))?.[1] ?? '').trim() : '';
  return `<p class="sadelik"><wa-badge variant="${SADELIK_VARIANT[seviye]}">${kac(seviye)}</wa-badge> ${kac(satir)}${oneri ? ` · ${kac(oneri)}` : ''}</p>`;
}

// Deterministiklik satırı (345): Epic'in olaylarında aktör payı (yüzde) ve bekçi bulgu sayısı.
// ozet: /api/epic `deterministik` alanı { kod, insan, yz, bulgu }; null (olay günlüğü yok) → satır çizilmez.
export function deterministikSatiriHtml(ozet = null) {
  if (!ozet || typeof ozet !== 'object') return '';
  const yuzde = (x) => kac(String(Math.round(Number(x) || 0)));
  const bulgu = Math.max(0, Math.round(Number(ozet.bulgu) || 0));
  const rozet = bulgu ? ` <wa-badge variant="warning">bekçi: ${kac(String(bulgu))} bulgu</wa-badge>` : '';
  return `<p class="deterministik">kod %${yuzde(ozet.kod)} · insan %${yuzde(ozet.insan)} · YZ %${yuzde(ozet.yz)}${rozet}</p>`;
}

// Plan bölümü: onaylı plan varsa katlanır "Onaylanan plan"; yoksa gönderilen plan ve onay düğmesi,
// ardından taslak kartları ve terminal onay çağrısı.
export function planBolumuHtml(plan) {
  const onayli = plan?.onayli?.yapi ?? null;
  const taslak = plan?.taslak?.yapi ?? null;
  const gonderilen = plan?.gonderilen?.yapi ?? null;
  if (onayli) return `<wa-details summary="Onaylanan plan">${planKartlariHtml(onayli)}</wa-details>`;
  if (gonderilen) {
    return `<wa-details summary="Gönderilen plan" open>${planKartlariHtml(gonderilen)}</wa-details>` +
      `<div class="epic-baglar"><wa-button data-plan-onay>Planı onayla</wa-button></div>`;
  }
  if (taslak) return `${planKartlariHtml(taslak)}<p class="bos">Plan hazır: terminalde onayla ya da geri bildirim yaz.</p>`;
  return '';
}

// Belge bölümünün iş dosyası özeti: ilk paragraf (başlıklar atlanır); yoksa ''.
function ozetHtml(is) {
  const ilk = String(is ?? '').split(/\r?\n\s*\r?\n/).map((p) => p.trim()).find((p) => p && !/^#/.test(p));
  return ilk ? `<p class="belge-ozet">${kac(ilk.replace(/\s*\r?\n\s*/g, ' '))}</p>` : '';
}

// Belge bölümünün satır içi krokisi: önce/sonra iframe'leri, "Büyüt" düğmesi ve Figma bağlantısı.
function etkiBolumHtml(epik) {
  const etki = typeof epik?.etki === 'string' ? epik.etki.trim() : '';
  if (!etki) return '';
  const figma = typeof epik?.figma === 'string' && !/^\s*javascript:/i.test(epik.figma) ? epik.figma.trim() : '';
  const taban = typeof epik?.taban === 'string' ? epik.taban : '';
  const kaynak = (ek) => `${taban}/dosya?yol=${encodeURIComponent(etki)}&goster=${ek}`;
  const kroki = `<div class="belge-kroki"><figure><figcaption>Önce</figcaption><iframe title="Önce" src="${kac(kaynak('once'))}"></iframe></figure><figure><figcaption>Sonra</figcaption><iframe title="Sonra" src="${kac(kaynak('sonra'))}"></iframe></figure></div>`;
  const baglar = `<div class="epic-baglar"><wa-button class="etki-buyut" data-etki="${kac(etki)}">Büyüt</wa-button>${figma ? `<a class="figma-bag" href="${kac(figma)}" target="_blank" rel="noopener noreferrer">Figma'da aç</a>` : ''}</div>`;
  return `${kroki}${baglar}`;
}

const BOLUM_BASLIKLARI = { ozet: 'Özet', cozum: 'Çözüm', senaryo: 'Senaryo', etki: 'UX etkisi', storyler: "Story'ler", tartisma: 'Tartışma', karar: 'Karar' };

// Belge bölümü; içeriği yoksa çizilmez.
const bolumHtml = (ad, icerik) => (icerik
  ? `<section class="belge-bolum" data-bolum="${ad}" id="belge-${ad}"><h3 class="belge-baslik">${BOLUM_BASLIKLARI[ad]}</h3>${icerik}</section>`
  : '');

// Oturum düğmesi: aşamaya göre metin, öznitelik ve tek satır açıklama üretir.
// Story'ler yazılıysa Claude yeniden plan yazmaz; taslak onay bekliyorsa planı gözden geçirtir.
export function oturumDugmesiHtml(ayrinti, oturum = false, plan = null) {
  const storyVar = Array.isArray(ayrinti?.adimlar) && ayrinti.adimlar.length > 0;
  const taslakVar = Boolean(plan?.taslak && !plan?.onayli);
  let metin;
  let aciklama;
  if (storyVar) {
    metin = "Claude'a sor";
    aciklama = "Story'ler yazılı, Claude yeniden plan yazmaz, durumu özetler";
  } else if (taslakVar) {
    metin = 'Planı gözden geçir';
    aciklama = 'Plan onay bekliyor, Claude yeniden plan yazmaz';
  } else if (oturum) {
    metin = 'Planlamaya devam et';
    aciklama = 'Önceki konuşma kaldığı yerden sürer';
  } else {
    metin = 'Planla';
    aciklama = "Claude bu Epic'i plan kipinde planlar";
  }
  const oznitelik = oturum ? 'data-oturum-devam="1"' : 'data-oturum-ac="1"';
  return `<wa-button ${oznitelik}>${kac(metin)}</wa-button><p class="oturum-aciklama">${kac(aciklama)}</p>`;
}

// Sağ bölme: Epic belgesi. Başlığın altında yapışkan bölüm göstergesi; sıra: ozet, cozum, senaryo, etki, storyler, tartisma, karar.
// oturum: Epic'in kayıtlı Claude oturumu var mı. kosu: 261 durum() anlık görüntüsü, maliyet: /api/maliyet yanıtı.
// kararKutusu: epicKararHtml çıktısı (karar bölümünde). is: iş dosyası (özet ve sadelik satırı için).
// plan (isteğe bağlı): { taslak, onayli, tartisma } — /api/epic yanıtının alanları.
// deterministik (isteğe bağlı): /api/epic `deterministik` özeti; cozum bölümünde sadelik satırının altına çizilir.
// epik (isteğe bağlı): epicVerisi çıktısı; etki, figma ve senaryo buradan okunur.
export function epicSagHtml(ayrinti, oturum = false, kosu = null, maliyet = null, kararKutusu = '', is = null, plan = null, deterministik = null, epik = null, kararlar = []) {
  if (!ayrinti) return '<section class="epic-sag"><p class="bos">Bir Epic seç</p></section>';
  const aktif = asamaDizini(ayrinti.durum);
  const asamalar = `<ol class="asamalar">${ASAMALAR.map(([ad], i) => `<li class="${i === aktif ? 'aktif' : i < aktif ? 'tamam' : ''}"><wa-badge variant="${i === aktif ? 'brand' : i < aktif ? 'success' : 'neutral'}">${kac(ad)}</wa-badge></li>`).join('')}</ol>`;
  const onayli = plan?.onayli ?? null;
  const tartisma = plan?.tartisma ?? null;
  const yapi = onayli?.yapi ?? plan?.taslak?.yapi ?? null;
  const planSerit = plan
    ? asamaSeridiHtml(
      { ...ayrinti, onay: Boolean(ayrinti.onay || onayli) },
      { ...(yapi ?? {}), tartisma: Array.isArray(tartisma?.turlar) && tartisma.turlar.length > 0 },
    )
    : '';
  const sadelik = sadelikSatiriHtml(is) + deterministikSatiriHtml(deterministik);
  const oturumDugme = oturumDugmesiHtml(ayrinti, oturum, plan);
  const kosulabilir = ayrinti.adimlar.filter((s) => !s.bitti && s.onayli).map((s) => s.no);
  const epicKostur = kosulabilir.length
    ? `<wa-button class="epic-kostur" variant="brand" data-epic-kostur="1">Epic'i koştur</wa-button>`
    : '';
  const storyler = ayrinti.adimlar.length ? ayrinti.adimlar.map((s) => storyHtml(s, kosu, maliyet)).join('') : '';
  const karar = `<form class="karar" data-epic="${kac(ayrinti.no)}"><wa-textarea name="metin" placeholder="Yorum yaz…"></wa-textarea><wa-button type="submit" data-tur="yorum">Yorum</wa-button></form><p class="bos karar-durum"></p>`;
  const cozum = `${planSerit}${sadelik}${plan ? planBolumuHtml(plan) : ''}${tartismaOzetHtml(tartisma)}`;
  const bolumler = [
    ['ozet', ozetHtml(is)],
    ['cozum', cozum],
    ['senaryo', senaryoKartiHtml(epik?.senaryo)],
    ['etki', etkiBolumHtml(epik)],
    ['storyler', storyler],
    ['tartisma', tartismaHtml(tartisma)],
    ['karar', `${kararKutusu}${kararGecmisiHtml(kararlar)}${karar}`],
  ];
  const dolu = bolumler.filter(([, icerik]) => icerik);
  const gosterge = dolu.length
    ? `<nav class="belge-gosterge" aria-label="Epic bölümleri">${dolu.map(([ad]) => `<a class="belge-git" href="#belge-${ad}">${BOLUM_BASLIKLARI[ad]}</a>`).join('')}</nav>`
    : '';
  return `<section class="epic-sag"><h2>${kac(ayrinti.ad)}</h2><div class="sag-bildirim"></div>${gosterge}${asamalar}<div class="oturum-satir">${oturumDugme}${epicKostur}</div>${dolu.map(([ad, icerik]) => bolumHtml(ad, icerik)).join('')}</section>`;
}

export function epicHtml(epicler, ayrinti, is = null) {
  const sol = `<aside class="epic-sol"><h2>Epic'ler</h2>${epicListeHtml(epicler, ayrinti)}</aside>`;
  return `<div class="epic-kok">${sol}${epicOrtaHtml(is)}${epicSagHtml(ayrinti)}</div>`;
}

// Story'ye Kabul onayı yazar (PLAN.md'de - Kabul onayı: evet). Sunucu yanıtı döner.
export function kabulOnayla(no, api) {
  return api('/api/kabul-onay', { adim: no });
}

// Epic kararı: red/yorum metni boşsa sunucuya gitmez. Başarıda { tamam: true, karar }.
export async function kararGonder({ epic, tur, metin = '' }, api) {
  const temiz = String(metin ?? '').trim();
  if ((tur === 'red' || tur === 'yorum') && temiz === '') {
    return { tamam: false, hata: `${tur === 'red' ? 'Red' : 'Yorum'} için metin yaz` };
  }
  try {
    const karar = await api('/api/karar', { epic, tur, metin: temiz });
    return { tamam: true, karar };
  } catch (hata) {
    return { tamam: false, hata: hata.message };
  }
}

// Ekran bu Epic'in iş dosyasını panel sunucusundan alır (yoksa null).
export async function epicIsYukle(no, api) {
  const yanit = await api('/api/epic-is?no=' + encodeURIComponent(no));
  return yanit?.is ?? null;
}

// Ekran iş dosyasını ve oturum durumunu tek istekte alır: { is, oturum }.
export async function epicIsBilgi(no, api) {
  const yanit = await api('/api/epic-is?no=' + encodeURIComponent(no));
  return { is: yanit?.is ?? null, oturum: yanit?.oturum === true };
}
