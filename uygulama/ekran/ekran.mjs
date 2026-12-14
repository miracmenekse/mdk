// Masaüstü ekranı: sol Epic listesi, orta Pano ya da Epic (iş dosyası + Claude Code terminali), sağ Epic ayrıntısı, alt durum çubuğu.
// Veri yalnız window.mdk köprüsünden (yerel panel sunucusu) gelir. İçe aktarılınca DOM'a dokunmaz.

import { panoVerisi, panoHtml, panoKartlarHtml, istekGonder, gonderilsinMi, ekCipleriHtml, dosyaOku } from './pano.mjs';
import { epicListesi, epicAyrinti, epicVerisi, epicKararHtml, epicListeHtml, epicSagHtml, epicIsBilgi, kabulOnayla, kararGonder, kararSatiri, iptalOnayMetni } from './epic.mjs';
import { cubukVerisi } from './durum-cubugu.mjs';
import { terminalBagla } from './terminal-ekran.mjs'; import { SOHBET_ANAHTAR, sohbetOrtaHtml, sohbetSagHtml, sohbetAc, sohbetHataHtml } from './proje-sohbet.mjs';
import { menuHtml } from './menu.mjs';
import { modellerBagla } from './modeller.mjs';
import { depoBagla } from './depo.mjs';
import { arastirmaBagla } from './arastirma.mjs';
import { personaBagla } from './persona.mjs';
import { tartisBlok, tartisFormHtml, carpanDegis, izlemeGerekli } from './tartis-form.mjs';

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Tek bir kaynağın hatası ekranın geri kalanını düşürmez: boş değer döner.
const dene = (is) => Promise.resolve().then(() => is).catch(() => null);

// Çekmece genişliği 320px ile pencerenin %60'ı arasına kırpılır. localStorage hata atsa da ekran çökmez.
const CEKMECE_ANAHTAR = 'mdk.cekmece';
const CEKMECE_EN_AZ = 320;
const cekmeceSinir = (genislik) => {
  const ust = Math.max(CEKMECE_EN_AZ, Number(globalThis.innerWidth || 0) * 0.6);
  return Math.min(Math.max(genislik, CEKMECE_EN_AZ), ust);
};
const cekmeceOku = () => { try { return globalThis.localStorage?.getItem(CEKMECE_ANAHTAR) ?? null; } catch { return null; } };
const cekmeceYaz = (kapali) => { try { globalThis.localStorage?.setItem(CEKMECE_ANAHTAR, kapali ? '1' : '0'); } catch { /* depo yoksa durum yalnız bu oturumda kalır */ } };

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

// Claude'un ilk istemi: Epic'in adı ve iş dosyası. Oturum açılışında ve "Devam et"te gider.
export function ilkIstem(no, baslik) {
  const ad = String(baslik ?? '').replace(/^Epic\s+\S+\s*[—–-]\s*/, '').trim();
  return `Epic ${no}${ad ? ` (${ad})` : ''} için planlayıcısın. epic/${no}/is.md dosyasını oku ve \`node mdk-epic.mjs durum\` ile başla. Önce sorularını sor, sonra planı ve senaryolu ('Verilen…, olunca…, beklenen…') story taslağını sun. Plandaki story'leri PLAN.md biçiminde yaz (\`- [ ] N.\` satırı, altında \`- Kabul:\`, \`- Ne:\`, \`- Kapı:\`), planın sonuna \`## Hazır çözüm\` bölümü koy. Planı şu sabit başlıklarla yaz: ## Bağlam, ## Senaryolar, ## Story'ler, ## Hazır çözüm, ## Sadelik öngörüsü. Planı onayladığımda uygulama story'leri PLAN.md'ye kendisi yazar; onaydan sonra story'leri yeniden yazma.`;
}

// Epic'in aşamasına göre oturum istemini ve izin kipini seçer.
export function oturumIstemi(no, ayrinti, plan) {
  const adimlar = Array.isArray(ayrinti?.adimlar) ? ayrinti.adimlar : [];
  if (adimlar.length && adimlar.every((s) => s?.bitti === true)) {
    return {
      istem: `Epic ${no} tamamlandı; yalnız sorulanı yanıtla, plan ya da story yazma.`,
      kip: 'varsayilan',
    };
  }
  if (adimlar.length) {
    const durumlar = adimlar.map((s) => `Story ${s.no}: ${s.bitti ? 'bitti' : 'bekliyor'}`).join(', ');
    return {
      istem: `Epic ${no} geliştirme aşamasında. ${durumlar}. Story'ler yazılı, yeniden plan ya da story yazma; \`node mdk-epic.mjs durum\` ile durumu özetle ve kullanıcıyı bekle.`,
      kip: 'varsayilan',
    };
  }
  if (plan?.taslak && !plan?.onayli) {
    return {
      istem: `Epic ${no} için plan gönderildi, onay bekliyor; yeniden plan yazma, kullanıcının geri bildirimini bekle.`,
      kip: 'plan',
    };
  }
  return { istem: ilkIstem(no, ayrinti?.ad ?? ''), kip: 'plan' };
}

// Orta bölmede iş dosyası, katlanabilir; altında Claude Code terminali (#terminal-kap) bölmeyi doldurur.
// Oturumu olan Epic'te iş dosyası kapalı açılır.
const isIcerik = (is) => (is ? `<pre class="is">${kac(is)}</pre>` : '<p class="bos">İş dosyası yok</p>');
const epicOrtasi = (is, oturum, kapali = false) => `<section class="epic-orta"><header class="cekmece-baslik"><span>Claude terminali</span><button type="button" class="cekmece-daralt" data-cekmece="daralt" aria-label="Çekmeceyi daralt" aria-expanded="${kapali ? 'false' : 'true'}">${kapali ? 'Aç' : 'Daralt'}</button></header><div class="cekmece-tutamak" role="separator" aria-orientation="vertical" aria-label="Çekmeceyi yeniden boyutlandır"></div><wa-details class="is-katla" data-katla="is" summary="İş dosyası"${oturum ? '' : ' open'}><div id="is-kutu">${isIcerik(is)}</div></wa-details><div id="terminal-kap"></div></section>`;
const etkiUrl = (yol, ek, taban = '') => `${taban}/dosya?yol=${encodeURIComponent(yol)}&goster=${ek}`;
const etkiOrtasi = (yol, taban = '') => `<section class="etki-onizleme"><div class="etki-ust"><button type="button" class="etki-kapat" data-etki-kapat="1">← İş dosyasına dön</button><strong>${kac(yol)}</strong></div><div class="etki-izgara"><figure class="etki-cerceve"><figcaption>Önce</figcaption><iframe title="Önce" src="${kac(etkiUrl(yol, 'once', taban))}"></iframe></figure><figure class="etki-cerceve"><figcaption>Sonra</figcaption><iframe title="Sonra" src="${kac(etkiUrl(yol, 'sonra', taban))}"></iframe></figure></div></section>`;

const sonYazilan = new WeakMap();

// Son yazılan HTML aynıysa DOM'a dokunmaz; kaydırma yeri, odak ve bileşen durumu korunur.
export function yaz(el, html) {
  if (!el) return;
  const yeni = String(html ?? '');
  if (sonYazilan.get(el) === yeni) return;
  sonYazilan.set(el, yeni);
  el.innerHTML = yeni;
}

// Kullanıcı eylemi ekran değiştirirse yumuşak geçiş (yaklaşık 180 ms); "hareketi azalt" açıksa ya da geçiş API'si yoksa f hemen çalışır.
// f hiç reddetmeyen bir söz döndürmeli (guvenli ile sarılı). Geçiş iptal edilirse söz reddi yakalanmamış kalmasın diye boş yakalayıcı konur.
export function gecis(belge, f) {
  if (typeof belge?.startViewTransition !== 'function' || belge.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return f();
  const vt = belge.startViewTransition(() => f());
  for (const s of ['finished', 'ready', 'updateCallbackDone']) vt?.[s]?.catch?.(() => {});
  return vt;
}

export async function ekraniKur({ belge, mdk }) {
  const sol = belge.getElementById('sol');
  const orta = belge.getElementById('orta');
  const sag = belge.getElementById('sag');
  const durum = belge.getElementById('durum');
  const izgara = belge.querySelector?.('.izgara') ?? null;
  const api = (yol, govde) => mdk.api(yol, govde);
  const kosuDurum = () => (mdk.kosu?.durum ? dene(mdk.kosu.durum()) : Promise.resolve(null));
  let gorunum = { tur: 'pano' }; // ya da { tur: 'epic', no }
  let acikAyrinti = null; // sağ bölmede gösterilen Epic'in ayrıntısı
  let acikEtki = null; // orta bölmede açık etki krokisi yolu; kapanınca terminal yeniden bağlanır
  let sonKarar = null; // { epic, metin } — canlı yenilemede karar iletisini korur
  let sonIstek = null; // { tur: 'success' | 'danger', metin } — Pano'ya dönüşte son gönderim bildirimini korur
  let sonSag = null; // { epic, tur, metin } — sağ bölme bildirimi (Kabul, karar, yorum, koşu); yeniden çizimde geri yazılır
  let gonderiyor = false; // istek gönderimi sürerken ikinci gönderim yok sayılır
  let istekEkleri = []; // Pano istek formuna eklenen dosyalar: [{ ad, veri }]
  let eklemeSozu = Promise.resolve();
  let bekleyenEk = 0;
  let sohbetBirak = null; // açık Epic'in terminal bağı; orta bölme yeniden çizilince bırakılır
  let cizimSirasi = 0; // yalnız en son başlayan çizim ekrana yazar (canlı olayla gelen eski Pano çizimi Epic'i ezmesin)
  let cekmeceGenislik = 440; // sürüklemeyle güncellenen çekmece genişliği (px)
  let cekmeceSuruk = null; // süren tutamak sürüklemesi: { x, genislik, id }
  let bekleyenIptal = null; // onayı beklenen Epic iptali: { epic, nolar }
  let tartisPersonalar = [], tartisAgirlik = null, tartisYeniden = false, sonTartisma = null, izleTimer = null; // Epic ağırlık formu ve canlı izleme

  const sohbetKapat = () => { sohbetBirak?.(); sohbetBirak = null; };
  const izleDurdur = () => { if (izleTimer) clearTimeout(izleTimer); izleTimer = null; };
  function izleBasla(no, zorla = false) {
    if (izleTimer) return;
    izleTimer = setTimeout(() => {
      izleTimer = null;
      if (gorunum.tur !== 'epic' || String(gorunum.no) !== String(no)) return;
      if (zorla || izlemeGerekli(sonTartisma)) epicGoster(no).catch(() => {});
    }, 3000);
  }

  const cekmeceAyarla = (genislik) => {
    cekmeceGenislik = cekmeceSinir(genislik);
    izgara?.style?.setProperty?.('--cekmece', `${cekmeceGenislik}px`);
  };

  // Epic kipinde belge ana alanda, terminal sağ çekmecede: sınıflar ızgaraya uygulanır.
  // Çekmecenin kapalı durumu açılışta localStorage'dan okunur.
  // Daralt düğmesinin metni ve aria-expanded değeri çekmecenin durumunu gösterir.
  const cekmeceEtiketYaz = (kapali) => {
    const dugme = orta.querySelector?.('[data-cekmece="daralt"]');
    if (!dugme) return;
    dugme.textContent = kapali ? 'Aç' : 'Daralt';
    dugme.setAttribute?.('aria-expanded', kapali ? 'false' : 'true');
  };
  const cekmeceSinifUygula = (epic) => {
    if (!izgara) return;
    izgara.classList?.toggle?.('epic-kip', !!epic);
    if (!epic) izgara.classList?.remove?.('cekmece-kapali');
    else izgara.classList?.toggle?.('cekmece-kapali', cekmeceOku() === '1');
    cekmeceEtiketYaz(!!epic && izgara.classList?.contains?.('cekmece-kapali'));
  };

  const cekmeceDaralt = () => {
    if (!izgara) return;
    const kapali = !izgara.classList?.contains?.('cekmece-kapali');
    izgara.classList?.toggle?.('cekmece-kapali', kapali);
    if (kapali) izgara.style?.removeProperty?.('--cekmece'); // kapalıyken CSS'teki 40px geçerli
    else cekmeceAyarla(cekmeceGenislik);
    cekmeceEtiketYaz(kapali);
    cekmeceYaz(kapali);
  };

  const hata = (el, neden) => { yaz(el, `<p class="bos">Veri alınamadı: ${kac(neden?.message ?? neden)}</p>`); };
  const guvenli = (el, is) => is.catch((e) => hata(el, e));
  const cizEkler = () => yaz(orta.querySelector?.('#istek-ekler'), ekCipleriHtml(istekEkleri));
  const ekleriEkle = (dosyalar) => {
    const liste = [...(dosyalar ?? [])];
    if (!liste.length) return;
    bekleyenEk++;
    eklemeSozu = eklemeSozu.then(async () => {
      for (const dosya of liste) {
        try { istekEkleri.push(await dosyaOku(dosya)); } catch {}
      }
      cizEkler();
    }).finally(() => { bekleyenEk--; });
  };

  const kutuHazirla = () => {
    const kutu = orta.querySelector?.('#istek-metin');
    if (!kutu) return;
    const etiket = kutu.tagName?.toLowerCase?.() === 'wa-input' ? 'wa-input' : 'wa-textarea';
    if (!globalThis.customElements || globalThis.customElements.get(etiket)) {
      if (kutu.value == null) kutu.value = '';
    } else {
      globalThis.customElements.whenDefined?.(etiket)?.then(() => {
        if (kutu.value == null) kutu.value = '';
      });
    }
  };

  function istekDurumYaz(bildirim = sonIstek) {
    sonIstek = bildirim;
    const bilgi = orta.querySelector?.('#istek-durum');
    if (!bilgi) return;
    yaz(bilgi, bildirim ? `<wa-callout variant="${bildirim.tur}">${kac(bildirim.metin)}</wa-callout>` : '');
  }

  // İstek düğmesi: gönderim sürerken yükleniyor ve devre dışı.
  function gonderimGoster() {
    const dugme = orta.querySelector?.('#istek [type=submit]') ?? orta.querySelector?.('#istek button[type=submit]');
    if (!dugme) return;
    dugme.disabled = gonderiyor;
    dugme.loading = gonderiyor;
    if (gonderiyor) {
      dugme.setAttribute?.('loading', '');
      dugme.setAttribute?.('disabled', '');
    } else {
      dugme.removeAttribute?.('loading');
      dugme.removeAttribute?.('disabled');
    }
  }

  // Gönderim sürerken düğme "yükleniyor" ve kilitli; bitince kalkar.
  const yukleniyor = (dugme, acik) => {
    if (!dugme) return;
    dugme.disabled = acik;
    if (acik) dugme.setAttribute('loading', '');
    else dugme.removeAttribute('loading');
  };

  // Sağ bölmedeki bildirim (wa-callout). Yeniden çizimden sonra da sonSag ile geri yazılır.
  function sagBildirim(bildirim) {
    sonSag = bildirim;
    const el = sag.querySelector?.('.sag-bildirim');
    if (el) yaz(el, bildirim ? `<wa-callout variant="${bildirim.tur}">${kac(bildirim.metin)}</wa-callout>` : '');
  }

  // Katlanır bölümlerin açık hâli (data-katla anahtarıyla): yeniden çizimden önce okunur, sonra geri konur.
  const acikBolumler = (kok) => new Set([...(kok?.querySelectorAll?.('[data-katla]') ?? [])].filter((e) => e.open === true || e.hasAttribute('open')).map((e) => e.dataset.katla));
  const bolumleriGeriAc = (kok, acik) => {
    for (const e of kok?.querySelectorAll?.('[data-katla]') ?? []) {
      if (acik.has(e.dataset.katla)) e.setAttribute('open', '');
      else e.removeAttribute('open');
    }
  };

  // Sol bölme her zaman ekran menüsünü ve Epic listesini taşır; Pano'ya menüdeki "Pano" ile dönülür.
  function solYaz(d, secili, ekran = 'pano') {
    yaz(sol, `${menuHtml(ekran)}<h2>Epic'ler</h2>${epicListeHtml(epicListesi(d ?? {}), secili)}`);
  }

  async function panoGoster() {
    const sira = ++cizimSirasi;
    gorunum = { tur: 'pano' }; // niyet hemen yazılır: araya giren canlı olay doğru ekranı yeniler
    const [d, maliyet] = await Promise.all([api('/api/durum'), dene(api(`/api/maliyet?ay=${buAy()}`))]);
    if (sira !== cizimSirasi) return;
    gorunum = { tur: 'pano' };
    cekmeceSinifUygula(false);
    acikAyrinti = null;
    acikEtki = null;
    sonSag = null;
    sohbetKapat();
    solYaz(d, null, 'pano');
    const veri = panoVerisi({ ...d, maliyet: maliyetOzeti(maliyet) });
    // Pano zaten açıksa yalnız kartlar yenilenir: istek kutusundaki metin, odak ve sonuç mesajı kalır.
    const kartlar = orta.querySelector?.('#pano-kartlar');
    if (kartlar) yaz(kartlar, panoKartlarHtml(veri));
    else {
      yaz(orta, panoHtml(veri, { ekler: true }));
      kutuHazirla();
      cizEkler();
      istekDurumYaz(sonIstek);
    }
    gonderimGoster();
    yaz(sag, epicSagHtml(null));
  }

  // Epic ekranı. Aynı Epic yeniden çizilirse (canlı PLAN olayı) sohbet ve yazma kutusu korunur; yalnız iş dosyası ve sağ bölme yenilenir.
  async function epicGoster(no) {
    const sira = ++cizimSirasi;
    const onceki = gorunum;
    gorunum = { tur: 'epic', no: String(no) }; // niyet hemen yazılır
    const [d, maliyet, kosu] = await Promise.all([
      api('/api/durum'),
      dene(api(`/api/maliyet?ay=${buAy()}`)),
      kosuDurum(),
    ]);
    const ayrinti = epicAyrinti(d, no);
    if (sira !== cizimSirasi) return;
    if (!ayrinti) return panoGoster();
    const farkliEpic = onceki.tur !== 'epic' || String(onceki.no) !== String(ayrinti.no);
    if (farkliEpic) acikEtki = null;
    const ayni = !farkliEpic && !acikEtki && sohbetBirak && orta.querySelector?.('#terminal-kap');
    const [bilgiHam, epicDetay] = await Promise.all([
      dene(epicIsBilgi(ayrinti.no, api)),
      dene(api('/api/epic?no=' + encodeURIComponent(ayrinti.no))),
    ]);
    const bilgi = bilgiHam ?? { is: epicDetay?.is ?? null, oturum: false };
    const isMetni = bilgi.is ?? epicDetay?.is ?? null;
    if (sira !== cizimSirasi) return;
    gorunum = { tur: 'epic', no: ayrinti.no };
    cekmeceSinifUygula(true);
    acikAyrinti = ayrinti;
    solYaz(d, ayrinti, 'pano');
    if (acikEtki) {
      // Etki krokisi açıkken canlı yenileme krokiyi ezmez
    } else if (ayni) {
      const kutu = orta.querySelector?.('#is-kutu');
      if (kutu) kutu.innerHTML = isIcerik(isMetni);
    } else {
      sohbetKapat();
      sonYazilan.delete(orta);
      orta.innerHTML = epicOrtasi(isMetni, bilgi.oturum, !!izgara?.classList?.contains?.('cekmece-kapali'));
      // Terminal yalnız terminal köprüsü olan pencerede kurulur
      if (mdk.terminal) sohbetBirak = terminalBagla({ kap: orta.querySelector('#terminal-kap'), mdk, epic: ayrinti.no });
    }
    const epik = { ...epicVerisi(d, ayrinti.no, epicDetay), taban: typeof mdk.taban === 'string' ? mdk.taban : '' };
    const tartisma = (sonTartisma = epicDetay?.tartisma ?? null);
    const tb = tartisBlok(d?.personaTakim?.personalar, tartisma, epik);
    if (tb.gerekli) { tartisPersonalar = tb.personalar; tartisAgirlik = tb.agirlik; tartisYeniden = tb.yeniden; }
    const kararKutusu = `${tb.html}${epicKararHtml(epik, tartisma, { ozet: false })}`;
    if (izlemeGerekli(tartisma)) izleBasla(ayrinti.no); else izleDurdur();
    const acik = acikBolumler(sag);
    const plan = { taslak: epicDetay?.taslak ?? null, onayli: epicDetay?.onayli ?? null, tartisma: epicDetay?.tartisma ?? null, gonderilen: epicDetay?.gonderilen ?? null };
    yaz(sag, epicSagHtml(ayrinti, bilgi.oturum, { ...(kosu ?? {}), simdi: d?.simdi ?? null }, maliyet, kararKutusu, isMetni, plan, epicDetay?.deterministik ?? null, epik, Array.isArray(epicDetay?.kararlar) ? epicDetay.kararlar : []));
    bolumleriGeriAc(sag, acik);
    if (sonSag && String(sonSag.epic) !== String(ayrinti.no)) sonSag = null;
    sagBildirim(sonSag);
    if (sonKarar && sonKarar.epic === String(ayrinti.no)) {
      const el = sag.querySelector?.('.epic-karar-durum') ?? sag.querySelector?.('.karar-durum');
      if (el) el.textContent = sonKarar.metin;
    }
  }

  // Menüden açılan ekranlar. Modeller ve Depo veriyle çizilir; yazılmamışlar yer tutucu gösterir.
  const YAKINDA = new Set(['arastirma']);

  async function ekranGoster(tur) {
    const sira = ++cizimSirasi;
    gorunum = { tur };
    acikAyrinti = null;
    acikEtki = null;
    sonSag = null;
    sohbetKapat();
    const d = (await dene(api('/api/durum'))) ?? {};
    if (sira !== cizimSirasi) return;
    cekmeceSinifUygula(false);
    solYaz(d, null, tur === 'sohbet' ? 'pano' : tur);
    sonYazilan.delete(orta);
    sonYazilan.delete(sag);
    if (tur === 'modeller') {
      orta.innerHTML = '';
      sag.innerHTML = '';
      await modellerBagla({ kap: orta, mdk, sag, snap: d });
    } else if (tur === 'depo') {
      orta.innerHTML = '';
      sag.innerHTML = '';
      await depoBagla({ kap: orta, mdk });
    } else if (tur === 'persona') {
      orta.innerHTML = '';
      sag.innerHTML = '';
      await personaBagla({ kap: orta, mdk });
    } else if (tur === 'arastirma') {
      orta.innerHTML = '';
      sag.innerHTML = '';
      await arastirmaBagla({ kap: orta, mdk });
    } else if (tur === 'sohbet') { orta.innerHTML = sohbetOrtaHtml(); if (mdk.terminal) sohbetBirak = terminalBagla({ kap: orta.querySelector?.('#terminal-kap'), mdk, epic: SOHBET_ANAHTAR }); yaz(sag, sohbetSagHtml()); } else if (YAKINDA.has(tur)) {
      orta.innerHTML = '<p class="bos">Bu ekran yakında</p>';
      sag.innerHTML = '';
    }
  }

  // Kararı açık terminale yazar ve iletilmiş işaretler; terminal kapalıysa yalnız bekler.
  async function kararIlet(epic, karar) {
    const kayit = karar?.karar ?? karar;
    if (!kayit) return;
    const no = String(epic);
    let acik = false;
    try {
      const tampon = await mdk.terminal?.tampon?.({ epic: no });
      acik = tampon?.acik === true;
    } catch {
      acik = false;
    }
    if (!acik) return;
    try {
      await mdk.terminal?.yaz?.({ epic: no, veri: `${kararSatiri(no, kayit)}\r` });
      await api('/api/karar-iletildi', { epic: no, ts: kayit.ts });
    } catch {
      // yazılamazsa karar bekleyen olarak kalır
    }
  }

  const kararlariIlet = (no, kararlar) => Promise.all(
    (kararlar ?? []).map((k) => api('/api/karar-iletildi', { epic: String(no), ts: k?.ts }).catch(() => null)),
  );

  // Claude oturumunu açar ya da sürdürür (devam). Hata olursa sağ bölmede yazar; Epic oluşumunu etkilemez.
  async function oturumBaslat(no, devam) {
    const d = await dene(api('/api/durum'));
    const ayrinti = epicAyrinti(d ?? {}, no);
    const bilgi = (metin) => { const el = sag.querySelector?.('.karar-durum'); if (el) el.textContent = metin; };
    const detay = await dene(api('/api/epic?no=' + encodeURIComponent(no)));
    const bekleyen = (Array.isArray(detay?.kararlar) ? detay.kararlar : []).filter((k) => k && k.iletildi !== true);
    const satirlar = bekleyen.map((k) => kararSatiri(no, k));
    let bekleyenBirak = null;
    try {
      if (devam && satirlar.length) {
        // Devam oturumunda kararlar açılış istemine değil, terminalin ilk çıktısından sonra bir kez yazılır.
        let yazildi = false;
        bekleyenBirak = mdk.terminal?.veri?.((olay) => {
          if (yazildi || String(olay?.epic) !== String(no)) return;
          yazildi = true;
          mdk.terminal?.yaz?.({ epic: String(no), veri: `${satirlar.join('\r')}\r` }).catch(() => {});
          kararlariIlet(no, bekleyen);
          bekleyenBirak?.();
          bekleyenBirak = null;
        }) ?? null;
      }
      const secim = oturumIstemi(no, ayrinti ?? {}, { taslak: detay?.taslak ?? null, onayli: detay?.onayli ?? null });
      const istem = !devam && satirlar.length ? `${secim.istem}\n\nBekleyen kararlar:\n${satirlar.join('\n')}` : secim.istem;
      const sonuc = await mdk.terminal.ac({ epic: String(no), istem, devam, kip: secim.kip, cols: 100, rows: 30 });
      if (sonuc?.tamam === false) {
        bekleyenBirak?.();
        bekleyenBirak = null;
        bilgi(sonuc.hata ?? 'Oturum açılamadı');
      } else {
        // Yeni oturumda bekleyenler açılış istemine eklendi: iletilmiş sayılır.
        if (!devam && satirlar.length) await kararlariIlet(no, bekleyen);
        // Oturum başladı: o Epic açıksa iş dosyası katlanır, terminale yer kalır
        if (gorunum.tur === 'epic' && String(gorunum.no) === String(no)) {
          orta.querySelector?.('wa-details.is-katla')?.removeAttribute('open');
          // sağ bölme "Oturumu aç" yerine "Devam et" göstersin (terminal yeniden kurulmaz: aynı Epic)
          await epicGoster(String(no));
        }
      }
    } catch (e) {
      bekleyenBirak?.();
      bekleyenBirak = null;
      bilgi(e?.message ?? String(e));
    }
  }

  const gorunumYenile = () => {
    if (gorunum.tur === 'epic') return epicGoster(gorunum.no);
    if (gorunum.tur === 'pano') return panoGoster();
    return gorunum.tur === 'sohbet' ? undefined : ekranGoster(gorunum.tur);
  };

  // Durum çubuğu: abonelik payı, Orca, git. Pano/Epic yenilemesinden bağımsız çalışır.
  async function cubukYenile() {
    const [d, maliyet, orca, kosu] = await Promise.all([
      dene(api('/api/durum')),
      dene(api(`/api/maliyet?ay=${buAy()}`)),
      dene(api('/api/orca')),
      kosuDurum(),
    ]);
    yaz(durum, cubukHtml(cubukVerisi(maliyet, orca, d?.depo?.var ? d.depo : null, kosu)));
  }

  // Açık ekran ve durum çubuğu birlikte yenilenir; biri hata verse öteki çizilir.
  const yenileTumu = () => Promise.all([gorunumYenile().catch((e) => hata(orta, e)), cubukYenile()]);

  // İptal penceresini kapatır: open'ı düşürür ve DOM'dan kaldırır.
  const iptalPenceresiKapat = (pencere) => {
    if (!pencere) return;
    pencere.open = false;
    pencere.remove?.();
  };

  // Açık Epic'in iptal onay penceresini sağ bölmeye ekler; koşan story'ler metne yazılır.
  // Yeni pencere eklemeden önce sağ bölmede kalmış eski iptal pencerelerini kaldırır.
  const iptalPenceresiAc = async (epicNo) => {
    sag.querySelectorAll?.('wa-dialog.epic-iptal-pencere').forEach((p) => p.remove?.());
    const kosu = await kosuDurum();
    const adimlar = (acikAyrinti?.adimlar ?? []).map((s) => String(s.no));
    const nolar = (Array.isArray(kosu?.calisanlar) ? kosu.calisanlar : [])
      .map(Number)
      .filter((n) => Number.isFinite(n) && adimlar.includes(String(n)));
    bekleyenIptal = { epic: String(epicNo), nolar };
    const html = `<wa-dialog class="epic-iptal-pencere" open aria-label="Epic'i iptal et"><p>${kac(iptalOnayMetni(nolar))}</p><div class="epic-iptal-dugmeler"><wa-button variant="danger" data-epic-iptal-onay="1">İptal et</wa-button><wa-button data-epic-iptal-vazgec="1">Vazgeç</wa-button></div></wa-dialog>`;
    sag.insertAdjacentHTML?.('beforeend', html);
  };

  // Pencerenin kendi kapatma yolu (× ya da Esc) da bekleyeni boşaltıp pencereyi kaldırır.
  sag.addEventListener('wa-after-hide', (olay) => {
    const pencere = olay.target;
    if (!pencere?.matches?.('wa-dialog.epic-iptal-pencere')) return;
    pencere.remove?.();
    bekleyenIptal = null;
  });

  sol.addEventListener('click', (olay) => {
    const hedef = olay.target.closest?.('button, wa-button');
    if (!hedef) return;
    if (hedef.dataset.ekran) {
      if (hedef.dataset.ekran === 'pano') gecis(belge, () => guvenli(orta, panoGoster()));
      else gecis(belge, () => guvenli(orta, ekranGoster(hedef.dataset.ekran)));
    } else if (hedef.dataset.epic) {
      acikEtki = null;
      gecis(belge, () => guvenli(orta, epicGoster(hedef.dataset.epic)));
    }
  });

  sag.addEventListener('click', (olay) => {
    const hedef = olay.target.closest?.('button, wa-button');
    if (!hedef) return;
    const epicNo = String(acikAyrinti?.no ?? gorunum.no ?? '');
    const bildir = (tur, metin) => sagBildirim({ epic: epicNo, tur, metin });
    if (hedef.dataset.sohbet) { sohbetAc(mdk, hedef.dataset.sohbet).catch((e) => yaz(sag, sohbetHataHtml(e))); } else if (hedef.hasAttribute('data-epic-iptal')) {
      if (hedef.closest?.('wa-dialog')) return;
      iptalPenceresiAc(epicNo).catch((e) => bildir('danger', e?.message ?? String(e)));
    } else if (hedef.hasAttribute('data-epic-iptal-onay')) {
      const iptal = bekleyenIptal;
      bekleyenIptal = null;
      iptalPenceresiKapat(hedef.closest?.('wa-dialog'));
      if (!iptal) return;
      yukleniyor(hedef, true);
      const durdur = iptal.nolar.length ? mdk.kosu.durdurNo(iptal.nolar) : Promise.resolve();
      durdur
        .then(() => api('/api/epic-iptal', { epic: Number(iptal.epic) }))
        .then((s) => {
          if (s?.tamam === false) return bildir('danger', s?.hata ?? 'Epic iptal edilemedi');
          bildir('success', 'Epic iptal edildi');
          sonYazilan.delete(sag);
          return gorunumYenile();
        })
        .catch((e) => bildir('danger', e?.message ?? String(e)))
        .finally(() => yukleniyor(hedef, false));
    } else if (hedef.hasAttribute('data-epic-iptal-vazgec')) {
      bekleyenIptal = null;
      iptalPenceresiKapat(hedef.closest?.('wa-dialog'));
    } else if (hedef.matches('.kabul-onay')) {
      yukleniyor(hedef, true);
      kabulOnayla(Number(hedef.dataset.adim), api)
        .then(() => { bildir('success', 'Kabul onaylandı'); return gorunumYenile(); })
        .catch((e) => bildir('danger', e?.message ?? String(e)))
        .finally(() => yukleniyor(hedef, false));
    } else if (hedef.hasAttribute('data-plan-onay')) {
      yukleniyor(hedef, true);
      api('/api/plan-onay', { epic: Number(epicNo) })
        .then((s) => {
          if (s?.tamam) {
            bildir('success', 'Plan onaylandı');
            return gorunumYenile();
          }
          bildir('danger', s?.hata ?? 'Plan onaylanamadı');
        })
        .catch((e) => bildir('danger', e?.message ?? String(e)))
        .finally(() => yukleniyor(hedef, false));
    } else if (hedef.dataset.tartisCarpan) {
      tartisAgirlik = carpanDegis(tartisAgirlik, hedef.dataset.tartisCarpan, Number(hedef.dataset.tartisYon));
      const kap = sag.querySelector?.('#tartis-form'); if (kap) kap.innerHTML = tartisFormHtml(tartisPersonalar, tartisAgirlik, { yeniden: tartisYeniden });
    } else if (hedef.hasAttribute('data-tartis-baslat')) {
      yukleniyor(hedef, true);
      api('/api/epic-tartis', { epic: Number(epicNo), agirlik: tartisAgirlik })
        .then((s) => (s?.tamam === false ? bildir('danger', s?.hata ?? 'Tartışma başlatılamadı') : (bildir('success', 'Tartışma başladı'), izleDurdur(), gorunumYenile().then(() => izleBasla(epicNo, true)))))
        .catch((e) => bildir('danger', e?.message ?? String(e)))
        .finally(() => yukleniyor(hedef, false));
    } else if (hedef.dataset.kostur) {
      yukleniyor(hedef, true);
      mdk.kosu.baslat({ nolar: [Number(hedef.dataset.kostur)] })
        .then(() => { bildir('success', 'Koşu başlatıldı'); return gorunumYenile(); })
        .catch((e) => bildir('danger', e?.message ?? String(e)))
        .finally(() => yukleniyor(hedef, false));
    } else if (hedef.hasAttribute('data-epic-kostur')) {
      const nolar = (acikAyrinti?.adimlar ?? []).filter((s) => !s.bitti && s.onayli).map((s) => s.no);
      if (nolar.length === 0) return;
      yukleniyor(hedef, true);
      mdk.kosu.baslat({ nolar })
        .then(() => { bildir('success', 'Koşu başlatıldı'); return gorunumYenile(); })
        .catch((e) => bildir('danger', e?.message ?? String(e)))
        .finally(() => yukleniyor(hedef, false));
    } else if (hedef.hasAttribute('data-oturum-devam') || hedef.hasAttribute('data-oturum-ac')) {
      if (gorunum.tur === 'epic') oturumBaslat(gorunum.no, hedef.hasAttribute('data-oturum-devam'));
    } else if (hedef.dataset.etki && hedef.closest?.('section[data-bolum="etki"]')) {
      // Belge içi Büyüt: krokiyi yerinde büyütür/küçültür; #orta değişmez.
      const kroki = hedef.closest('section[data-bolum="etki"]').querySelector?.('.belge-kroki');
      kroki?.classList?.toggle?.('buyuk');
    } else if (hedef.dataset.etki) {
      acikEtki = hedef.dataset.etki;
      gecis(belge, () => {
        sohbetKapat();
        sonYazilan.delete(orta);
        orta.innerHTML = etkiOrtasi(acikEtki, typeof mdk.taban === 'string' ? mdk.taban : '');
      });
    } else if (hedef.dataset.epicKarar) {
      const tur = hedef.dataset.epicKarar;
      const form = hedef.closest('form');
      const kutu = tur === 'red' ? form?.querySelector('[name="metin"]') : null;
      const durumEl = () => sag.querySelector?.('.epic-karar-durum') ?? sag.querySelector?.('.karar-durum');
      yukleniyor(hedef, true);
      kararGonder({ epic: epicNo, tur, metin: kutu?.value ?? '' }, api)
        .then(async (sonuc) => {
          const el = durumEl();
          if (!sonuc.tamam) {
            if (el) el.textContent = sonuc.hata;
            return bildir('danger', sonuc.hata);
          }
          sonKarar = { epic: epicNo, metin: 'Karar gönderildi' };
          if (kutu) kutu.value = '';
          if (el) el.textContent = 'Karar gönderildi';
          bildir('success', 'Karar gönderildi');
          await kararIlet(epicNo, sonuc.karar);
        })
        .catch((e) => { const el = durumEl(); if (el) el.textContent = e.message; bildir('danger', e.message); })
        .finally(() => yukleniyor(hedef, false));
    }
  });

  orta.addEventListener?.('click', (olay) => {
    if (olay.target?.closest?.('[data-sohbet-ac]')) return void gecis(belge, () => guvenli(orta, ekranGoster('sohbet')));
    const hedef = olay.target.closest?.('button[data-etki-kapat], wa-button[data-etki-kapat]');
    if (!hedef) return;
    acikEtki = null;
    if (gorunum.tur === 'epic') gecis(belge, () => guvenli(orta, epicGoster(gorunum.no)));
    else gecis(belge, () => guvenli(orta, panoGoster()));
  });

  // Çekmeceyi daralt/aç; durum localStorage'a yazılır.
  orta.addEventListener?.('click', (olay) => {
    if (!olay.target?.closest?.('[data-cekmece="daralt"]')) return;
    cekmeceDaralt();
  });

  // Tutamak: pointer ile çekmece genişliği 320px ile innerWidth*0.6 arasına kırpılır.
  orta.addEventListener?.('pointerdown', (olay) => {
    if (!olay.target?.closest?.('.cekmece-tutamak')) return;
    cekmeceSuruk = { x: Number(olay.clientX) || 0, genislik: cekmeceGenislik, id: olay.pointerId };
    olay.preventDefault?.();
    try { olay.target.setPointerCapture?.(olay.pointerId); } catch {}
  });

  orta.addEventListener?.('pointermove', (olay) => {
    if (!cekmeceSuruk) return;
    if (cekmeceSuruk.id != null && olay.pointerId != null && cekmeceSuruk.id !== olay.pointerId) return;
    const x = Number(olay.clientX);
    if (!Number.isFinite(x)) return;
    cekmeceAyarla(cekmeceSuruk.genislik + (cekmeceSuruk.x - x));
    olay.preventDefault?.();
  });

  const surukBitir = () => { cekmeceSuruk = null; };
  orta.addEventListener?.('pointerup', surukBitir);
  orta.addEventListener?.('pointercancel', surukBitir);

  const hedefOge = (olay) => (olay?.target?.closest ? olay.target : olay?.target?.parentElement);

  orta.addEventListener?.('keydown', (olay) => {
    const hedef = hedefOge(olay);
    const kutu = hedef?.id === 'istek-metin' ? hedef : hedef?.closest?.('#istek-metin');
    if (!kutu || !gonderilsinMi(olay)) return;
    olay.preventDefault();
    const form = kutu.closest?.('#istek') ?? orta.querySelector?.('#istek');
    if (!form) return;
    if (typeof form.requestSubmit === 'function') form.requestSubmit();
    else form.dispatchEvent?.(new Event('submit', { bubbles: true, cancelable: true }));
  });

  orta.addEventListener?.('paste', (olay) => {
    if (!orta.querySelector?.('#istek')) return;
    const dosyalar = olay.clipboardData?.files;
    if (dosyalar?.length) {
      olay.preventDefault();
      ekleriEkle(dosyalar);
    }
  });

  orta.addEventListener?.('dragover', (olay) => {
    const form = hedefOge(olay)?.closest?.('#istek');
    if (!form) return;
    olay.preventDefault();
    form.classList?.add?.('surukleniyor');
  });

  orta.addEventListener?.('dragleave', (olay) => {
    const form = hedefOge(olay)?.closest?.('#istek');
    if (!form) return;
    if (!olay.relatedTarget || !form.contains?.(olay.relatedTarget)) {
      form.classList?.remove?.('surukleniyor');
    }
  });

  orta.addEventListener?.('drop', (olay) => {
    const form = hedefOge(olay)?.closest?.('#istek');
    if (!form) return;
    olay.preventDefault();
    form.classList?.remove?.('surukleniyor');
    const dosyalar = olay.dataTransfer?.files;
    if (dosyalar?.length) ekleriEkle(dosyalar);
  });

  orta.addEventListener?.('click', (olay) => {
    const hedef = hedefOge(olay);
    const dosyaEkle = hedef?.closest?.('[data-dosya-ekle]');
    if (dosyaEkle) {
      const form = dosyaEkle.closest?.('#istek') ?? orta.querySelector?.('#istek');
      form?.querySelector?.('input[type=file]')?.click?.();
      return;
    }
    const ekSil = hedef?.closest?.('[data-ek-sil]');
    if (ekSil) {
      const sira = Number(ekSil.dataset?.ekSil ?? ekSil.getAttribute?.('data-ek-sil'));
      if (Number.isInteger(sira) && sira >= 0) {
        istekEkleri.splice(sira, 1);
        cizEkler();
      }
    }
  });

  orta.addEventListener?.('change', (olay) => {
    const secici = olay.target;
    if (secici?.tagName?.toUpperCase?.() !== 'INPUT' || secici?.type !== 'file' || !secici.closest?.('#istek')) return;
    const dosyalar = [...(secici.files ?? [])];
    secici.value = '';
    if (dosyalar.length) ekleriEkle(dosyalar);
  });

  // Pano'daki istek formu: boş istek gönderilmez, başarıda Pano yenilenir ve sonuç yazılır.
  // Gönderim bitene kadar düğme kilitli; başarıda kutu ve ekler boşalır, sonuç mesajı bir sonraki gönderime kadar kalır.
  orta.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const form = olay.target;
    if (form.id !== 'istek' || gonderiyor) return;
    const girdi = form.querySelector?.('#istek-metin') ?? form.querySelector?.('wa-textarea') ?? form.querySelector?.('wa-input') ?? form.querySelector?.('input') ?? orta.querySelector?.('#istek-metin');
    const metin = girdi?.value ?? '';
    gonderiyor = true;
    gonderimGoster();
    istekDurumYaz(null);
    const gonder = () => istekGonder(metin, api, istekEkleri);
    (bekleyenEk ? eklemeSozu.then(gonder) : gonder())
      .then(async (sonuc) => {
        if (!sonuc.tamam) return istekDurumYaz({ tur: 'danger', metin: sonuc.hata });
        const kutu = orta.querySelector?.('#istek-metin');
        if (kutu) kutu.value = '';
        istekEkleri = [];
        cizEkler();
        sonIstek = { tur: 'success', metin: `Epic ${sonuc.epic} oluşturuldu` };
        await panoGoster();
        istekDurumYaz(sonIstek);
        // Yeni Epic açılır, terminal bağlanır ve plan modunda Claude başlar (terminal, epicGoster'da hazır olmalı)
        await epicGoster(String(sonuc.epic));
        await oturumBaslat(sonuc.epic, false);
      })
      .catch((e) => istekDurumYaz({ tur: 'danger', metin: e?.message ?? String(e) }))
      .finally(() => { gonderiyor = false; gonderimGoster(); });
  });

  // Epic'teki karar formu (yorum): metin boşsa sunucuya gitmez.
  sag.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const form = olay.target;
    if (form.classList.contains('epic-red')) {
      form.querySelector?.('[data-epic-karar="red"]')?.click();
      return;
    }
    if (!form.classList.contains('karar')) return;
    const bilgi = form.nextElementSibling;
    const metinAlani = form.querySelector('[name="metin"]');
    const dugme = form.querySelector('[data-tur="yorum"]');
    const epicNo = String(form.dataset.epic ?? '');
    yukleniyor(dugme, true);
    kararGonder({ epic: epicNo, tur: 'yorum', metin: metinAlani?.value ?? '' }, api)
      .then(async (sonuc) => {
        bilgi.textContent = sonuc.tamam ? 'Yorum kaydedildi' : sonuc.hata;
        if (sonuc.tamam && metinAlani) metinAlani.value = '';
        sagBildirim({ epic: epicNo, tur: sonuc.tamam ? 'success' : 'danger', metin: sonuc.tamam ? 'Yorum kaydedildi' : sonuc.hata });
        if (sonuc.tamam) await kararIlet(epicNo, sonuc.karar);
      })
      .catch((e) => { bilgi.textContent = e.message; sagBildirim({ epic: epicNo, tur: 'danger', metin: e.message }); })
      .finally(() => yukleniyor(dugme, false));
  });

  // Canlı olay (PLAN, koşu, karar değişti): açık ekran ve durum çubuğu kendiliğinden yenilenir.
  mdk.olay(() => yenileTumu());
  mdk.kosu?.olay?.(() => yenileTumu());

  yaz(orta, panoHtml());
  kutuHazirla();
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
