// Durum birleştirici: PLAN.md + durum.json + metrikler.jsonl → anlık görüntü.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { parse, epicDurum } from './plan.mjs';
import { tahmin } from './tahmin.mjs';
import { gecmis } from './gecmis.mjs';
import { telemetri } from './telemetri.mjs';
import { claudeKullanim } from './claude.mjs';
import { kararlar } from './karar.mjs';
import { iletiBul } from '../mdk-hata.mjs';
import { profilOzeti } from './profil.mjs';
import { yapilacakOku } from './yapilacak.mjs';
import { tumPlanMetni } from '../mdk-arsiv.mjs';

export function snapshot(dir) {
  const sonuc = { plan: null, simdi: null, simdiler: [], modeller: [], etki: [], epikler: [], incelemeler: {}, hakem: {}, gecmis: [], matris: { adimlar: [], modeller: [] }, claude: null, kararIzleyici: false, kapiUretim: [], sinir: { deneme: 0, butce: null }, profiller: [], yapilacaklar: [] };

  let planMetni = null;
  try {
    planMetni = readFileSync(join(dir, 'PLAN.md'), 'utf8');
    sonuc.plan = parse(tumPlanMetni(dir));
  } catch {
    sonuc.plan = null;
    planMetni = null;
  }
  if (planMetni) sonuc.profiller = profilOzeti(planMetni);

  if (sonuc.plan && planMetni) {
    const modelSayisi = (metin, etiket) => {
      const satir = metin.split('\n').find((s) => s.trim().startsWith(etiket + ':'));
      if (!satir) return null;
      const idx = satir.indexOf(':');
      const deger = idx >= 0 ? satir.slice(idx + 1) : '';
      return deger.split(',').map((m) => m.trim()).filter(Boolean).length;
    };
    let kod = modelSayisi(planMetni, 'Görev kod');
    if (kod === null) kod = modelSayisi(planMetni, 'Modeller');
    if (kod === null) kod = 0;
    const eskale = modelSayisi(planMetni, 'Görev eskale');
    sonuc.sinir = {
      deneme: kod * 2 + (eskale === null ? 0 : eskale),
      butce: sonuc.plan.ayarlar?.butce ?? null,
    };
  }

  try {
    sonuc.simdi = JSON.parse(readFileSync(join(dir, 'durum.json'), 'utf8'));
  } catch {
    sonuc.simdi = null;
  }

  try {
    const durumDizini = join(dir, '.mdk-log', 'durum');
    for (const ad of readdirSync(durumDizini)) {
      if (!ad.endsWith('.json')) continue;
      try {
        const veri = JSON.parse(readFileSync(join(durumDizini, ad), 'utf8'));
        if (veri && typeof veri === 'object' && !Array.isArray(veri)) sonuc.simdiler.push(veri);
      } catch {
        // bozuk dosya atlanır
      }
    }
  } catch {
    sonuc.simdiler = [];
  }

  let satirlar = [];
  try {
    satirlar = readFileSync(join(dir, 'metrikler.jsonl'), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((s) => {
        try {
          return JSON.parse(s);
        } catch {
          return null; // bozuk satır atlanır
        }
      })
      .filter(Boolean);
  } catch {
    satirlar = [];
  }

  // sade akış durumlarında açıklama yok; diğerlerinde nedene göre sade ileti + öneri
  const SADE_DURUMLAR = ['calisiyor', 'regresyon', 'persona', 'kapi_yaziliyor', 'gecti'];
  if (sonuc.simdi && !SADE_DURUMLAR.includes(sonuc.simdi.durum)) {
    const sonKayit = [...satirlar].reverse().find((s) => s.adim === sonuc.simdi.adim);
    const neden = sonuc.simdi.neden ?? sonKayit?.neden;
    const aciklama = iletiBul(sonuc.simdi.durum, neden);
    if (aciklama) sonuc.simdi.aciklama = aciklama;
  }

  // kapı üretim satırları (tur=kapi): model başına ayrı özet; model/adım istatistiğine, geçmişe ve matrise girmez
  const kapiHarita = new Map();
  for (const s of satirlar.filter((x) => x.tur === 'kapi' && typeof x.model === 'string' && x.model)) {
    const k = kapiHarita.get(s.model) ?? { model: s.model, deneme: 0, kabul: 0, sessiz: 0, sure: 0, sureSay: 0, nedenler: {} };
    kapiHarita.set(s.model, k);
    if (s.neden === 'yanit_yok' || s.neden === 'kota') { k.sessiz += 1; continue; }
    k.deneme += 1;
    if (s.gecti === true) k.kabul += 1;
    else if (s.neden) k.nedenler[s.neden] = (k.nedenler[s.neden] ?? 0) + 1;
    if (typeof s.sure_sn === 'number' && Number.isFinite(s.sure_sn)) { k.sure += s.sure_sn; k.sureSay += 1; }
  }
  sonuc.kapiUretim = [...kapiHarita.values()]
    .sort((a, b) => a.model.localeCompare(b.model))
    .map(({ sure, sureSay, ...k }) => ({ ...k, ortSure: sureSay > 0 ? sure / sureSay : null }));
  satirlar = satirlar.filter((x) => x.tur !== 'kapi');

  // inceleme satırları: adım başına son sonuç; deneme istatistiğine girmez
  for (const s of satirlar) {
    if (s.tur === 'inceleme') sonuc.incelemeler[s.adim] = { inceleme: s.inceleme, not: s.not ?? null, ts: s.ts };
  }

  // hakem kayıtları: adım başına SON kayıt geçerli (bozuk satır atlanır)
  try {
    const ham = readFileSync(join(dir, 'hakem.jsonl'), 'utf8');
    for (const line of ham.split('\n')) {
      const t = line.trim();
      if (!t) continue;
      let rec;
      try { rec = JSON.parse(t); } catch { continue; }
      if (!rec || typeof rec !== 'object' || typeof rec.adim !== 'number') continue;
      sonuc.hakem[rec.adim] = rec;
    }
  } catch {
    sonuc.hakem = sonuc.hakem || {};
  }

  const harita = new Map();
  for (const s of satirlar) {
    if (s.tur === 'inceleme' || typeof s.model !== 'string' || !s.model) continue;
    const yurutucu = s.yurutucu ?? 'opencode';
    const anahtar = `${yurutucu}\u0000${s.model}`;
    const m = harita.get(anahtar) ?? {
      yurutucu,
      model: s.model,
      deneme: 0,
      gecen: 0,
      ilkToplam: 0,
      ilkGecen: 0,
      token: 0,
      tokenSay: 0,
      maliyet: 0,
      sure: 0,
      sureSay: 0,
      sessiz: 0,
      tahmini: false,
      eksik: false,
      gecenAdimlar: new Set(),
    };
    harita.set(anahtar, m);
    // sağlayıcı sessizliği (yanit_yok ve kota) model denemesi değildir; yalnız ayrı sayılır
    if (s.neden === 'yanit_yok' || s.neden === 'kota') {
      m.sessiz += 1;
      continue;
    }
    m.deneme += 1;
    if (s.gecti === true) {
      m.gecen += 1;
      m.gecenAdimlar.add(s.adim);
    }
    if (s.deneme === 1) {
      m.ilkToplam += 1;
      if (s.gecti === true) m.ilkGecen += 1;
    }
    // ölçülmemiş (null) süre/token 0 sayılmaz
    const sayisal = (x) => typeof x === 'number' && Number.isFinite(x);
    if (sayisal(s.token)) { m.token += s.token; m.tokenSay += 1; }
    if (sayisal(s.sure_sn)) { m.sure += s.sure_sn; m.sureSay += 1; }
    if (!sayisal(s.token) || !sayisal(s.sure_sn)) m.eksik = true;
    if (s.tahmini === true) m.tahmini = true;
    m.maliyet += Number(s.maliyet) || 0;
  }

  // uyum: en az bir kez geçilen ve incelenmiş adımların, "uyumlu" son incelemeye oranı
  sonuc.modeller = [...harita.values()]
    .sort((a, b) => a.yurutucu.localeCompare(b.yurutucu) || a.model.localeCompare(b.model))
    .map((m) => {
      const incelenen = [...m.gecenAdimlar].filter((a) => sonuc.incelemeler[a]);
      const uyumlu = incelenen.filter((a) => sonuc.incelemeler[a].inceleme === 'uyumlu').length;
      return {
        yurutucu: m.yurutucu,
        model: m.model,
        deneme: m.deneme,
        gecen: m.gecen,
        ilkDenemeOrani: m.ilkToplam > 0 ? m.ilkGecen / m.ilkToplam : null,
        token: m.tokenSay > 0 ? m.token : null,
        maliyet: m.maliyet,
        ortSure: m.sureSay > 0 ? m.sure / m.sureSay : null,
        uyum: incelenen.length > 0 ? uyumlu / incelenen.length : null,
        sessiz: m.sessiz,
        // güven: hiç ölçüm yok > tahmin > eksik ölçüm > tam ölçüm
        etiket: m.tokenSay + m.sureSay === 0 ? 'veri-yok' : m.tahmini ? 'tahmin' : m.eksik ? 'kismi' : 'olculdu',
      };
    });

  sonuc.gecmis = gecmis(dir, satirlar);
  sonuc.matris = matris(satirlar, sonuc.plan);

  // gerçek token: OpenCode veritabanı (salt-okunur); referans fiyat proje kökünde
  let fiyat = null;
  try {
    fiyat = JSON.parse(readFileSync(join(dir, 'fiyat.json'), 'utf8'));
  } catch {
    fiyat = null;
  }
  // ponytail: her anlık görüntüde veritabanı yeniden okunur; yavaşlarsa mtime+size önbelleği
  // yalnız bu projenin (ve alt dizinlerinin) oturumları sayılır
  sonuc.telemetri = telemetri(process.env.OPENCODE_DB || join(homedir(), '.local/share/opencode/opencode.db'), fiyat, resolve(dir));
  sonuc.claude = claudeKullanim(resolve(dir), fiyat);

  let isaret = 0;
  try {
    const n = Number(readFileSync(join(dir, 'etki', '.karar-okundu'), 'utf8').trim());
    if (Number.isFinite(n)) isaret = n;
  } catch {
    isaret = 0; // dosya yok ya da okunamıyor
  }

  // adım başına dosyada en sonda görülen karar geçerlidir
  const tumKararlar = kararlar(dir);
  const sonKarar = new Map();
  for (const k of tumKararlar) sonKarar.set(k.no, k);
  const sonEpicKarar = new Map();
  for (const k of tumKararlar) if (k.epic !== undefined && k.epic !== null) sonEpicKarar.set(k.epic, k);

  try {
    const pid = Number(readFileSync(join(dir, 'etki', '.karar-izleyici'), 'utf8').trim());
    if (Number.isInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        sonuc.kararIzleyici = true;
      } catch {
        sonuc.kararIzleyici = false; // süreç yok
      }
    }
  } catch {
    sonuc.kararIzleyici = false; // dosya yok ya da okunamıyor
  }

  if (sonuc.plan) {
    for (const k of sonuc.plan.kategoriler) {
      let tartisma = null;
      if (k.tartisma) {
        let durum = null;
        try {
          const t = JSON.parse(readFileSync(join(dir, k.tartisma, 'tartisma.json'), 'utf8'));
          durum = t && typeof t === 'object' && 'durum' in t ? t.durum : null;
        } catch {
          durum = null; // dosya yok ya da bozuk
        }
        tartisma = { yol: k.tartisma, durum };
      }
      const karar = k.no !== null ? sonEpicKarar.get(k.no) ?? null : null;
      let etkiMtime = null;
      if (k.etki) {
        try {
          etkiMtime = statSync(join(dir, k.etki)).mtimeMs;
        } catch {
          etkiMtime = null;
        }
      }
      sonuc.epikler.push({
        no: k.no,
        ad: k.ad,
        statu: epicDurum(k),
        biten: k.adimlar.filter((a) => a.bitti).length,
        toplam: k.adimlar.length,
        tartisma,
        etki: k.etki ?? null,
        etkiMtime,
        senaryo: k.senaryo ?? null,
        odakPersona: k.odakPersona ?? null,
        figma: k.figma ?? null,
        onay: k.onay === true,
        karar,
        alindi: karar !== null && karar.ts <= isaret,
      });
    }
    for (const k of sonuc.plan.kategoriler) {
      for (const a of k.adimlar) {
        if (!a.etki) continue;
        const karar = sonKarar.get(a.no) ?? null;
        const kayit = {
          no: a.no,
          baslik: a.baslik,
          dosya: a.etki,
          deger: a.deger,
          bitti: !!a.bitti,
          onay: !!a.onay,
          karar,
          alindi: karar !== null && karar.ts <= isaret,
          tahmin: tahmin(satirlar, 1),
          figma: a.figma ?? null,
        };
        sonuc.etki.push(kayit);
      }
    }
  }

  sonuc.yapilacaklar = yapilacakOku(dir);
  return sonuc;
}

const sayisal = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

// hücre: durum + hücredeki TÜM satırların etkin token'ı (yoksa token, o da yoksa 0) ve istek toplamı
function hucre(durum, deneme, sure, liste) {
  const tokenler = liste.map((s) => {
    const e = sayisal(s.etkin);
    const t = sayisal(s.token);
    if (e !== null) return e < 0 ? (t !== null && t >= 0 ? t : 0) : e;
    if (t !== null) return t < 0 ? 0 : t;
    return null;
  }).filter((x) => x !== null);
  const token = tokenler.length ? tokenler.reduce((a, b) => a + b, 0) : null;   // hiç ölçülmediyse 0 değil null
  const istekler = liste.map((s) => sayisal(s.istek)).filter((x) => x !== null);
  return { durum, deneme, sure, token, istek: istekler.length ? istekler.reduce((a, b) => a + b, 0) : null };
}

// model × adım: hücre = o modelin o adımdaki sonucu; sessiz (yanit_yok) satırlar gerçek deneme değildir
export function matris(satirlar, plan) {
  const metrik = satirlar.filter((s) => s.tur !== 'inceleme' && typeof s.adim === 'number' && Number.isFinite(s.adim));
  const adimlar = [...new Set(metrik.map((s) => s.adim))].sort((a, b) => a - b);
  const harita = new Map();
  for (const s of metrik) {
    if (typeof s.model !== 'string' || !s.model) continue;
    const yurutucu = s.yurutucu ?? 'opencode';
    const deney = s.deney ?? null;
    // deney koşusu ayrı satır: anahtar yürütücü + model + deney
    const anahtar = `${yurutucu}\u0000${s.model}\u0000${deney ?? ''}`;
    const m = harita.get(anahtar) ?? { yurutucu, model: s.model, deney, satir: {} };
    harita.set(anahtar, m);
    (m.satir[s.adim] ??= []).push(s);
  }
  const modeller = [...harita.values()]
    .sort((a, b) => a.yurutucu.localeCompare(b.yurutucu) || a.model.localeCompare(b.model) ||
      (a.deney ?? '').localeCompare(b.deney ?? ''))
    .map(({ yurutucu, model, deney, satir }) => {
      const hucreler = {};
      for (const [adim, liste] of Object.entries(satir)) {
        const gercek = liste.filter((s) => s.neden !== 'yanit_yok' && s.neden !== 'kota');   // kota da sağlayıcı sessizliği
        const gecen = gercek.find((s) => s.gecti === true);
        if (gecen) {
          hucreler[adim] = hucre(gecen.deneme === 1 ? 'ilk' : 'cok', gecen.deneme, typeof gecen.sure_sn === 'number' ? gecen.sure_sn : null, liste);
        } else if (gercek.length) {
          hucreler[adim] = hucre('kaldi', gercek.length, null, liste);
        } else {
          hucreler[adim] = hucre('sessiz', 0, null, liste);
        }
      }
      return { yurutucu, model, deney, hucreler };
    });

  if (!plan) {
    return { adimlar, modeller };
  }

  const adimToplam = {};
  for (const s of metrik) {
    const a = s.adim;
    const e = sayisal(s.etkin);
    const t = sayisal(s.token);
    const tok = e !== null ? (e < 0 ? (t !== null && t >= 0 ? t : 0) : e) : (t !== null && t >= 0 ? t : 0);
    const ist = sayisal(s.istek) ?? 0;
    if (!adimToplam[a]) adimToplam[a] = { token: 0, istek: 0 };
    adimToplam[a].token += tok;
    adimToplam[a].istek += ist;
  }

  const epikler = [];
  if (Array.isArray(plan.kategoriler)) {
    for (const k of plan.kategoriler) {
      let epikToken = 0;
      let epikIstek = 0;
      if (Array.isArray(k.adimlar)) {
        for (const ad of k.adimlar) {
          if (typeof ad.no === 'number' && adimToplam[ad.no]) {
            epikToken += adimToplam[ad.no].token;
            epikIstek += adimToplam[ad.no].istek;
          }
        }
      }
      const sadeAd = (k.ad || '').replace(/^(?:Epic|Faz)\s+\d+(?:\.\d+)?\s*[-—–:]\s*/i, '').trim() || k.ad;
      const adimlarListesi = (k.adimlar || [])
        .map((a) => (typeof a === 'number' ? a : a?.no))
        .filter((n) => typeof n === 'number');
      epikler.push({
        no: k.no,
        ad: sadeAd,
        token: epikToken,
        istek: epikIstek,
        adimlar: adimlarListesi,
      });
    }
  }

  return { adimlar, modeller, adimToplam, epikler };
}
