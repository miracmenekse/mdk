// Durum makinesi: Epic ve story yalnız izin verilen geçişlerle ilerler.
// Olay biçimi: { seq, ts, tur, varlik, veri, aktor, anahtar }.
// Saf işlevler; içe aktarımda yan etki yok.

export const EPIC_GECIS = [
  'analiz',
  'tartisma',
  'tasarim',
  'onay_bekliyor',
  'gelistirme',
  'inceleme_bekliyor',
  'tamamlandi',
  'arsiv',
  'iptal',
];

export const STORY_GECIS = [
  'bekliyor',
  'kosuyor',
  'gecti',
  'birlesti',
  'basarisiz',
  'eskale',
  'yarida',
  'iptal',
];

// Olay türünün hedef durumu. null: durum değiştirmez (yalnız Epic'in varlığını ister).
const HEDEF = {
  epic_acildi: 'analiz',
  tartisma_basladi: 'tartisma',
  karar_verildi: 'tasarim',
  plan_gonderildi: 'onay_bekliyor',
  plan_onaylandi: 'gelistirme',
  gelistirmeye_gecildi: 'gelistirme',
  figma_eklendi: null,
  etki_eklendi: null,
  inceleme_sonuclandi: null, // uyum < 80 → tamamlandi'dan inceleme_bekliyor'a (indirgeyicide)
  story_basladi: 'kosuyor',
  story_gecti: 'gecti',
  story_basarisiz: 'basarisiz',
  story_birlesti: 'birlesti',
  story_geri_alindi: 'bekliyor',
  story_yarida_kaldi: 'bekliyor',
  // durum değiştirmeyen kayıt olayları (panel/CLI yazımları)
  kabul_onaylandi: null,
  ayar_degisti: null,
  pano_eklendi: null,
  pano_degisti: null,
  pano_epic_baglandi: null,
  // PLAN.md blokları (342): ham metin ve sıra
  plan_bolumu: null,
  plan_sirasi: null,
  // Epic kararları ve iptal (355)
  epic_karar_alindi: null,
  karar_iletildi: null,
  epic_iptal_edildi: 'iptal',
  story_iptal_edildi: 'iptal',
};

// Epic geçiş izinleri: mevcut durum → izinli hedefler.
const EPIC_IZIN = {
  analiz: new Set(['tartisma', 'tasarim', 'onay_bekliyor', 'gelistirme', 'iptal']),
  tartisma: new Set(['tartisma', 'tasarim', 'onay_bekliyor', 'gelistirme', 'iptal']),
  tasarim: new Set(['onay_bekliyor', 'gelistirme', 'iptal']),
  onay_bekliyor: new Set(['onay_bekliyor', 'gelistirme', 'iptal']), // yeniden gönderim ya da onay
  gelistirme: new Set(['inceleme_bekliyor', 'tamamlandi', 'iptal']),
  inceleme_bekliyor: new Set(['tamamlandi', 'gelistirme', 'iptal']),
  tamamlandi: new Set(['arsiv', 'inceleme_bekliyor']),
  arsiv: new Set(),
  iptal: new Set(),
};

// Story geçiş izinleri: mevcut durum → izinli hedefler. Terminal durumlar boştur.
const STORY_IZIN = {
  bekliyor: new Set(['kosuyor', 'iptal']),
  kosuyor: new Set(['gecti', 'birlesti', 'basarisiz', 'eskale', 'yarida', 'iptal']),
  yarida: new Set(['kosuyor', 'iptal']),
  basarisiz: new Set(['kosuyor', 'yarida', 'eskale', 'iptal']), // yeniden koşu
  eskale: new Set(['yarida', 'iptal']),
  gecti: new Set(['bekliyor']), // yalnız geri alma (story_geri_alindi)
  birlesti: new Set(['bekliyor']),
  iptal: new Set(),
};

// İç durumu PLAN'daki `- Durum:` değerine eşler (analiz, tasarim, gelistirme).
const PLAN_DURUM = {
  analiz: 'analiz',
  tartisma: 'analiz',
  tasarim: 'tasarim',
  onay_bekliyor: 'tasarim',
  gelistirme: 'gelistirme',
  inceleme_bekliyor: 'gelistirme',
  tamamlandi: 'gelistirme',
  arsiv: 'gelistirme',
  iptal: 'iptal',
};

export function planDurumu(ic) {
  return PLAN_DURUM[ic] || 'analiz';
}

// Kayıt nesne (no/id ile anahtarlı) ya da dizi olabilir; ikisini de okur.
const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);

const sayi = (x) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

function epicTamam(durum, epicNo) {
  const epic = kayit(durum.epicler, epicNo);
  if (!epic || epic.durum === 'iptal') return;
  const storyler = (epic.storyler || []).map((n) => kayit(durum.storyler, n)).filter(Boolean);
  const bitti = storyler.length > 0 && storyler.every((s) => s.durum === 'gecti' || s.durum === 'birlesti');
  if (!bitti) return;
  epic.durum = 'tamamlandi';
  const pano = kayit(durum.pano, epic.pano);
  if (pano) pano.durum = 'bitti';
}

function uygula(durum, olay) {
  if (!olay || typeof olay !== 'object') return;
  const { tur } = olay;
  const veri = olay.veri || {};
  const no = sayi(veri.no);

  // PLAN.md blokları (342): metin null → blok silindi; sıra ayrı olayla
  if (tur === 'plan_bolumu' || tur === 'plan_sirasi') {
    if (!durum.plan) durum.plan = { bloklar: {}, sira: null };
    if (tur === 'plan_sirasi' && Array.isArray(veri.liste)) durum.plan.sira = veri.liste.map(String);
    if (tur === 'plan_bolumu' && typeof veri.kimlik === 'string') {
      if (veri.metin === null || veri.metin === undefined) delete durum.plan.bloklar[veri.kimlik];
      else durum.plan.bloklar[veri.kimlik] = String(veri.metin);
    }
    return;
  }

  // Epic sonu incelemesi (341): sonuç tutulur; uyum < 80 → inceleme bekliyor, ≥ 80 → (yeniden) tamamlandı
  if (tur === 'inceleme_sonuclandi') {
    const epic = kayit(durum.epicler, no);
    if (!epic) return;
    const uyum = typeof veri.uyum === 'number' ? veri.uyum : null;
    epic.inceleme = { story: sayi(veri.story), uyum };
    if (uyum !== null && uyum < 80 && epic.durum === 'tamamlandi') epic.durum = 'inceleme_bekliyor';
    else if (uyum !== null && uyum >= 80 && epic.durum === 'inceleme_bekliyor') epic.durum = 'tamamlandi';
    return;
  }

  // Epic kararları ve iptal (355)
  if (tur === 'epic_karar_alindi') {
    const epic = kayit(durum.epicler, no);
    if (!epic) return;
    if (!Array.isArray(epic.kararlar)) epic.kararlar = [];
    epic.kararlar.push({ ts: veri.ts ?? olay.ts ?? null, tur: veri.tur ?? null, metin: veri.metin ?? null, iletildi: false });
    return;
  }

  if (tur === 'karar_iletildi') {
    const epic = kayit(durum.epicler, no);
    if (!epic || !Array.isArray(epic.kararlar)) return;
    const ts = veri.ts ?? null;
    const k = epic.kararlar.find((x) => x.ts === ts);
    if (k) k.iletildi = true;
    return;
  }

  if (tur === 'epic_iptal_edildi') {
    const epic = kayit(durum.epicler, no);
    if (!epic || !EPIC_IZIN[epic.durum]?.has('iptal')) return;
    epic.durum = 'iptal';
    return;
  }

  if (tur === 'story_iptal_edildi') {
    const story = kayit(durum.storyler, no);
    if (!story || !STORY_IZIN[story.durum]?.has('iptal')) return;
    story.durum = 'iptal';
    return;
  }

  if (tur === 'epic_acildi') {
    const storyler = (Array.isArray(veri.storyler) ? veri.storyler : []).map(sayi).filter((x) => x !== null);
    durum.epicler[no] = { no, durum: 'analiz', storyler, pano: veri.pano ?? null };
    for (const sn of storyler) durum.storyler[sn] = { no: sn, durum: 'bekliyor', epic: no };
    if (veri.pano != null) durum.pano[veri.pano] = { id: veri.pano, durum: 'bekliyor', epic: no };
    durum.sonNo = Math.max(durum.sonNo, no, ...storyler, sayi(veri.pano) || 0);
    return;
  }

  // Göç ya da elle eklenen story: Epic'e eklenir (varsa dokunulmaz); [x] ise ayrıca story_gecti gelir
  if (tur === 'story_acildi') {
    const epicNo = sayi(veri.epic);
    if (no === null || kayit(durum.storyler, no)) return;
    durum.storyler[no] = { no, durum: 'bekliyor', epic: epicNo };
    const epic = kayit(durum.epicler, epicNo);
    if (epic && !(epic.storyler || []).includes(no)) epic.storyler = [...(epic.storyler || []), no];
    durum.sonNo = Math.max(durum.sonNo, no);
    return;
  }

  if (tur === 'tartisma_basladi' || tur === 'karar_verildi' || tur === 'plan_gonderildi' || tur === 'plan_onaylandi' || tur === 'gelistirmeye_gecildi') {
    const epic = kayit(durum.epicler, no);
    if (!epic) return;
    if (tur === 'gelistirmeye_gecildi' && (epic.storyler || []).length === 0) return;
    const hedef = HEDEF[tur];
    if (!EPIC_IZIN[epic.durum]?.has(hedef)) return;
    epic.durum = hedef;
    // gönderilmiş planın özeti onaya kadar tutulur (339); onaylanınca düşer
    if (tur === 'plan_gonderildi') epic.planOzet = veri.ozet || null;
    if (tur === 'plan_onaylandi') delete epic.planOzet;
    if (tur === 'plan_onaylandi') {
      // Onaylanan plandaki story'ler Epic'e eklenir ve bekliyor başlar
      const yeniStoryler = (Array.isArray(veri.storyler) ? veri.storyler : []).map(sayi).filter((x) => x !== null);
      for (const sn of yeniStoryler) {
        durum.storyler[sn] = { no: sn, durum: 'bekliyor', epic: no };
        if (!(epic.storyler || []).includes(sn)) epic.storyler = [...(epic.storyler || []), sn];
      }
    }
    return;
  }

  if (tur === 'story_basladi') {
    const story = kayit(durum.storyler, no);
    if (!story || !STORY_IZIN[story.durum]?.has('kosuyor')) return;
    story.durum = 'kosuyor';
    return;
  }

  if (tur === 'story_gecti') {
    const story = kayit(durum.storyler, no);
    if (!story || !STORY_IZIN[story.durum]?.has('gecti')) return;
    story.durum = 'gecti';
    epicTamam(durum, story.epic);
  }

  if (tur === 'story_birlesti') {
    const story = kayit(durum.storyler, no);
    if (!story || !STORY_IZIN[story.durum]?.has('birlesti')) return;
    story.durum = 'birlesti';
    epicTamam(durum, story.epic);
    return;
  }

  // Geri alınan story yeniden bekler; tamamlanmış Epic'i yeniden geliştirmeye döner
  if (tur === 'story_geri_alindi') {
    const story = kayit(durum.storyler, no);
    if (!story || !STORY_IZIN[story.durum]?.has('bekliyor')) return;
    story.durum = 'bekliyor';
    const epic = kayit(durum.epicler, story.epic);
    if (epic && epic.durum === 'tamamlandi') epic.durum = 'gelistirme';
    return;
  }

  if (tur === 'story_yarida_kaldi') {
    const story = kayit(durum.storyler, no);
    if (story && !['gecti', 'birlesti', 'iptal'].includes(story.durum)) story.durum = 'bekliyor';
    return;
  }

  if (tur === 'story_basarisiz') {
    const story = kayit(durum.storyler, no);
    if (!story || !STORY_IZIN[story.durum]?.has('basarisiz')) return;
    story.durum = 'basarisiz';
  }
}

export function indirge(olaylar) {
  const durum = { epicler: {}, storyler: {}, pano: {}, sonNo: 0, sonSeq: 0, plan: null };
  for (const olay of Array.isArray(olaylar) ? olaylar : []) {
    const seq = sayi(olay?.seq);
    if (seq !== null) durum.sonSeq = Math.max(durum.sonSeq, seq);
    uygula(durum, olay);
  }
  return durum;
}

export function gecisDenetle(durum, olay) {
  if (!olay || typeof olay !== 'object') return { ok: false, neden: 'geçersiz olay' };
  const { tur, varlik } = olay;
  const veri = olay.veri || {};
  if (!Object.hasOwn(HEDEF, tur)) return { ok: false, neden: `bilinmeyen olay: ${tur}` };
  const hedef = HEDEF[tur];

  // Ayar, pano ve PLAN blok kayıtları her zaman yazılabilir
  if (varlik === 'ayar' || varlik === 'pano' || varlik === 'plan') return { ok: true, neden: '' };

  // Yarıda kalan koşu (uzlaştırıcı): bitmemiş story yeniden bekler
  if (tur === 'story_yarida_kaldi') {
    const story = kayit(durum.storyler, sayi(veri.no));
    if (!story) return { ok: false, neden: `story ${veri.no} yok` };
    if (['gecti', 'birlesti', 'iptal'].includes(story.durum)) return { ok: false, neden: `story ${veri.no} zaten ${story.durum}` };
    return { ok: true, neden: '' };
  }

  // Kabul onayı: bilinmeyen story (numaralı Epic dışı) serbest; geçmiş story'ye onay anlamsız → red
  if (tur === 'kabul_onaylandi') {
    const story = kayit(durum.storyler, sayi(veri.no));
    if (story && (story.durum === 'gecti' || story.durum === 'birlesti')) {
      return { ok: false, neden: `story ${veri.no} zaten ${story.durum}; Kabul onayı verilemez` };
    }
    return { ok: true, neden: '' };
  }

  if (varlik === 'epic' || tur.startsWith('epic')) {
    const no = sayi(veri.no);
    const epic = kayit(durum.epicler, no);
    if (tur === 'epic_acildi') {
      return epic ? { ok: false, neden: `epic ${no} zaten var` } : { ok: true, neden: '' };
    }
    if (!epic) return { ok: false, neden: `epic ${no} yok` };
    if (hedef === null) return { ok: true, neden: '' };
    if (tur === 'gelistirmeye_gecildi' && (epic.storyler || []).length === 0) {
      return { ok: false, neden: `epic ${no} story'si yok; geliştirmeye geçemez` };
    }
    if (!EPIC_IZIN[epic.durum]?.has(hedef)) {
      return { ok: false, neden: `epic ${no}: ${epic.durum} → ${hedef} izinli değil` };
    }
    return { ok: true, neden: '' };
  }

  if (varlik === 'story' || tur.startsWith('story')) {
    const no = sayi(veri.no);
    const story = kayit(durum.storyler, no);
    if (!story) return { ok: false, neden: `story ${no} yok` };
    if (!STORY_IZIN[story.durum]?.has(hedef)) {
      return { ok: false, neden: `story ${no}: ${story.durum} → ${hedef} izinli değil` };
    }
    return { ok: true, neden: '' };
  }

  return { ok: false, neden: `bilinmeyen varlık: ${varlik}` };
}

// sonNo'dan sonra adet kadar yeni numara üretir; durumu değiştirmez.
export function numaraAyir(durum, adet = 1) {
  const bas = sayi(durum?.sonNo) || 0;
  const n = Math.max(0, Math.floor(sayi(adet) || 0));
  const sonuc = [];
  for (let i = 1; i <= n; i += 1) sonuc.push(bas + i);
  return sonuc;
}
