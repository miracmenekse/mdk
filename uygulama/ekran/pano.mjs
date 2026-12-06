// Pano ekranı: istek kutusu, onay bekleyenler, çalışan koşular, bu ay maliyet, son olaylar.
// Saf işlevler (panoVerisi, panoHtml, istekGonder) DOM gerektirmez; DOM bağlama panoBagla() içinde.
// Modül içe aktarılınca DOM'a dokunmaz.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const tamamlandi = (durum) => /^tamamland/i.test(String(durum ?? ''));

// Onay bekleyen: tamamlanmamış Epic'te bitmemiş, kabul'ü olan ve kabulOnay'ı olmayan story'ler.
function onayBekleyenler(plan) {
  const sonuc = [];
  for (const epic of plan?.kategoriler ?? []) {
    if (tamamlandi(epic.durum)) continue;
    const bekleyen = (epic.adimlar ?? []).filter((s) => !s.bitti && s.kabulOnay !== true && (s.kabul?.length ?? 0) > 0);
    if (bekleyen.length === 0) continue;
    sonuc.push({
      no: epic.no,
      ad: epic.ad,
      story: bekleyen.length,
      senaryo: bekleyen.reduce((t, s) => t + s.kabul.length, 0),
    });
  }
  return sonuc;
}

// Son olaylar: her gecmis kaydının commit'i; yeniden eskiye, en çok dört.
function sonOlaylar(gecmis, adet = 4) {
  return (gecmis ?? [])
    .filter((g) => g?.commit)
    .map((g) => ({ mesaj: g.commit.mesaj, tarih: g.commit.tarih }))
    .sort((a, b) => Date.parse(b.tarih) - Date.parse(a.tarih) || 0)
    .slice(0, adet);
}

// Yalnız gerçekten süren koşu Pano'da "Çalışan koşular" kartında görünür; bitmiş durumlar girmez.
const SURUYOR = new Set(['calisiyor', 'regresyon', 'persona']);

export function panoVerisi(durum = {}) {
  const simdi = durum.simdi;
  return {
    onayBekleyen: onayBekleyenler(durum.plan),
    kosular: simdi && SURUYOR.has(simdi.durum) ? [simdi] : [],
    maliyet: durum.maliyet ?? null,
    olaylar: sonOlaylar(durum.gecmis),
  };
}

const kart = (baslik, icerik) => `<wa-card class="kart"><h2>${kac(baslik)}</h2>${icerik}</wa-card>`;

export function panoIskeletHtml() {
  const oge = '<div class="kart"><wa-skeleton effect="sheen"></wa-skeleton></div>';
  return `<div class="kartlar">${oge}${oge}${oge}</div>`;
}

// Canlı güncellemede yalnız bu bölüm yenilenir; istek formu ve yazılan metin ona dokunmaz.
export function panoKartlarHtml(veri) {
  const onay = veri.onayBekleyen.length
    ? `<ul class="liste">${veri.onayBekleyen.map((e) => `<li><strong>${kac(e.ad)}</strong><span class="sayi">${e.story} story · ${e.senaryo} senaryo</span></li>`).join('')}</ul>`
    : '<p class="bos">Onay bekleyen yok</p>';
  const kosu = veri.kosular.length
    ? `<ul class="liste">${veri.kosular.map((k) => `<li><strong>${kac(k.baslik)}</strong><span class="sayi">${kac(k.model)} · ${kac(k.durum)}</span></li>`).join('')}</ul>`
    : '<p class="bos">Çalışan koşu yok</p>';
  const maliyet = veri.maliyet == null
    ? '<p class="bos">Veri yok</p>'
    : `<p class="buyuk">${kac(veri.maliyet)}</p>`;
  const olaylar = veri.olaylar.length
    ? `<ul class="liste">${veri.olaylar.map((o) => `<li><span>${kac(o.mesaj)}</span><span class="sayi">${kac(o.tarih)}</span></li>`).join('')}</ul>`
    : '<p class="bos">Henüz olay yok</p>';
  return `<div class="kartlar">
    ${kart('Onay bekleyenler', onay)}
    ${kart('Çalışan koşular', kosu)}
    ${kart('Bu ay maliyet', maliyet)}
  </div>
  ${kart('Son olaylar', olaylar)}`;
}

export function panoHtml(veri) {
  return `
<div class="pano">
  <h1>Ne geliştirmek istiyorsun?</h1>
  <form id="istek" class="istek">
    <wa-input id="istek-metin" value="" placeholder="Bir iş yaz…" autocomplete="off"></wa-input>
    <wa-button type="submit" variant="brand">Plan modunda başlat</wa-button>
  </form>
  <div id="istek-durum"></div>
  <div id="pano-kartlar">${veri ? panoKartlarHtml(veri) : panoIskeletHtml()}</div>
</div>`;
}

// İsteği yapılacaklara ekler, sonra Epic'e çevirir. Boş istek gönderilmez.
export async function istekGonder(baslik, api) {
  const metin = String(baslik ?? '').trim();
  if (!metin) return { tamam: false, hata: 'İstek boş olamaz' };
  try {
    const liste = await api('/api/yapilacak', { islem: 'ekle', baslik: metin });
    if (!liste?.tamam) return { tamam: false, hata: liste?.hata ?? 'İş eklenemedi' };
    const yeni = liste.liste.at(-1);
    const epic = await api('/api/yapilacak-epic', { id: yeni.id });
    if (!epic?.tamam) return { tamam: false, hata: epic?.hata ?? 'Epic\'e çevrilemedi' };
    return { tamam: true, epic: epic.epic };
  } catch (hata) {
    return { tamam: false, hata: hata.message };
  }
}

// DOM bağlama: #pano kökünü doldurur, formu istekGonder'e bağlar. Yalnız tarayıcıda/Electron'da çağrılır.
export async function panoBagla() {
  const kok = document.getElementById('pano');
  if (!kok) return;
  const yenile = async () => {
    const durum = await window.mdk.api('/api/durum');
    kok.innerHTML = panoHtml(panoVerisi(durum));
    document.getElementById('istek').addEventListener('submit', async (olay) => {
      olay.preventDefault();
      const girdi = document.getElementById('istek-metin');
      const bilgi = document.getElementById('istek-durum');
      const sonuc = await istekGonder(girdi.value, (yol, govde) => window.mdk.api(yol, govde));
      bilgi.textContent = sonuc.tamam ? `Epic ${sonuc.epic} oluşturuldu` : sonuc.hata;
      if (sonuc.tamam) await yenile();
    });
  };
  await yenile();
}
