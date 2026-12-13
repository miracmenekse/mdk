// Epic plan görünümü (adım 347): dokuz aşamalı şerit, plan kartları ve tartışma balonları.
// Saf işlevler DOM gerektirmez; string HTML döner. Renk yalnız tema jetonlarıyla (stil.css) verilir.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const DURUM_METNI = { tamam: 'tamam', bekliyor: 'bekliyor', atlandi: 'atlandı' };

// "Verilen X, olunca Y, beklenen Z" biçimindeki senaryo metnini üç parçaya ayırır; biçime uymazsa null.
function senaryoParcala(metin) {
  const m = /^\s*Verilen\s+(.+?)\s*,?\s*olunca\s+(.+?)\s*,?\s*beklenen\s+(.+?)\s*$/i.exec(String(metin ?? ''));
  return m ? { verilen: m[1].trim(), olunca: m[2].trim(), beklenen: m[3].trim() } : null;
}

// Verilen / olunca / beklenen satırları (bir kart ya da story kabul ölçütü için).
function uclu({ verilen, olunca, beklenen }) {
  return `<p class="pg-satir"><span class="pg-etiket">Verilen</span> ${esc(verilen)}</p>` +
    `<p class="pg-satir"><span class="pg-etiket">olunca</span> ${esc(olunca)}</p>` +
    `<p class="pg-satir"><span class="pg-etiket">beklenen</span> ${esc(beklenen)}</p>`;
}

// Epic'in dokuz aşamalı şeridi. Durum: tamam · bekliyor · atlandı (tartışma / UX etkisi yoksa).
export function asamaSeridiHtml(epik, yapi) {
  const e = epik ?? {};
  const y = yapi ?? {};
  const durum = String(e.durum ?? e.statu ?? '');
  const senaryolar = Array.isArray(y.senaryolar) ? y.senaryolar : [];
  const storyler = Array.isArray(y.storyler) ? y.storyler : [];
  const asamalar = [
    ['İş', e.ad ? 'tamam' : 'bekliyor'],
    ['Araştırma', y.arastirma || y.hazirCozum ? 'tamam' : 'atlandi'],
    ['Tartışma', y.tartisma ? 'tamam' : 'atlandi'],
    ['Senaryolar', senaryolar.length ? 'tamam' : 'bekliyor'],
    ['UX etkisi', y.etki ? 'tamam' : 'atlandi'],
    ["Story'ler", storyler.length ? 'tamam' : 'bekliyor'],
    ['Onay', e.onay ? 'tamam' : 'bekliyor'],
    ['Koşu', /^(geli|tamamland)/i.test(durum) ? 'tamam' : 'bekliyor'],
    ['Sonuç', /^tamamland/i.test(durum) ? 'tamam' : 'bekliyor'],
  ];
  const liler = asamalar
    .map(([ad, d]) => `<li class="${d}"><span>${esc(ad)}</span> <span class="pg-durum">${DURUM_METNI[d]}</span></li>`)
    .join('');
  return `<ol class="pg-serit" aria-label="Epic aşamaları">${liler}</ol>`;
}

// Epic senaryo kartı: "Aktör: X | Adımlar: Y | Beklenen: Z" biçimi üç alana ayrılır; biçime uymayan metin düz çizilir.
export function senaryoKartiHtml(metin) {
  const s = String(metin ?? '').trim();
  if (!s) return '';
  const m = /^Aktör:\s*(.+?)\s*\|\s*Adımlar:\s*(.+?)\s*\|\s*Beklenen:\s*(.+)$/i.exec(s);
  if (!m) return `<wa-card class="pg-senaryo"><p class="pg-metin">${esc(s)}</p></wa-card>`;
  return `<wa-card class="pg-senaryo">` +
    `<p class="pg-satir"><span class="pg-etiket">Aktör</span> ${esc(m[1].trim())}</p>` +
    `<p class="pg-satir"><span class="pg-etiket">Adımlar</span> ${esc(m[2].trim())}</p>` +
    `<p class="pg-satir"><span class="pg-etiket">Beklenen Sonuç</span> ${esc(m[3].trim())}</p>` +
    `</wa-card>`;
}

// Taslağın bağlam, senaryo ve story kartları; uyarılar en üstte (story kartlarının üstünde).
export function planKartlariHtml(yapi) {
  const y = yapi ?? {};
  const uyarilar = Array.isArray(y.uyarilar) ? y.uyarilar : [];
  const senaryolar = Array.isArray(y.senaryolar) ? y.senaryolar : [];
  const storyler = Array.isArray(y.storyler) ? y.storyler : [];
  let html = '<div class="pg-kartlar">';
  for (const u of uyarilar) html += `<wa-callout class="pg-uyari" variant="warning">${esc(u)}</wa-callout>`;
  for (const [etiket, metin] of [['Bağlam', y.baglam], ['Hazır çözüm', y.hazirCozum]]) {
    if (metin) html += `<wa-card class="pg-baglam"><strong>${esc(etiket)}</strong><p class="pg-metin">${esc(metin)}</p></wa-card>`;
  }
  for (const s of senaryolar) {
    const p = senaryoParcala(s);
    html += p
      ? `<wa-card class="pg-senaryo">${uclu(p)}</wa-card>`
      : `<wa-card class="pg-senaryo"><p class="pg-metin">${esc(s)}</p></wa-card>`;
  }
  for (const s of storyler) {
    const kabul = (Array.isArray(s.kabul) ? s.kabul : []).map((k) => uclu(k)).join('');
    const kapi = String(s.kapi ?? '').replace(/`/g, '');
    const ne = String(s.ne ?? '').replace(/`/g, '');
    html += `<wa-card class="story pg-story"><strong>${esc(s.no)} · ${esc(s.baslik)}</strong>${kabul}` +
      `<wa-details summary="teknik ayrıntı"><p class="pg-satir"><span class="pg-etiket">Kapı</span> ${esc(kapi || 'yok')}</p>` +
      `<p class="pg-satir"><span class="pg-etiket">Ne</span> ${esc(ne || 'yok')}</p></wa-details></wa-card>`;
  }
  return html + '</div>';
}

// Epic tartışma turlarını persona balonları olarak çizer; renk personanın sırasına göre.
// Turlar kapalı wa-details içinde özetlenir; süren/yetersiz durum ve persona ağırlıkları ayrıca gösterilir.
export function tartismaHtml(tartisma) {
  const turlar = Array.isArray(tartisma?.turlar) ? tartisma.turlar : [];
  if (!turlar.length) return '';
  const personalar = Array.isArray(tartisma.personalar) ? tartisma.personalar : [];
  const renkler = ['persona-a', 'persona-b', 'persona-c', 'persona-d'];
  const rengi = (ad) => renkler[Math.max(0, personalar.findIndex((p) => p?.ad === ad)) % renkler.length];
  let html = '<div class="pg-tartisma">';
  const agirliklar = personalar
    .filter((p) => p && (p.carpan !== undefined || p.yuzde !== undefined))
    .map((p) => `<span class="pg-agirlik ${rengi(p.ad)}">${esc(p.ad)} ×${esc(p.carpan ?? '')} · %${esc(p.yuzde ?? '')}</span>`)
    .join('');
  if (agirliklar) html += `<div class="pg-agirliklar">${agirliklar}</div>`;
  for (const tur of turlar) {
    const ad = tur?.ad ?? `Tur ${tur?.tur ?? ''}`;
    const mesajlar = Array.isArray(tur?.mesajlar) ? tur.mesajlar : [];
    let ic = `<div class="pg-tur-ayrac">${esc(ad)}</div>`;
    for (const m of mesajlar) {
      const kisi = m?.persona ?? '—';
      const govde = esc(m?.metin ?? '').replace(/\n+/g, '<br>');
      ic += `<div class="persona-balon pg-balon ${rengi(kisi)}"><span class="pg-avatar">${esc(String(kisi).trim().charAt(0))}</span>` +
        `<div class="pg-icerik"><span class="pg-rol">${esc(kisi)}</span><p class="pg-metin">${govde}</p></div></div>`;
    }
    const ozetAd = esc(ad).replace(/ /g, '&#32;');
    html += `<wa-details summary="${ozetAd} · ${mesajlar.length} mesaj">${ic}</wa-details>`;
  }
  if (tartisma?.durum === 'suruyor') {
    const son = turlar[turlar.length - 1];
    html += `<div class="tartisma-suruyor">Tur ${esc(son?.tur ?? turlar.length)} sürüyor</div>`;
  }
  if (tartisma?.durum === 'yetersiz') {
    html += '<wa-callout class="tartisma-yetersiz" variant="warning">Tartışma tamamlanamadı</wa-callout>';
  }
  return html + '</div>';
}
