// Modeller ekranı: token payı, görev modelleri, model × story matrisi ve Claude harcaması.
// Ekranın HTML'ini uygulamanın sınıflarıyla kendisi yazar; panel/ altından içe aktarım yok.
// Veri /api/durum'dan gelir; görev modeli kaydı POST /api/gorev-model ile yapılır.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const sayi = (n) => (Number.isFinite(n) ? Number(n).toLocaleString('tr-TR') : '—');
const kisa = (n) => {
  if (!Number.isFinite(n)) return '—';
  if (n < 1000) return String(n);
  return `${(n / 1000).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k`;
};
const yuzde = (n) => (Number.isFinite(n) ? `%${Math.round(n * 100)}` : '—');
const para = (n) => (Number.isFinite(n)
  ? `${Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`
  : '—');

function tokenPayi(snap) {
  const tel = snap?.telemetri?.var ? snap.telemetri : null;
  const cl = snap?.claude?.var ? snap.claude : null;
  const ocToken = tel && Number.isFinite(tel.toplam?.toplam)
    ? tel.toplam.toplam
    : (snap?.modeller || []).reduce((t, m) => t + (Number.isFinite(m.token) ? m.token : 0), 0);
  const clToken = cl && Number.isFinite(cl.toplam?.toplam) ? cl.toplam.toplam : 0;
  const toplam = ocToken + clToken;
  const ocPct = toplam > 0 ? Math.round((ocToken / toplam) * 100) : 0;
  const clPct = toplam > 0 ? 100 - ocPct : 0;
  const telPara = tel && Number.isFinite(tel.tasarruf?.listeFiyati)
    ? `~${para(tel.tasarruf.listeFiyati)} (kaçınılan)`
    : 'fiyat yok';
  const clPara = cl && Number.isFinite(cl.toplam?.maliyet) ? `~${para(cl.toplam.maliyet)}` : 'fiyat yok';
  return `<section class="kart token-payi">
    <h2>TOKEN PAYI</h2>
    <p class="soluk">ücretsiz vs ücretli</p>
    <div class="tp-satir"><span>OpenCode (ücretsiz)</span><b>${kac(kisa(ocToken))} token · %${ocPct}</b></div>
    <div class="tp-satir"><span>Claude</span><b>${kac(kisa(clToken))} token · %${clPct}</b></div>
    <p class="soluk">${kac(telPara)} · ${kac(clPara)}</p>
  </section>`;
}

function modelListesi(snap) {
  const modeller = Array.isArray(snap?.modeller) ? snap.modeller : [];
  if (!modeller.length) return '<p class="bos">model verisi yok</p>';
  const satirlar = modeller.map((m) =>
    `<li><wa-button appearance="plain" class="model-sec" data-model="${kac(m.model)}">` +
    `<b>${kac(m.model)}</b><span class="sayi">${sayi(m.deneme)} deneme · ${yuzde(m.ilkDenemeOrani)}</span>` +
    '</wa-button></li>').join('');
  return `<ul class="model-liste">${satirlar}</ul>`;
}

function gorevModelleri(snap) {
  const gorevler = Array.isArray(snap?.gorevler) ? snap.gorevler : [];
  const serbest = Array.isArray(snap?.serbestModeller) ? snap.serbestModeller : [];
  if (!gorevler.length) return '<section class="kart"><h2>Görev modelleri</h2><p class="bos">görev yok</p></section>';
  const secenekler = (gorev, model, sira) => {
    const ops = [];
    if (model && !serbest.includes(model)) {
      ops.push(`<wa-option value="${kac(model)}" selected>${kac(model)}</wa-option>`);
    }
    for (const m of serbest) {
      ops.push(`<wa-option value="${kac(m)}"${m === model ? ' selected' : ''}>${kac(m)}</wa-option>`);
    }
    return `<wa-select class="gorev-model" data-gorev="${kac(gorev)}" data-sira="${sira}" value="${kac(model ?? '')}">${ops.join('')}</wa-select>`;
  };
  const satirlar = gorevler.map((g) => {
    const modeller = Array.isArray(g.modeller) ? g.modeller : [];
    const hucreler = modeller.map((m, i) => `<td>${secenekler(g.gorev, m, i)}</td>`).join('');
    const yedek = `<td><wa-select class="gorev-model" data-gorev="${kac(g.gorev)}" data-sira="${modeller.length}">` +
      '<wa-option value="">+ yedek ekle</wa-option>' +
      serbest.map((m) => `<wa-option value="${kac(m)}">${kac(m)}</wa-option>`).join('') +
      '</wa-select></td>';
    return `<tr><th>${kac(g.gorev)}</th>${hucreler}${yedek}</tr>`;
  }).join('');
  return `<section class="kart"><h2>Görev modelleri</h2>
    <table class="gorev-tablo"><thead><tr><th>görev</th><th>model sırası</th></tr></thead>
    <tbody>${satirlar}</tbody></table></section>`;
}

function matrisTablosu(snap) {
  const m = snap?.matris;
  if (!m || !Array.isArray(m.adimlar) || !m.adimlar.length || !Array.isArray(m.modeller) || !m.modeller.length) {
    return '<span class="bos">metrik yok</span>';
  }
  const baslik = m.adimlar.map((a) => `<th>${kac(a)}</th>`).join('');
  const satirlar = m.modeller.map((r) => {
    const hucreler = m.adimlar.map((a) => {
      const h = r.hucreler?.[a];
      if (!h) return '<td class="hucre bos">—</td>';
      return `<td class="hucre ${kac(h.durum)}" title="${sayi(h.token)} token">${kac(kisa(h.token))}</td>`;
    }).join('');
    return `<tr><th>${kac(r.model)}</th>${hucreler}</tr>`;
  }).join('');
  return `<div class="kaydir"><table class="matris">
    <thead><tr><th>model \\ story</th>${baslik}</tr></thead>
    <tbody>${satirlar}</tbody></table></div>`;
}

function claudeHarcama(snap) {
  const c = snap?.claude?.var ? snap.claude : null;
  if (!c) return '<section class="kart"><h2>Claude harcaması</h2><p class="bos">veri yok</p></section>';
  const t = c.toplam || {};
  const satirlar = (Array.isArray(c.modeller) ? c.modeller : []).map((m) =>
    `<tr><th>${kac(m.model)}</th><td class="sayi">${sayi(m.mesaj)}</td>` +
    `<td class="sayi">${sayi(m.toplam)}</td>` +
    `<td class="sayi">${Number.isFinite(m.maliyet) ? kac(para(m.maliyet)) : 'fiyat yok'}</td></tr>`).join('');
  return `<section class="kart claude-kart"><h2>Claude harcaması</h2>
    <p class="soluk">${kac(c.ilk ?? '—')} → ${kac(c.son ?? '—')} · ${kac(kisa(t.toplam))} token · tahmini ${Number.isFinite(t.maliyet) ? kac(para(t.maliyet)) : 'hesaplanamadı'}</p>
    <table><thead><tr><th>model</th><th>mesaj</th><th>token</th><th>maliyet</th></tr></thead>
    <tbody>${satirlar}</tbody></table></section>`;
}

export function modellerOrta(snap = {}) {
  return `<div class="modeller">
    ${tokenPayi(snap)}
    <section class="kart"><h2>Modeller</h2>${modelListesi(snap)}</section>
    ${gorevModelleri(snap)}
    <section class="kart"><h2>Model × story</h2>${matrisTablosu(snap)}</section>
    ${claudeHarcama(snap)}
  </div>`;
}

export function modelSag(snap = {}, model) {
  const m = (Array.isArray(snap?.modeller) ? snap.modeller : []).find((x) => x.model === model);
  if (!m) return `<aside class="model-sag"><h2>${kac(model)}</h2><p class="bos">Bu model için veri yok</p></aside>`;
  return `<aside class="model-sag">
    <h2>${kac(m.model)}</h2>
    <p class="m-satir"><span>Deneme</span><b>${sayi(m.deneme)}</b></p>
    <p class="m-satir"><span>Geçme oranı</span><b>${yuzde(m.ilkDenemeOrani)}</b></p>
    <p class="m-satir"><span>Token toplamı</span><b>${sayi(m.token)}</b></p>
  </aside>`;
}

// #orta kabını Modeller ekranıyla doldurur; model tıklaması sağ bölmeyi, görev modeli değişimi PLAN.md'yi günceller.
export async function modellerBagla({ kap, mdk, sag, snap } = {}) {
  if (!kap || !mdk) return;
  let veri = snap;
  if (!veri) {
    try {
      veri = await mdk.api('/api/durum');
    } catch (e) {
      kap.innerHTML = `<wa-callout variant="danger">Veri alınamadı: ${kac(e?.message ?? e)}</wa-callout>`;
      return;
    }
  }
  veri = veri ?? {};
  kap.innerHTML = modellerOrta(veri);
  if (sag) sag.innerHTML = '<p class="bos">Ayrıntı için bir model seç</p>';

  kap.addEventListener('click', (olay) => {
    const hedef = olay.target?.closest?.('[data-model]');
    if (!hedef || !sag) return;
    sag.innerHTML = modelSag(veri, hedef.getAttribute('data-model'));
  });

  kap.addEventListener('change', async (olay) => {
    const secim = olay.target?.closest?.('.gorev-model');
    if (!secim) return;
    const govde = { gorev: secim.dataset.gorev, sira: Number(secim.dataset.sira), model: secim.value };
    try {
      await mdk.api('/api/gorev-model', govde);
    } catch {
      // kayıt hatası ekranı düşürmez; sonraki değişimde yeniden denenir
    }
  });
}
