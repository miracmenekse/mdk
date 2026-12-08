// Karar modeli: bir story tüm modellerde başarısız olunca ya da panelden serbest bir yorum gelince, ucuz bir modele
// sınıflandırtır. Kullanım (proje kökünde): node mdk-karar.mjs <tür> <girdi-dosyası> [plan=PLAN.md] [adım-no]
//   tür: basarisizlik → kapi_yanlis | model_zayif | plan_belirsiz | ortam
//        yorum        → onay | red | soru | degisiklik
// Çıktı: stdout'a tek satır JSON { tur, secim, gerekce, model, varsayilan }; kökte kararmodel.jsonl'a ts ile eklenir.
// Model sırası PLAN'daki "Görev karar:" (yoksa "Görev hakem:") satırından gelir; ikisi de yoksa model çağrılmaz.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { agySaltOkuArgs, kos, metinAyikla, modelListesi, opencodeSec, oturumKapat, planSatiri } from './mdk-ortak.mjs';
import { anaOku, anaSec, gorevModelleri } from './mdk-ana.mjs';
import { kuralSinifla } from './mdk-sinif.mjs';
import { gorevCalistir } from './mdk-gorev.mjs';

export const TURLER = {
  basarisizlik: {
    secenekler: ['kapi_yanlis', 'model_zayif', 'plan_belirsiz', 'ortam'],
    varsayilan: 'model_zayif',
    aciklama: 'Bir story tüm modellerde başarısız oldu. Nedenin kapıdaki bir yanlış (kapi_yanlis), modelin zayıflığı (model_zayif), planın belirsizliği (plan_belirsiz) ya da ortam sorunu (ortam) olduğunu seç. Girdide son kapı çıktısı, SORUN.md ve adım metni var.',
  },
  yorum: {
    secenekler: ['onay', 'red', 'soru', 'degisiklik'],
    varsayilan: 'soru',
    aciklama: 'Panelden bir kullanıcı yorumu geldi. Yorumun onay (kabul), red (reddetme), soru (bilgi isteği) ya da degisiklik (kod ya da plan değişikliği isteği) olduğunu seç.',
  },
};

// Türkçe büyük-küçük harf: 'SEÇİM' → 'seçim', 'SECIM' → 'secım' (ı); 'İ' ve 'ı' ikisi de kabul edilir
const kucuk = (s) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i');

// Saf ayrıştırıcı: son "SEÇİM:" satırı seçenek listesinde olmalı, yoksa null. GEREKÇE: satırı varsa alınır, yoksa ''.
export function kararAyristir(metin, secenekler) {
  let secim = null, gerekce = '';
  for (const ham of String(metin ?? '').split(/\r?\n/)) {
    const satir = kucuk(ham.replace(/[*#]/g, '').replace(/^\s*[-–—]+\s*/, '').trim());
    const s = satir.match(/^se[çc][iıİ]m\s*:\s*(.+)$/);
    if (s) {
      const ilk = s[1].trim().match(/^[\p{L}\p{N}_]+/u);
      secim = ilk ? ilk[0] : '';
      continue;
    }
    const g = satir.match(/^gerek[çc]e\s*:\s*(.*)$/);
    if (g) gerekce = ham.replace(/[*#]/g, '').replace(/^\s*[-–—]+\s*/, '').trim().replace(/^[^:]*:\s*/, '');
  }
  if (secim === null) return null;
  const eslesen = secenekler.find((o) => kucuk(o) === secim);
  if (!eslesen) return null;
  return { secim: eslesen, gerekce };
}

const DIR = process.env.MDK_SELF_DIR || dirname(fileURLToPath(import.meta.url));
const dogrudan = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;

if (dogrudan) {
  const cik = (m, kod) => { console.log(m); process.exit(kod); };
  const [tur, girdiYol, planYol = 'PLAN.md', adim] = process.argv.slice(2);
  const turTanim = TURLER[tur];
  if (!turTanim) cik(`bilinmeyen karar türü: ${tur ?? '(yok)'}`, 2);
  let girdi;
  try { girdi = readFileSync(girdiYol, 'utf8'); } catch { cik(`girdi okunamadı: ${girdiYol}`, 2); }
  const plan = existsSync(planYol) ? readFileSync(planYol, 'utf8') : '';

  const tanim = anaOku(process.env.MDK_YURUTUCULER || join(DIR, 'yurutuculer.json'));
  let ana = null;
  if (tanim.liste.length) {
    try {
      const adimNo = Number.isInteger(Number(adim)) && Number(adim) > 0 ? Number(adim) : undefined;
      ana = anaSec(tanim, adimNo === undefined ? { plan } : { plan, adimNo });
    } catch {}
  }

  const anaModeller = ana ? (gorevModelleri(ana, 'karar') || gorevModelleri(ana, 'hakem')) : null;
  const kaynakSatiri = (anaModeller && anaModeller.length ? anaModeller.join(',') : null) ?? planSatiri(plan, 'Görev karar') ?? planSatiri(plan, 'Görev hakem') ?? '';
  const modeller = modelListesi(kaynakSatiri);

  const OC = opencodeSec(DIR);
  const LOGD = '.mdk-log';
  mkdirSync(LOGD, { recursive: true });
  const POLL = Number(process.env.POLL || 3);
  const ILK = Number(process.env.MDK_KARAR_ILK || 90);
  const SURE = Number(process.env.MDK_KARAR_SURE || 200);

  // 1) Kural tablosu (mdk-sinif): eşleşirse model çağrılmaz. 2) Yoksa YZ, mdk-gorev sözleşmesiyle (şema, süre, yedek).
  let sonuc = null;
  const kural = kuralSinifla(tur, girdi);
  if (kural) sonuc = { secim: kural.secim, gerekce: `kural: ${kural.kural}`, model: null, varsayilan: false, kaynak: 'kural' };
  // tek model çağrısı; eski "SEÇİM:/GEREKÇE:" metin yanıtı da JSON'a çevrilir (onarım yok: bozuk yanıtta sıradaki model)
  const cagir = async ({ model: m, istem: ist }) => {
    const log = join(LOGD, `karar-${tur}-${Date.now()}.jsonl`);
    if (m.startsWith('agy/')) {
      await kos({ komut: process.env.MDK_AGY || 'agy', args: agySaltOkuArgs(m.slice(4), ist), env: process.env, log, ilk: ILK, sure: SURE, poll: POLL * 1000 });
    } else {
      const env = { ...process.env, OPENCODE_LOG_LEVEL: 'error' };
      const { neden } = await kos({ komut: OC, args: ['run', '--format', 'json', '-m', m, '--title', `karar-${tur}`, '--agent', 'plan', ist], env, log, ilk: ILK, sure: SURE, poll: POLL * 1000 });
      if (neden) oturumKapat(OC, log, null);
    }
    const metin = metinAyikla(log);
    const ayr = kararAyristir(metin, turTanim.secenekler);
    return ayr ? JSON.stringify(ayr) : metin;
  };
  if (!sonuc && modeller.length) {
    const sema = { type: 'object', required: ['secim'], properties: { secim: { type: 'string', enum: turTanim.secenekler }, gerekce: { type: 'string' } } };
    const g = await gorevCalistir({ ad: `karar-${tur}`, girdi, sema, modeller, onarim: 0, sure: (SURE + 30) * modeller.length, kos: cagir, aciklama: `${turTanim.aciklama}\nSeçenekler: ${turTanim.secenekler.join(', ')}\n(Eski biçim de kabul: "SEÇİM: <seçenek>" ve "GEREKÇE: <tek cümle>" satırları.)` });
    if (g.ok) sonuc = { secim: g.cikti.secim, gerekce: g.cikti.gerekce || '', model: g.model, varsayilan: false, kaynak: 'yz' };
  }
  // model yok ya da hiçbiri okunur yanıt vermedi: güvenli varsayılan
  if (!sonuc) sonuc = { secim: turTanim.varsayilan, gerekce: '', model: null, varsayilan: true, kaynak: 'varsayilan' };

  const cikti = { tur, secim: sonuc.secim, gerekce: sonuc.gerekce, model: sonuc.model, varsayilan: sonuc.varsayilan, kaynak: sonuc.kaynak };
  appendFileSync(join(process.cwd(), 'kararmodel.jsonl'), JSON.stringify({ ts: new Date().toISOString(), ...cikti }) + '\n');
  console.log(JSON.stringify(cikti));
  process.exit(0);
}
