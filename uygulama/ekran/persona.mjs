// Personalar ekranı: takımdaki personaların kartları; sil, ekle ve her personaya geri bildirim (yorum).
// Veri /api/durum'un personaTakim alanından gelir; her değişiklik POST /api/persona-takim ile tüm takım gövdesiyle kaydedilir.
// Ekranın HTML'ini kendisi yazar; panel/ altından içe aktarım yok.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const RENKLER = ['persona-a', 'persona-b', 'persona-c', 'persona-d'];
const yorumMetni = (y) => (typeof y === 'string' ? y : String(y?.metin ?? ''));

// novalidate: zorunluluk kontrolü aşağıda JS'te yapılır (Web Awesome geçerliliği asenkron güncellenir).
const EKLE_FORMU = `<form id="persona-ekle" class="persona-ekle" novalidate>
  <label class="persona-alan"><span class="etiket">Ad</span><wa-input name="ad" maxlength="60" required></wa-input></label>
  <label class="persona-alan"><span class="etiket">Optimize eder</span><wa-textarea name="optimize" rows="2" maxlength="400" required></wa-textarea></label>
  <label class="persona-alan"><span class="etiket">Körlüğü</span><wa-textarea name="korluk" rows="2" maxlength="400"></wa-textarea></label>
  <label class="persona-alan"><span class="etiket">Sorusu</span><wa-textarea name="soru" rows="2" maxlength="400"></wa-textarea></label>
  <wa-button type="submit" variant="brand">Persona ekle</wa-button>
</form>`;

function kartHtml(p, i) {
  const notlar = (Array.isArray(p?.yorumlar) ? p.yorumlar : [])
    .map((y) => `<div class="persona-not">${kac(yorumMetni(y))}</div>`)
    .join('');
  const bas = String(p?.ad ?? '').trim().charAt(0).toLocaleUpperCase('tr') || '?';
  return `<div class="persona-kart ${RENKLER[i % RENKLER.length]}" data-index="${i}">
    <div class="persona-bas">
      <span class="avatar">${kac(bas)}</span><span class="ad">${kac(p?.ad ?? '—')}</span>
      <wa-button size="small" appearance="plain" data-persona-sil="${i}" title="personayı sil">sil</wa-button>
    </div>
    <div class="persona-govde">
      <div class="ara-alan"><span>optimize eder</span> ${kac(p?.optimize ?? '—')}</div>
      <div class="ara-alan"><span>körlüğü</span> ${kac(p?.korluk ?? '—')}</div>
      <div class="ara-alan"><span>sorusu</span> ${kac(p?.soru ?? '—')}</div>
    </div>
    ${notlar ? `<div class="persona-notlar">${notlar}</div>` : ''}
    <form class="persona-yorum" data-persona-yorum="${i}">
      <wa-input size="small" name="metin" type="text" maxlength="500" placeholder="yorum / geri bildirim" aria-label="${kac(p?.ad)} için geri bildirim"></wa-input>
      <wa-button size="small" type="submit">gönder</wa-button>
    </form>
  </div>`;
}

// Takım verisinden ekran HTML'i. Takım yoksa ya da boşsa "henüz persona yok" gösterir.
export function personaOrta(takim) {
  const liste = Array.isArray(takim?.personalar) ? takim.personalar : [];
  const kartlar = liste.length
    ? `<div class="persona-liste">${liste.map(kartHtml).join('')}</div>`
    : '<p class="bos">henüz persona yok</p>';
  return `<section class="kart"><h2>Personalar</h2><p class="persona-hata" data-persona-hata role="alert"></p>${kartlar}</section>
  <section class="kart"><h2>Yeni persona</h2>${EKLE_FORMU}</section>`;
}

// Yarışan çizimlerde yalnız en son başlayan çizim ekrana yazar.
let sayac = 0;
// Bir kayıt sürerken ikinci değişiklik gönderilmez (çift tıklama).
let yaziliyor = false;

async function takimOku(mdk) {
  const t = (await mdk.api('/api/durum'))?.personaTakim;
  return t && Array.isArray(t.personalar) ? t : { personalar: [] };
}

// Güncel takımı okur, `sirala` ile değiştirir ve kaydeder. `sirala` hata metni dönerse kaydedilmez.
// Başarıda ekran yeniden çizilir; hata varsa ekranda gösterilir.
async function degistir(mdk, kap, sirala) {
  const hataYaz = (metin) => {
    const el = kap.querySelector?.('[data-persona-hata]');
    if (el) el.textContent = metin;
  };
  if (yaziliyor) return;
  yaziliyor = true;
  try {
    const yeni = sirala(await takimOku(mdk));
    if (typeof yeni === 'string') return hataYaz(yeni);
    const sonuc = await mdk.api('/api/persona-takim', yeni);
    if (sonuc?.tamam !== true) return hataYaz(sonuc?.hata ?? 'Takım kaydedilemedi');
  } catch (e) {
    return hataYaz(e?.message ?? String(e));
  } finally {
    yaziliyor = false;
  }
  await personaBagla({ kap, mdk });
}

export async function personaBagla({ kap, mdk } = {}) {
  const sira = ++sayac;
  let takim;
  try {
    takim = await takimOku(mdk);
  } catch (e) {
    if (sira === sayac) kap.innerHTML = `<wa-callout variant="danger">Veri alınamadı: ${kac(e?.message ?? e)}</wa-callout>`;
    return;
  }
  if (sira !== sayac) return; // daha yeni bir çizim başladı
  kap.innerHTML = personaOrta(takim);

  // Her çizimde yeni düğme ve formlar oluşur; dinleyici birikmez.
  kap.querySelectorAll('[data-persona-sil]').forEach((dugme) => {
    const i = Number(dugme.dataset.personaSil);
    const ad = takim.personalar[i]?.ad;
    dugme.addEventListener('click', () => degistir(mdk, kap, (g) => {
      const k = g.personalar.findIndex((p) => p.ad === ad);
      if (k < 0) return 'Persona bulunamadı; ekranı yenileyin.';
      return { ...g, personalar: g.personalar.filter((_, j) => j !== k) };
    }));
  });

  const ekle = kap.querySelector('#persona-ekle');
  ekle?.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const yeniP = {
      ad: ekle.elements.ad.value.trim(),
      optimize: ekle.elements.optimize.value.trim(),
      korluk: ekle.elements.korluk.value.trim(),
      soru: ekle.elements.soru.value.trim(),
    };
    if (!yeniP.ad || !yeniP.optimize) {
      degistir(mdk, kap, () => 'Ad ve optimize alanları zorunlu.');
      return;
    }
    degistir(mdk, kap, (g) => {
      const adAnahtar = yeniP.ad.toLocaleLowerCase('tr');
      if (g.personalar.some((p) => String(p.ad ?? '').toLocaleLowerCase('tr') === adAnahtar)) {
        return `"${yeniP.ad}" adı takımda zaten var.`;
      }
      return { ...g, personalar: [...g.personalar, yeniP] };
    });
  });

  kap.querySelectorAll('form[data-persona-yorum]').forEach((form) => {
    const ad = takim.personalar[Number(form.dataset.personaYorum)]?.ad;
    form.addEventListener('submit', (olay) => {
      olay.preventDefault();
      const metin = form.elements.metin.value.trim();
      if (!metin) return;
      degistir(mdk, kap, (g) => {
        const k = g.personalar.findIndex((p) => p.ad === ad);
        if (k < 0) return 'Persona bulunamadı; ekranı yenileyin.';
        const personalar = g.personalar.map((p, j) => (j === k
          ? { ...p, yorumlar: [...(Array.isArray(p.yorumlar) ? p.yorumlar : []), { metin, ts: Date.now() }] }
          : p));
        return { ...g, personalar };
      });
    });
  });
}
