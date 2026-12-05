// Masaüstü ekranı: sol Epic listesi, orta Pano ya da Epic iş dosyası, sağ Epic ayrıntısı, alt durum çubuğu.
// Veri yalnız window.mdk köprüsünden (yerel panel sunucusu) gelir. İçe aktarılınca DOM'a dokunmaz.

import { panoVerisi, panoHtml, panoKartlarHtml, istekGonder } from './pano.mjs';
import { epicListesi, epicAyrinti, epicListeHtml, epicOrtaHtml, epicSagHtml, epicIsYukle, kabulOnayla, kararGonder } from './epic.mjs';
import { cubukVerisi } from './durum-cubugu.mjs';

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Tek bir kaynağın hatası ekranın geri kalanını düşürmez: boş değer döner.
const dene = (is) => is.catch(() => null);

// Yerel saatle bu ay: YYYY-AA
const buAy = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`;
};

// Pano'daki "Bu ay maliyet": abonelik ücretlerinin para birimine göre toplamı. Ücret yoksa null.
function maliyetOzeti(maliyet) {
  const toplam = {};
  for (const a of Array.isArray(maliyet?.abonelikler) ? maliyet.abonelikler : []) {
    if (typeof a?.ucret !== 'number') continue;
    const birim = a.paraBirimi ?? 'USD';
    toplam[birim] = (toplam[birim] ?? 0) + a.ucret;
  }
  const parcalar = Object.entries(toplam).map(([birim, n]) => {
    const metin = Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
    return `${metin} ${({ USD: '$', TRY: '₺', EUR: '€' })[birim] ?? birim}`;
  });
  return parcalar.length ? parcalar.join(' · ') : null;
}

const cubukHtml = (parcalar) => parcalar
  .map((p) => `<span class="parca${p.tur === 'uyari' ? ' uyari' : ''}">${kac(p.metin)}</span>`)
  .join('<span class="ayrac">·</span>');

export async function ekraniKur({ belge, mdk }) {
  const sol = belge.getElementById('sol');
  const orta = belge.getElementById('orta');
  const sag = belge.getElementById('sag');
  const durum = belge.getElementById('durum');
  const api = (yol, govde) => mdk.api(yol, govde);
  let gorunum = { tur: 'pano' }; // ya da { tur: 'epic', no }
  let gonderiyor = false; // istek gönderimi sürerken ikinci gönderim yok sayılır

  const hata = (el, neden) => { el.innerHTML = `<p class="bos">Veri alınamadı: ${kac(neden?.message ?? neden)}</p>`; };
  const guvenli = (el, is) => is.catch((e) => hata(el, e));

  // İstek düğmesi: gönderim sürerken "Gönderiliyor…" ve devre dışı.
  function gonderimGoster() {
    const dugme = orta.querySelector?.('#istek button[type=submit]');
    if (!dugme) return;
    dugme.disabled = gonderiyor;
    dugme.textContent = gonderiyor ? 'Gönderiliyor…' : 'Plan modunda başlat';
  }

  // Sol bölme her zaman Epic listesi ve Pano dönüşü taşır.
  function solYaz(d, secili) {
    sol.innerHTML = `<h2>Epic'ler</h2><button type="button" class="pano-don" data-pano="1">← Pano</button>${epicListeHtml(epicListesi(d), secili)}`;
  }

  async function panoGoster() {
    const [d, maliyet] = await Promise.all([api('/api/durum'), dene(api(`/api/maliyet?ay=${buAy()}`))]);
    gorunum = { tur: 'pano' };
    solYaz(d, null);
    const veri = panoVerisi({ ...d, maliyet: maliyetOzeti(maliyet) });
    // Pano zaten açıksa yalnız kartlar yenilenir: istek kutusundaki metin, odak ve sonuç mesajı kalır.
    const kartlar = orta.querySelector?.('#pano-kartlar');
    if (kartlar) kartlar.innerHTML = panoKartlarHtml(veri);
    else orta.innerHTML = panoHtml(veri);
    gonderimGoster();
    sag.innerHTML = epicSagHtml(null);
  }

  async function epicGoster(no) {
    const d = await api('/api/durum');
    const ayrinti = epicAyrinti(d, no);
    if (!ayrinti) return panoGoster();
    gorunum = { tur: 'epic', no: ayrinti.no };
    const is = await dene(epicIsYukle(ayrinti.no, api));
    solYaz(d, ayrinti);
    orta.innerHTML = epicOrtaHtml(is);
    sag.innerHTML = epicSagHtml(ayrinti);
  }

  const gorunumYenile = () => (gorunum.tur === 'epic' ? epicGoster(gorunum.no) : panoGoster());

  // Durum çubuğu: abonelik payı, Orca, git. Pano/Epic yenilemesinden bağımsız çalışır.
  async function cubukYenile() {
    const [d, maliyet, orca] = await Promise.all([
      dene(api('/api/durum')),
      dene(api(`/api/maliyet?ay=${buAy()}`)),
      dene(api('/api/orca')),
    ]);
    durum.innerHTML = cubukHtml(cubukVerisi(maliyet, orca, d?.depo?.var ? d.depo : null));
  }

  // Açık ekran ve durum çubuğu birlikte yenilenir; biri hata verse öteki çizilir.
  const yenileTumu = () => Promise.all([gorunumYenile().catch((e) => hata(orta, e)), cubukYenile()]);

  sol.addEventListener('click', (olay) => {
    const hedef = olay.target.closest?.('button');
    if (!hedef) return;
    if (hedef.dataset.pano) guvenli(orta, panoGoster());
    else if (hedef.dataset.epic) guvenli(orta, epicGoster(hedef.dataset.epic));
  });

  sag.addEventListener('click', (olay) => {
    const hedef = olay.target.closest?.('.kabul-onay');
    if (!hedef) return;
    hedef.disabled = true;
    kabulOnayla(Number(hedef.dataset.adim), api)
      .then(() => gorunumYenile())
      .catch((e) => hata(sag, e));
  });

  // Pano'daki istek formu: boş istek gönderilmez, başarıda Pano yenilenir ve sonuç yazılır.
  // Gönderim bitene kadar düğme kilitli; başarıda kutu boşalır, sonuç mesajı bir sonraki gönderime kadar kalır.
  orta.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const form = olay.target;
    if (form.id !== 'istek' || gonderiyor) return;
    const metin = form.querySelector('input').value;
    const mesaj = (yazi) => { const bilgi = orta.querySelector?.('#istek-durum'); if (bilgi) bilgi.textContent = yazi; };
    gonderiyor = true;
    gonderimGoster();
    mesaj('');
    istekGonder(metin, api)
      .then(async (sonuc) => {
        if (sonuc.tamam) {
          const kutu = orta.querySelector?.('#istek-metin');
          if (kutu) kutu.value = '';
          await panoGoster();
        }
        mesaj(sonuc.tamam ? `Epic ${sonuc.epic} oluşturuldu` : sonuc.hata);
      })
      .catch((e) => mesaj(e?.message ?? String(e)))
      .finally(() => { gonderiyor = false; gonderimGoster(); });
  });

  // Epic'teki karar formu (yorum): metin boşsa sunucuya gitmez.
  sag.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const form = olay.target;
    if (!form.classList.contains('karar')) return;
    const bilgi = form.nextElementSibling;
    kararGonder({ epic: form.dataset.epic, tur: 'yorum', metin: form.elements.metin.value }, api)
      .then((sonuc) => {
        bilgi.textContent = sonuc.tamam ? 'Yorum kaydedildi' : sonuc.hata;
        if (sonuc.tamam) form.elements.metin.value = '';
      })
      .catch((e) => { bilgi.textContent = e.message; });
  });

  // Canlı olay (PLAN, koşu, karar değişti): açık ekran ve durum çubuğu kendiliğinden yenilenir.
  mdk.olay(() => yenileTumu());

  await Promise.all([guvenli(orta, panoGoster()), cubukYenile()]);

  return {
    epicSec: (no) => epicGoster(String(no)),
    panoyaDon: () => panoGoster(),
    yenile: () => yenileTumu(),
  };
}

// Tarayıcıda/Electron'da (köprü varsa) kendiliğinden başlar; içe aktarmada hiçbir şey yapmaz.
if (globalThis.window?.mdk) {
  ekraniKur({ belge: document, mdk: window.mdk }).catch((e) => console.error('MDK ekranı açılamadı', e));
}
