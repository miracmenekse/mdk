// Epic ekranı: Epic listesi, Epic ayrıntısı (durum adımları, story'ler, senaryolar, Kabul onayı), kararlar.
// Saf işlevler DOM gerektirmez; modül içe aktarılınca DOM'a dokunmaz.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ASAMALAR = [['Analiz', /^analiz/i], ['Tasarım', /^tasar/i], ['Geliştirme', /^geli/i], ['Tamamlandı', /^tamamland/i]];

// Numaralı Epic: no sayısal (ör. 61, 10.1). "Panel" gibi numarasızlar listeye girmez.
const numarali = (epic) => epic?.no !== null && epic?.no !== undefined && /^\d+(\.\d+)?$/.test(String(epic.no));

// Story onay bekliyor: bitmemiş, kabul ölçütü var, Kabul onayı yok (pano ile aynı kural).
const onayBekliyor = (s) => !s.bitti && s.kabulOnay !== true && (s.kabul?.length ?? 0) > 0;

export function epicListesi(durum = {}) {
  return (durum.plan?.kategoriler ?? [])
    .filter(numarali)
    .map((e) => ({ no: e.no, ad: e.ad, durum: e.durum ?? null, onayBekliyor: (e.adimlar ?? []).some(onayBekliyor) }))
    .sort((a, b) => Number(b.no) - Number(a.no));
}

export function epicAyrinti(durum = {}, no) {
  const e = (durum.plan?.kategoriler ?? []).find((k) => numarali(k) && String(k.no) === String(no));
  if (!e) return null;
  return {
    no: e.no,
    ad: e.ad,
    durum: e.durum ?? null,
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

// Sol bölmenin Epic listesi (ekran.mjs de kullanır).
export const epicListeHtml = (epicler, ayrinti) => {
  if (!epicler.length) return '<p class="bos">Numaralı Epic yok</p>';
  return `<ul class="liste">${epicler.map((e) => `<li><button type="button" class="epic-sec${ayrinti && String(ayrinti.no) === String(e.no) ? ' secili' : ''}" data-epic="${kac(e.no)}"><strong>${kac(e.ad)}</strong></button>${e.onayBekliyor ? '<span class="rozet">Onay bekliyor</span>' : ''}</li>`).join('')}</ul>`;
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

// Koşan story'nin canlı satırı: simdi.adim bu story'yi gösteriyorsa "koşuyor · model · deneme 1/2 · aşama".
const canliSatir = (s, kosu) => {
  const simdi = kosu?.simdi ?? s.simdi;
  if (!simdi || !ayniNo(simdi.adim, s.no) || simdi.durum === 'gecti') return '';
  const deneme = Number.isFinite(Number(simdi.deneme)) ? `deneme ${simdi.deneme}/2` : null;
  const parcalar = ['koşuyor', simdi.model, deneme, simdi.aciklama].filter(Boolean);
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
    ? '<span class="rozet">Kabul onaylandı</span>'
    : `<button type="button" class="kabul-onay" data-adim="${kac(s.no)}">Kabul onayla</button>`;
  const kostur = !s.bitti && s.onayli
    ? `<button type="button" class="kostur" data-kostur="${kac(s.no)}">Koştur</button>`
    : '';
  const durum = durumSatiri(s, kosu);
  const durumHtml = durum ? `<p class="kosu-durum ${durum.tur}">${kac(durum.metin)}</p>` : '';
  return `<div class="story"><strong>${kac(s.no)} · ${kac(s.baslik)}</strong>${s.bitti ? ' <span class="sayi">bitti</span>' : ''}${senaryo}<div class="onay">${onay}${kostur}</div>${canliSatir(s, kosu)}${durumHtml}${maliyetSatiri(s, maliyet)}</div>`;
};

// Orta bölme: Epic'in iş dosyası (yoksa açıklama).
export function epicOrtaHtml(is = null) {
  return `<section class="epic-orta"><h2>İş dosyası</h2>${is ? `<pre class="is">${kac(is)}</pre>` : '<p class="bos">İş dosyası yok</p>'}</section>`;
}

// Sağ bölme: Epic ayrıntısı (durum adımları, story'ler, senaryolar, Kabul onayı, karar formu). Seçim yoksa ipucu.
// oturum: Epic'in kayıtlı Claude oturumu var mı. kosu: 261 durum() anlık görüntüsü, maliyet: /api/maliyet yanıtı.
export function epicSagHtml(ayrinti, oturum = false, kosu = null, maliyet = null) {
  if (!ayrinti) return '<section class="epic-sag"><p class="bos">Bir Epic seç</p></section>';
  const aktif = asamaDizini(ayrinti.durum);
  const asamalar = `<ol class="asamalar">${ASAMALAR.map(([ad], i) => `<li class="${i === aktif ? 'aktif' : i < aktif ? 'tamam' : ''}">${kac(ad)}</li>`).join('')}</ol>`;
  const oturumDugme = oturum
    ? '<button type="button" data-oturum-devam="1">Devam et</button>'
    : '<button type="button" data-oturum-ac="1">Oturumu aç</button>';
  const kosulabilir = ayrinti.adimlar.filter((s) => !s.bitti && s.onayli).map((s) => s.no);
  const epicKostur = kosulabilir.length
    ? `<button type="button" class="epic-kostur" data-epic-kostur="1">Epic'i koştur</button>`
    : '';
  const storyler = ayrinti.adimlar.length
    ? ayrinti.adimlar.map((s) => storyHtml(s, kosu, maliyet)).join('')
    : '<p class="bos">Story yok</p>';
  const karar = `<form class="karar" data-epic="${kac(ayrinti.no)}"><textarea name="metin" placeholder="Yorum yaz…"></textarea><button type="submit" data-tur="yorum">Yorum</button></form><p class="bos karar-durum"></p>`;
  return `<section class="epic-sag"><h2>${kac(ayrinti.ad)}</h2>${asamalar}<div class="oturum-satir">${oturumDugme}${epicKostur}</div>${storyler}${karar}</section>`;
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
