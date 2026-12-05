// Sohbet ekranı (story 252): Epic'in orta bölmesinde Claude oturumu.
// Saf işlevler (olayIsle, kartYanitla, sohbetHtml) durumu değiştirmez; yeni durum döner. DOM yalnız sohbetBagla'da.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const bosDurum = () => ({ iletiler: [], calisiyor: false, mod: 'plan' });

// Claude iletisinin sonuna öge ekler (yeni dizi döner). Son ileti Claude'unki değilse yeni ileti açar.
// Üst üste iki metin parçası tek metin ögesinde birleşir: canlı akış böyle okunur.
function claudeEkle(iletiler, oge) {
  const son = iletiler[iletiler.length - 1];
  if (son?.rol !== 'claude') return [...iletiler, { rol: 'claude', ogeler: [oge] }];
  const ogeler = son.ogeler;
  const sonOge = ogeler[ogeler.length - 1];
  const yeniOgeler = oge.tur === 'metin' && sonOge?.tur === 'metin'
    ? [...ogeler.slice(0, -1), { tur: 'metin', metin: sonOge.metin + oge.metin }]
    : [...ogeler, oge];
  return [...iletiler.slice(0, -1), { rol: 'claude', ogeler: yeniOgeler }];
}

// Olay → yeni durum. Olay türleri: basladi, metin, arac, soru, izin, plan, bitti, hata, mod, kullanici (kullanıcı iletisi).
export function olayIsle(durum, olay) {
  const iletiler = durum.iletiler;
  switch (olay?.tur) {
    case 'kullanici':
      return { ...durum, iletiler: [...iletiler, { rol: 'kullanici', metin: olay.metin }] };
    case 'basladi':
      return { ...durum, calisiyor: true };
    case 'mod':
      return { ...durum, mod: olay.mod };
    case 'metin':
      return { ...durum, iletiler: claudeEkle(iletiler, { tur: 'metin', metin: olay.parca ?? '' }) };
    case 'arac':
      return { ...durum, iletiler: claudeEkle(iletiler, { tur: 'arac', ad: olay.ad, ozet: olay.ozet ?? '' }) };
    case 'soru':
      return { ...durum, iletiler: claudeEkle(iletiler, { tur: 'soru', id: olay.id, sorular: olay.sorular ?? [], yanit: false }) };
    case 'izin':
      return { ...durum, iletiler: claudeEkle(iletiler, { tur: 'izin', id: olay.id, ad: olay.ad, ozet: olay.ozet ?? '', yanit: false }) };
    case 'plan':
      return { ...durum, iletiler: claudeEkle(iletiler, { tur: 'plan', id: olay.id, plan: olay.plan ?? '', ozet: olay.ozet ?? null, yanit: false }) };
    case 'plan-onay':
      return { ...durum, iletiler: claudeEkle(iletiler, { tur: 'plan-onay', story: olay.story ?? 0, senaryo: olay.senaryo ?? 0 }) };
    case 'bitti':
      return { ...durum, calisiyor: false, iletiler: claudeEkle(iletiler, { tur: 'bitti', maliyet: olay.maliyet }) };
    case 'hata':
      return { ...durum, calisiyor: false, iletiler: claudeEkle(iletiler, { tur: 'hata', ileti: olay.ileti ?? '' }) };
    default:
      return durum;
  }
}

// Soru/izin/plan kartı yanıtlandı: kart işaretlenir, düğmeleri kalkar.
export function kartYanitla(durum, id) {
  const iletiler = durum.iletiler.map((ileti) => (ileti.rol !== 'claude' ? ileti : {
    ...ileti,
    ogeler: ileti.ogeler.map((oge) => (oge.id === id && 'yanit' in oge ? { ...oge, yanit: true } : oge)),
  }));
  return { ...durum, iletiler };
}

// Kimliğe göre kart ögesini bulur (tıklama işleyicisi için).
export function ogeBul(durum, id) {
  for (const ileti of durum.iletiler) {
    const oge = ileti.ogeler?.find((o) => o.id === id);
    if (oge) return oge;
  }
  return null;
}

const soruHtml = (oge) => `<div class="kart soru${oge.yanit ? ' yanitlandi' : ''}" data-soru="${oge.id}">${oge.sorular
  .map((s, i) => `<p class="soru-metin">${kac(s.question)}</p><div class="secenekler">${oge.yanit ? '' : (s.options ?? [])
    .map((o, j) => `<button type="button" data-sira="${i}" data-secenek="${j}" title="${kac(o.description)}">${kac(o.label)}</button>`).join('')}</div>`)
  .join('')}</div>`;

const izinHtml = (oge) => `<div class="kart izin${oge.yanit ? ' yanitlandi' : ''}" data-izin="${oge.id}"><p class="soru-metin">${kac(oge.ad)}${oge.ozet ? ` · <code>${kac(oge.ozet)}</code>` : ''}</p>${oge.yanit ? '' : '<div class="secenekler"><button type="button" data-karar="izin-ver">İzin ver</button><button type="button" data-karar="reddet">Reddet</button></div>'}</div>`;

const planHtml = (oge) => `<div class="kart plan${oge.yanit ? ' yanitlandi' : ''}" data-plan="${oge.id}">${oge.ozet ? `<p class="plan-ozet">${kac(oge.ozet.story)} story · ${kac(oge.ozet.senaryo)} senaryo</p>` : ''}<pre>${kac(oge.plan)}</pre>${oge.yanit ? '' : `<div class="secenekler"><button type="button" data-plan-karar="onay">Planı onayla</button><button type="button" data-plan-karar="yorum-ac">Yorum yaz</button></div><div class="yorum-kutu" hidden><textarea data-plan-yorum placeholder="Plana yorum"></textarea><button type="button" data-plan-karar="yorum">Yorumu gönder</button></div>`}</div>`;

const ogeHtml = (oge) => {
  switch (oge.tur) {
    case 'metin': return `<div class="metin">${kac(oge.metin)}</div>`;
    case 'arac': return `<div class="arac">${kac(oge.ad)}${oge.ozet ? ` · ${kac(oge.ozet)}` : ''}</div>`;
    case 'soru': return soruHtml(oge);
    case 'izin': return izinHtml(oge);
    case 'plan': return planHtml(oge);
    case 'plan-onay': return `<div class="durum-satir onay">Plan onaylandı · ${kac(oge.story)} story yazıldı</div>`;
    case 'bitti': return `<div class="durum-satir">Hazır${typeof oge.maliyet === 'number' ? ` · $${oge.maliyet.toFixed(2)}` : ''}</div>`;
    case 'hata': return `<div class="hata">${kac(oge.ileti)}</div>`;
    default: return '';
  }
};

// Yalnız iletiler listesi: canlı yenilemede yalnız bu bölge yeniden çizilir (yazma kutusu korunur).
export function akisHtml(durum) {
  const balonlar = durum.iletiler.map((ileti) => (ileti.rol === 'kullanici'
    ? `<div class="balon kullanici">${kac(ileti.metin)}</div>`
    : `<div class="balon claude">${ileti.ogeler.map(ogeHtml).join('')}</div>`)).join('');
  const bos = durum.iletiler.length ? '' : '<p class="bos">Claude ile konuşmak için bir istem yazın.</p>';
  const calisiyor = durum.calisiyor ? '<p class="calisiyor">Claude çalışıyor…</p>' : '';
  return bos + balonlar + calisiyor;
}

// Mod seçici: Plan → (plan onayında kendiliğinden) Otomatik; terminaldeki auto mod gibi.
const MODLAR = [['plan', 'Plan'], ['auto', 'Otomatik'], ['acceptEdits', 'Düzenlemeleri kabul et'], ['default', 'Her şeyi sor']];

export function sohbetHtml(durum) {
  return `<div class="sohbet"><div class="sohbet-akis" id="sohbet-akis">${akisHtml(durum)}</div><div class="sohbet-giris">`
    + '<textarea id="sohbet-metin" placeholder="Claude\'a yaz…"></textarea>'
    + '<div class="sohbet-satir"><select id="sohbet-mod">'
    + MODLAR.map(([deger, ad]) => `<option value="${deger}"${durum.mod === deger ? ' selected' : ''}>${ad}</option>`).join('')
    + '</select><button type="button" data-sohbet="durdur">Durdur</button><button type="button" data-sohbet="gonder">Gönder</button></div>'
    + '</div></div>';
}

// Sohbeti kapa kurar: olayları dinler, düğmeleri köprüye bağlar. Dönen işlev her şeyi bırakır.
// Ekranın başka bir kodu kapanın içini değiştirirse (ör. Pano yüklenmesi geç biterse) sohbet yeniden kurulur;
// yazma kutusundaki taslak korunur.
export function sohbetBagla({ kap, mdk, epic }) {
  const oturum = mdk.oturum;
  let durum = bosDurum();
  let taslak = '';
  const cevaplar = new Map(); // çok sorulu kartta her soru için seçilen etiket; hepsi seçilince gider

  const kur = () => {
    const onceki = kap.querySelector('#sohbet-metin')?.value ?? taslak;
    kap.innerHTML = sohbetHtml(durum);
    kap.querySelector('#sohbet-metin').value = onceki;
  };
  const yeniden = () => {
    const akis = kap.querySelector('#sohbet-akis');
    if (!akis) return kur();
    akis.innerHTML = akisHtml(durum);
    akis.scrollTop = akis.scrollHeight;
  };
  const uygula = (olay) => {
    durum = olayIsle(durum, olay);
    yeniden();
    const secici = kap.querySelector('#sohbet-mod');
    if (secici && olay?.tur === 'mod') secici.value = durum.mod;
  };
  const cagri = (is) => is.catch((e) => uygula({ tur: 'hata', ileti: e?.message ?? String(e) }));

  kur();
  // Kapının içi dışarıdan silinirse (Pano yeniden çizimi) sohbet hemen geri kurulur
  const izci = new MutationObserver(() => { if (!kap.querySelector('.sohbet')) kur(); });
  izci.observe(kap, { childList: true });

  const birakma = oturum.olay((olay) => {
    if (olay.epic != null && String(olay.epic) !== String(epic)) return;
    uygula(olay);
  });

  const gonder = () => {
    const kutu = kap.querySelector('#sohbet-metin');
    const metin = (kutu?.value ?? taslak).trim();
    if (!metin) return;
    taslak = '';
    if (kutu) kutu.value = '';
    uygula({ tur: 'kullanici', metin });
    cagri(oturum.gonder({ epic, metin }));
  };

  const soruSec = (dugme) => {
    const id = Number(dugme.closest('[data-soru]').dataset.soru);
    const soru = ogeBul(durum, id);
    if (!soru || soru.yanit) return;
    const sira = Number(dugme.dataset.sira);
    const etiket = soru.sorular[sira].options[Number(dugme.dataset.secenek)].label;
    const cevap = { ...(cevaplar.get(id) ?? {}), [soru.sorular[sira].question]: etiket };
    cevaplar.set(id, cevap);
    dugme.closest('.secenekler').querySelectorAll(`[data-sira="${sira}"]`).forEach((b) => b.classList.toggle('secili', b === dugme));
    if (Object.keys(cevap).length !== soru.sorular.length) return;
    durum = kartYanitla(durum, id);
    yeniden();
    cagri(oturum.soru({ epic, id, cevaplar: cevap }));
  };

  const izinKarar = (dugme) => {
    const id = Number(dugme.closest('[data-izin]').dataset.izin);
    durum = kartYanitla(durum, id);
    yeniden();
    cagri(oturum.izin({ epic, id, izin: dugme.dataset.karar === 'izin-ver' }));
  };

  const planKarar = (dugme) => {
    const kart = dugme.closest('[data-plan]');
    const id = Number(kart.dataset.plan);
    const tur = dugme.dataset.planKarar;
    if (tur === 'yorum-ac') { kart.querySelector('.yorum-kutu').hidden = false; return; }
    const not = tur === 'yorum' ? kart.querySelector('[data-plan-yorum]').value.trim() : '';
    if (tur === 'yorum' && !not) return;
    durum = kartYanitla(durum, id);
    yeniden();
    cagri(oturum.plan({ epic, id, onay: tur === 'onay', not }));
  };

  const tikla = (olay) => {
    const dugme = olay.target.closest?.('button');
    if (!dugme || !kap.contains(dugme)) return;
    if (dugme.dataset.sohbet === 'gonder') gonder();
    else if (dugme.dataset.sohbet === 'durdur') cagri(oturum.durdur({ epic }));
    else if (dugme.dataset.secenek != null) soruSec(dugme);
    else if (dugme.dataset.karar) izinKarar(dugme);
    else if (dugme.dataset.planKarar) planKarar(dugme);
  };

  const degisti = (olay) => {
    if (olay.target.id !== 'sohbet-mod') return;
    durum = { ...durum, mod: olay.target.value };
    cagri(oturum.mod({ epic, mod: olay.target.value }));
  };

  const girdi = (olay) => { if (olay.target.id === 'sohbet-metin') taslak = olay.target.value; };

  kap.addEventListener('click', tikla);
  kap.addEventListener('change', degisti);
  kap.addEventListener('input', girdi);

  return () => {
    izci.disconnect();
    kap.removeEventListener('click', tikla);
    kap.removeEventListener('change', degisti);
    kap.removeEventListener('input', girdi);
    birakma();
  };
}
