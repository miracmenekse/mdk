// Epic ekranı: Epic listesi, Epic ayrıntısı (durum adımları, story'ler, senaryolar, Kabul onayı), kararlar.
// Saf işlevler DOM gerektirmez; DOM bağlama epicBagla() içinde. Modül içe aktarılınca DOM'a dokunmaz.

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

const storyHtml = (s) => {
  const senaryo = s.senaryolar.length
    ? `<ul class="senaryolar">${s.senaryolar.map((k) => `<li>${kac(k)}</li>`).join('')}</ul>`
    : '<p class="bos">Kabul ölçütü yok</p>';
  const onay = s.onayli
    ? '<span class="rozet">Kabul onaylandı</span>'
    : `<button type="button" class="kabul-onay" data-adim="${kac(s.no)}">Kabul onayla</button>`;
  return `<div class="story"><strong>${kac(s.no)} · ${kac(s.baslik)}</strong>${s.bitti ? ' <span class="sayi">bitti</span>' : ''}${senaryo}<div class="onay">${onay}</div></div>`;
};

// Orta bölme: Epic'in iş dosyası (yoksa açıklama).
export function epicOrtaHtml(is = null) {
  return `<section class="epic-orta"><h2>İş dosyası</h2>${is ? `<pre class="is">${kac(is)}</pre>` : '<p class="bos">İş dosyası yok</p>'}</section>`;
}

// Sağ bölme: Epic ayrıntısı (durum adımları, story'ler, senaryolar, Kabul onayı, karar formu). Seçim yoksa ipucu.
// oturum: Epic'in kayıtlı Claude oturumu var mı. Varsa "Devam et", yoksa "Oturumu aç" düğmesi.
export function epicSagHtml(ayrinti, oturum = false) {
  if (!ayrinti) return '<section class="epic-sag"><p class="bos">Bir Epic seç</p></section>';
  const aktif = asamaDizini(ayrinti.durum);
  const asamalar = `<ol class="asamalar">${ASAMALAR.map(([ad], i) => `<li class="${i === aktif ? 'aktif' : i < aktif ? 'tamam' : ''}">${kac(ad)}</li>`).join('')}</ol>`;
  const oturumDugme = oturum
    ? '<button type="button" data-oturum-devam="1">Devam et</button>'
    : '<button type="button" data-oturum-ac="1">Oturumu aç</button>';
  const storyler = ayrinti.adimlar.length ? ayrinti.adimlar.map(storyHtml).join('') : '<p class="bos">Story yok</p>';
  const karar = `<form class="karar" data-epic="${kac(ayrinti.no)}"><textarea name="metin" placeholder="Yorum yaz…"></textarea><button type="submit" data-tur="yorum">Yorum</button></form><p class="bos karar-durum"></p>`;
  return `<section class="epic-sag"><h2>${kac(ayrinti.ad)}</h2>${asamalar}<div class="oturum-satir">${oturumDugme}</div>${storyler}${karar}</section>`;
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

// DOM bağlama: #epic kökünü doldurur, tıklamaları ve formu kararlara bağlar; /olay ile yenilenir.
// Yalnız tarayıcıda/Electron'da çağrılır.
export async function epicBagla() {
  const kok = document.getElementById('epic');
  if (!kok) return;
  const api = (yol, govde) => window.mdk.api(yol, govde);
  let secili = null;
  let durum = null;

  const yenile = async () => {
    durum = await api('/api/durum');
    const epicler = epicListesi(durum);
    const no = secili ?? epicler[0]?.no ?? null;
    const ayrinti = no === null ? null : epicAyrinti(durum, no);
    secili = ayrinti?.no ?? null;
    const is = ayrinti ? await epicIsYukle(ayrinti.no, api).catch(() => null) : null;
    kok.innerHTML = epicHtml(epicler, ayrinti, is);
  };

  kok.addEventListener('click', async (olay) => {
    const hedef = olay.target.closest('button');
    if (!hedef) return;
    if (hedef.classList.contains('epic-sec')) {
      secili = hedef.dataset.epic;
      await yenile();
    } else if (hedef.classList.contains('kabul-onay')) {
      hedef.disabled = true;
      await kabulOnayla(Number(hedef.dataset.adim), api);
      await yenile();
    }
  });

  kok.addEventListener('submit', async (olay) => {
    olay.preventDefault();
    const form = olay.target;
    const bilgi = form.nextElementSibling;
    const sonuc = await kararGonder({ epic: form.dataset.epic, tur: 'yorum', metin: form.elements.metin.value }, api);
    bilgi.textContent = sonuc.tamam ? 'Yorum kaydedildi' : sonuc.hata;
    if (sonuc.tamam) form.elements.metin.value = '';
  });

  window.mdk.olay(() => yenile());
  await yenile();
}
