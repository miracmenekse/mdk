// Görev sözleşmesi: YZ çağrısı şemalı, bütçeli ve yedekli olur.
// gorevCalistir({ ad, girdi, sema, modeller, onarim = 2, sure = 200, kos, kok, aciklama })
//   → { ok: true, cikti, model, onarim } | { ok: false, neden }
// Model JSON döndürür; şemadan geçmezse hata listesiyle en çok `onarim` kez onarım istenir, sonra sıradaki model.
// `sure` (sn) tüm görevin bütçesidir. Her sonuç .mdk-log/gorev.jsonl'a aktor "yz" kaydıyla düşer; başka durum yazılmaz.
// kos({ model, istem, sure }) → ham metin; verilmezse modeli opencode/agy ile salt okunur çağırır.
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const turu = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : Number.isInteger(v) ? 'integer' : typeof v);
const turUyar = (v, t) => turu(v) === t || (t === 'number' && turu(v) === 'integer');

// Küçük şema doğrulayıcı: type, required, enum, properties, items. Dönüş: hata metinleri listesi (boş = geçerli).
export function semaDenetle(deger, sema, yol = 'kök') {
  const hatalar = [];
  if (!sema || typeof sema !== 'object') return hatalar;
  if (sema.type && !turUyar(deger, sema.type)) {
    hatalar.push(`${yol}: tür ${sema.type} olmalı, ${turu(deger)} geldi`);
    return hatalar;
  }
  if (sema.enum && !sema.enum.some((e) => e === deger)) hatalar.push(`${yol}: şunlardan biri olmalı: ${sema.enum.join(', ')} (gelen: ${JSON.stringify(deger)})`);
  if (turu(deger) === 'object') {
    for (const a of sema.required || []) if (!(a in deger)) hatalar.push(`${yol}.${a}: zorunlu alan eksik`);
    for (const [a, alt] of Object.entries(sema.properties || {})) if (a in deger) hatalar.push(...semaDenetle(deger[a], alt, `${yol}.${a}`));
  }
  if (turu(deger) === 'array' && sema.items) deger.forEach((x, i) => hatalar.push(...semaDenetle(x, sema.items, `${yol}[${i}]`)));
  return hatalar;
}

// Ham metinden JSON: ```json çiti, yoksa ilk { … son } ya da [ … ] aralığı.
export function jsonAyikla(metin) {
  const s = String(metin ?? '');
  const adaylar = [];
  const cit = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (cit) adaylar.push(cit[1]);
  for (const [a, b] of [['{', '}'], ['[', ']']]) {
    const i = s.indexOf(a), j = s.lastIndexOf(b);
    if (i >= 0 && j > i) adaylar.push(s.slice(i, j + 1));
  }
  adaylar.push(s);
  for (const x of adaylar) { try { return { ok: true, deger: JSON.parse(x.trim()) }; } catch {} }
  return { ok: false };
}

function istemKur({ ad, aciklama, girdi, sema }) {
  return `Görev: ${ad}. Bu bir sınıflandırma/çıkarım görevi: kod yazma, dosya yaratma ya da değiştirme yok.
${aciklama ? aciklama + '\n' : ''}
Girdi:
${String(girdi ?? '').slice(0, 12000)}

Yanıt: yalnız şu JSON şemasına uyan tek bir JSON nesnesi yaz, başka bir şey yazma.
${JSON.stringify(sema)}`;
}

const onarimIstemi = (ilk, yanit, hatalar) => `${ilk}

Önceki yanıtın geçersizdi:
${String(yanit ?? '').slice(0, 2000)}

Hatalar:
${hatalar.map((h) => '- ' + h).join('\n')}

Hataları düzelterek yalnız geçerli JSON yaz.`;

function kaydet(kok, kayit) {
  try {
    const d = join(kok, '.mdk-log');
    mkdirSync(d, { recursive: true });
    appendFileSync(join(d, 'gorev.jsonl'), JSON.stringify({ ts: new Date().toISOString(), aktor: 'yz', ...kayit }) + '\n');
  } catch {}
}

// Varsayılan model çağrısı: mdk-ortak kos ile opencode (plan ajanı) ya da agy, salt okunur.
async function varsayilanKos({ model, istem, sure, kok }) {
  const { agySaltOkuArgs, kos, metinAyikla, opencodeSec } = await import('./mdk-ortak.mjs');
  const DIR = process.env.MDK_SELF_DIR || dirname(fileURLToPath(import.meta.url));
  const log = join(kok, '.mdk-log', `gorev-${Date.now()}.jsonl`);
  mkdirSync(dirname(log), { recursive: true });
  const ortak = { log, ilk: Math.min(90, sure), sure, poll: 3000 };
  if (model.startsWith('agy/')) await kos({ komut: process.env.MDK_AGY || 'agy', args: agySaltOkuArgs(model.slice(4), istem), env: process.env, ...ortak });
  else await kos({ komut: opencodeSec(DIR), args: ['run', '--format', 'json', '-m', model, '--title', 'gorev', '--agent', 'plan', istem], env: { ...process.env, OPENCODE_LOG_LEVEL: 'error' }, ...ortak });
  return metinAyikla(log);
}

export async function gorevCalistir({ ad, girdi, sema, modeller = [], onarim = 2, sure = 200, kos, kok = process.cwd(), aciklama = '' } = {}) {
  const bitis = Date.now() + sure * 1000;
  const cagir = kos || ((a) => varsayilanKos({ ...a, kok }));
  const ilk = istemKur({ ad, aciklama, girdi, sema });
  const SURE_DOLDU = Symbol('sure');
  let neden = modeller.length ? '' : 'model yok';
  for (const model of modeller) {
    let istem = ilk;
    for (let deneme = 0; deneme <= onarim; deneme++) {
      const kalan = bitis - Date.now();
      if (kalan <= 0) { neden = 'süre doldu'; break; }
      let yanit, zaman;
      try {
        yanit = await Promise.race([
          Promise.resolve().then(() => cagir({ model, istem, sure: Math.ceil(kalan / 1000) })),
          new Promise((coz) => { zaman = setTimeout(() => coz(SURE_DOLDU), kalan); }),
        ]);
      } catch (e) {
        neden = `${model}: çağrı hatası (${e.message})`;
        break; // bu model kullanılamaz: sıradakine
      } finally { clearTimeout(zaman); }
      if (yanit === SURE_DOLDU) { neden = 'süre doldu'; break; }
      const j = jsonAyikla(yanit);
      const hatalar = j.ok ? semaDenetle(j.deger, sema) : ['yanıt geçerli JSON değil'];
      if (!hatalar.length) {
        kaydet(kok, { ad, model, ok: true, onarim: deneme });
        return { ok: true, cikti: j.deger, model, onarim: deneme };
      }
      neden = `${model}: şemaya uymadı (${hatalar.slice(0, 3).join('; ')})`;
      istem = onarimIstemi(ilk, yanit, hatalar);
    }
    if (neden === 'süre doldu') break;
  }
  kaydet(kok, { ad, model: null, ok: false, neden });
  return { ok: false, neden };
}
