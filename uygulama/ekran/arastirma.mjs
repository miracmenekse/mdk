// Araştırma ekranı: radar bulgularını listeler, işaretler, yeni tarama başlatır ve eski araştırma notunu katlanır bölmede gösterir.

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dene = (is) => Promise.resolve(is).catch(() => null);
const ISARETLER = [
  ['incele', 'İncele'],
  ['izle', 'İzle'],
  ['gec', 'Geç'],
];

function hataMetni(h) {
  if (!h) return '';
  if (typeof h === 'string') return h;
  if (Array.isArray(h)) return h.map(hataMetni).filter(Boolean).join('; ');
  return String(h.ileti ?? h.mesaj ?? h.hata ?? h.neden ?? h.message ?? '');
}

function eskiBolmeHtml(eski) {
  const baslik = eski?.tarih ? `Eski araştırma notu (${kac(eski.tarih)})` : 'Eski araştırma notu';
  const parcalar = [];
  if (eski?.not) parcalar.push(`<p>${kac(eski.not)}</p>`);
  if (eski?.oneri) parcalar.push(`<p>${kac(eski.oneri)}</p>`);
  for (const b of Array.isArray(eski?.birlesimler) ? eski.birlesimler : []) {
    parcalar.push(`<div class="eski-kart"><strong>${kac(b?.ad)}</strong>${b?.ne ? ` — ${kac(b.ne)}` : ''}</div>`);
  }
  for (const a of Array.isArray(eski?.adaylar) ? eski.adaylar : []) {
    parcalar.push(`<div class="eski-aday"><strong>${kac(a?.repo)}</strong>${a?.ne ? ` — ${kac(a.ne)}` : ''}</div>`);
  }
  const ic = parcalar.length ? parcalar.join('') : '<p class="bos">Kayıt yok</p>';
  return `<wa-details class="eski-arastirma" summary="${baslik}"><div class="eski-icerik">${ic}</div></wa-details>`;
}

export function arastirmaOrta(veri, eskiArg) {
  const r = veri?.radar ?? veri ?? {};
  const sonuc = r?.sonuc ?? null;
  const isaretler = r?.isaretler && typeof r.isaretler === 'object' ? r.isaretler : {};
  const taraniyor = Boolean(veri?.taraniyor ?? r?.taraniyor);
  const hata = hataMetni(veri?.hata ?? r?.hata ?? r?.sonHata ?? sonuc?.sonHata);
  const eski = eskiArg ?? veri?.arastirma ?? veri?.eski ?? null;

  const sonTs = sonuc?.ts ? `<span class="radar-ts">Son tarama: ${kac(String(sonuc.ts).slice(0, 10))}</span>` : '';
  const taraDugme = `<wa-button id="radar-tara" data-tara="1"${taraniyor ? ' loading disabled' : ''}>Tara</wa-button>`;
  const hataHtml = hata ? `<wa-callout variant="danger" class="radar-hata uyari" role="alert">Tarama başarısız: ${kac(hata)}</wa-callout>` : '';

  const degisenler = Array.isArray(sonuc?.degisenler) ? sonuc.degisenler : [];
  const degisenHtml = degisenler.length
    ? `<ul class="radar-degisenler">${degisenler.map((d) => `<li><strong>${kac(d?.repo)}</strong> (${kac(d?.tur)})${d?.fark ? ` ${kac(d.fark)}` : ''}${d?.not ? ` — ${kac(d.not)}` : ''}</li>`).join('')}</ul>`
    : '';

  const adaylar = Array.isArray(sonuc?.adaylar) ? sonuc.adaylar : [];
  const adayHtml = adaylar.length
    ? `<ul class="radar-adaylar">${adaylar.map((a) => {
      const repo = String(a?.repo ?? '');
      const kayit = isaretler[repo];
      const secili = typeof kayit === 'string' ? kayit : String(kayit?.isaret ?? '');
      const meta = [a?.grup, a?.yildiz != null ? `★ ${a.yildiz}` : '', a?.lisans, a?.son].filter(Boolean).map(kac).join(' · ');
      const rozet = secili ? ` <span class="isaret-rozet">${kac(secili)}</span>` : '';
      const dugmeler = ISARETLER.map(([kod, ad]) => {
        const aktif = secili === kod;
        return `<wa-button data-repo="${kac(repo)}" data-isaret="${kod}" class="${aktif ? 'secili' : ''}" aria-pressed="${aktif ? 'true' : 'false'}">${ad}</wa-button>`;
      }).join('');
      return `<li class="radar-aday" data-repo="${kac(repo)}"><div class="aday-ust"><strong>${kac(repo)}</strong>${rozet} <span class="aday-meta">${meta}</span></div>${a?.aciklama ? `<p>${kac(a.aciklama)}</p>` : ''}<div class="aday-isaretler">${dugmeler}</div></li>`;
    }).join('')}</ul>`
    : '<p class="bos">Henüz radar bulgusu yok</p>';

  return `<section class="arastirma-ekran"><header class="arastirma-ust"><h2>Araştırma</h2>${sonTs}${taraDugme}</header>${hataHtml}${degisenHtml}${adayHtml}${eskiBolmeHtml(eski)}</section>`;
}

export async function arastirmaBagla({ kap, mdk }) {
  const durum = { radar: null, eski: null, taraniyor: false, hata: '' };
  const ciz = () => {
    kap.innerHTML = arastirmaOrta({
      radar: durum.radar,
      eski: durum.eski,
      taraniyor: durum.taraniyor || Boolean(durum.radar?.taraniyor),
      hata: durum.hata || undefined,
    });
  };

  if (kap._arastirmaTik) kap.removeEventListener('click', kap._arastirmaTik);
  kap._arastirmaTik = (olay) => {
    const dugme = olay.target?.closest?.('button, wa-button');
    if (!dugme || !kap.contains(dugme)) return;
    if ('tara' in dugme.dataset || dugme.id === 'radar-tara') {
      if (durum.taraniyor) return;
      durum.taraniyor = true;
      durum.hata = '';
      ciz();
      (async () => {
        try {
          const y = await mdk.api('/api/radar-tara', {});
          if (y?.tamam === false || y?.hata || y?.sonHata) {
            durum.hata = hataMetni(y.hata ?? y.sonHata) || 'Tarama tamamlanamadı';
          }
          for (let i = 0; i < 200; i++) {
            const g = await dene(mdk.api('/api/radar'));
            if (g) durum.radar = g;
            if (!g?.taraniyor) break;
            await new Promise((r) => setTimeout(r, 50));
          }
        } catch (e) {
          durum.hata = hataMetni(e) || 'Tarama hatası';
          const g = await dene(mdk.api('/api/radar'));
          if (g) durum.radar = g;
        } finally {
          durum.taraniyor = false;
          ciz();
        }
      })();
      return;
    }
    if (dugme.dataset.isaret) {
      const repo = dugme.dataset.repo || dugme.closest('[data-repo]')?.dataset.repo;
      if (!repo) return;
      (async () => {
        try {
          const y = await mdk.api('/api/radar-isaret', { repo, isaret: dugme.dataset.isaret });
          if (y?.tamam === false || y?.hata) return;
          const g = await dene(mdk.api('/api/radar'));
          if (g) { durum.radar = g; ciz(); }
        } catch {}
      })();
    }
  };
  kap.addEventListener('click', kap._arastirmaTik);

  const [radar, eski] = await Promise.all([
    mdk.api('/api/radar').catch((e) => { durum.hata = hataMetni(e); return null; }),
    dene(mdk.api('/api/arastirma')),
  ]);
  durum.radar = radar;
  durum.eski = eski;
  ciz();
}
