// Maliyet raporu (story 243): ay ve Epic süzgeçli token, maliyet ve abonelik payı dökümü. Yalnız okur.
// Kullanım: node mdk-maliyet.mjs [--epic N] [--ay YYYY-AA] [--json]
// Kaynaklar: metrikler.jsonl (deneme ve kapı kayıtları), fiyat.json (abonelikler), PLAN.md (story → Epic, başlık, bitti),
// git log (story pencereleri), Claude oturum dosyaları (pencereyle bağlanır: yaklaşık), opencode veritabanı (Go paydası).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { claudeKayitlari } from './panel/claude.mjs';
import { parse } from './panel/plan.mjs';
import { tumPlanMetni } from './mdk-arsiv.mjs';
import { abonelikBul, bagla, donem, opencodeDb, storyPencereleri } from './mdk-tuketim.mjs';

const KOK = process.env.MDK_DIZIN || '.';
const OPENCODE_TOKEN_ALANLARI = ['tokens_input', 'tokens_output', 'tokens_reasoning', 'tokens_cache_read', 'tokens_cache_write'];

// Zaman damgası saniye ya da milisaniye olabilir: ts < 1e12 → saniye
const milisaniye = (ts) => {
  if (ts == null || ts === '') return null;
  const n = Number(ts);
  if (!Number.isFinite(n)) return null;
  return n < 1e12 ? n * 1000 : n;
};
const pad = (n) => String(n).padStart(2, '0');
const yerelGun = (t) => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
const yerelAy = (t) => yerelGun(t).slice(0, 7);
const doneminde = (gun, bas, bit) => gun >= bas && gun <= bit; // YYYY-AA-GG karşılaştırması

export function argumanlar(argv) {
  const s = { ay: null, epic: null, json: false, verim: false, gun: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') {
      s.json = true;
    } else if (a === '--verim') {
      s.verim = true;
    } else if (a === '--gun') {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error('--gun bir değer ister');
      if (!/^\d+$/.test(v)) throw new Error('--gun bir gün sayısı olmalı');
      s.gun = Number(v);
    } else if (a === '--ay' || a === '--epic') {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`${a} bir değer ister`);
      if (a === '--ay') s.ay = v;
      else s.epic = v;
    } else {
      throw new Error(`bilinmeyen argüman: ${a}`);
    }
  }
  if (s.ay != null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(s.ay)) throw new Error('--ay YYYY-AA biçiminde olmalı');
  if (s.epic != null && !/^\d+(\.\d+)?$/.test(s.epic)) throw new Error('--epic bir Epic numarası olmalı');
  if (s.ay == null) s.ay = yerelAy(new Date());
  return s;
}

function oku(yol, varsayilan) {
  try {
    return JSON.parse(readFileSync(yol, 'utf8'));
  } catch {
    return varsayilan;
  }
}

// Deneme ve kapı kayıtları (inceleme gibi diğer türler sayılmaz). oturumlar: MDK'nın kendi koşularındaki Claude oturumları.
function metrikKayitlari(kok) {
  const yol = join(kok, 'metrikler.jsonl');
  const kayitlar = [];
  const oturumlar = new Set();
  if (!existsSync(yol)) return { kayitlar, oturumlar: [] };
  for (const satir of readFileSync(yol, 'utf8').split('\n')) {
    if (!satir.trim()) continue;
    let v;
    try {
      v = JSON.parse(satir);
    } catch {
      continue;
    }
    if (!v || typeof v !== 'object') continue;
    if (typeof v.oturum === 'string') oturumlar.add(v.oturum);
    if (v.tur != null && v.tur !== 'kapi') continue;
    kayitlar.push({
      ms: milisaniye(v.ts),
      adim: v.adim == null || !Number.isFinite(Number(v.adim)) ? null : Number(v.adim),
      yurutucu: v.yurutucu || 'bilinmiyor',
      model: v.model || 'bilinmiyor',
      token: Number.isFinite(v.token) ? v.token : null,
      maliyet: Number.isFinite(v.maliyet) ? v.maliyet : 0,
      apiEsdeger: Number.isFinite(v.api_esdeger) ? v.api_esdeger : null,
    });
  }
  return { kayitlar, oturumlar: [...oturumlar] };
}

// git log (eskiden yeniye): { ts (ms), konu }
function commitler(kok) {
  const r = spawnSync('git', ['log', '--reverse', '--format=%at%x09%s'], { cwd: kok, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) return [];
  const cikti = [];
  for (const satir of r.stdout.split('\n')) {
    const i = satir.indexOf('\t');
    if (i < 0) continue;
    const ts = Number(satir.slice(0, i)) * 1000;
    if (Number.isFinite(ts)) cikti.push({ ts, konu: satir.slice(i + 1) });
  }
  return cikti;
}

// PLAN.md: story → Epic, başlık, bitti. PLAN yoksa ya da okunamazsa boş.
function planBilgisi(kok) {
  const storyEpic = {};
  const baslik = {};
  const bitti = {};
  let metin;
  try {
    metin = tumPlanMetni(kok);
  } catch {
    return { storyEpic, baslik, bitti };
  }
  for (const k of parse(metin).kategoriler) {
    for (const a of k.adimlar) {
      if (k.no != null) storyEpic[a.no] = k.no;
      baslik[a.no] = a.baslik;
      bitti[a.no] = a.bitti === true;
    }
  }
  return { storyEpic, baslik, bitti };
}

// Go paydası: opencode veritabanındaki tüm oturumların, oturum başlangıç gününe göre dönem toplamı
function opencodeDonemToplami(bas, bit) {
  const yol = opencodeDb();
  if (!existsSync(yol)) return 0;
  let db;
  try {
    db = new DatabaseSync(yol, { readOnly: true });
    const satirlar = db.prepare(`SELECT time_created, ${OPENCODE_TOKEN_ALANLARI.join(', ')} FROM session`).all();
    let toplam = 0;
    for (const s of satirlar) {
      const t = milisaniye(s.time_created);
      if (t == null || !doneminde(yerelGun(new Date(t)), bas, bit)) continue;
      for (const k of OPENCODE_TOKEN_ALANLARI) toplam += Number(s[k] ?? 0) || 0;
    }
    return toplam;
  } catch {
    return 0;
  } finally {
    try {
      db?.close();
    } catch {
      /* kapatma hatası yok sayılır */
    }
  }
}

function rapor(args, kokYolu = KOK) {
  const kok = resolve(kokYolu);
  let kokGercek = kok;
  try {
    kokGercek = realpathSync(kok);
  } catch {
    /* gerçek yol alınamazsa mutlak yol kullanılır */
  }
  const fiyat = oku(join(kok, 'fiyat.json'), {});
  const abonelikListesi = Array.isArray(fiyat.abonelikler) ? fiyat.abonelikler : [];
  const plan = planBilgisi(kok);
  const epicOf = (no) => (no != null && plan.storyEpic[no] != null ? String(plan.storyEpic[no]) : null);
  const { kayitlar: tumKayitlar, oturumlar } = metrikKayitlari(kok);

  const [yil, ayNo] = args.ay.split('-').map(Number);
  const ayBas = new Date(yil, ayNo - 1, 1);
  const sonrakiAy = new Date(yil, ayNo, 1);
  const ayIci = (ms) => ms != null && ms >= ayBas.getTime() && ms < sonrakiAy.getTime();
  const ayinSonGunu = new Date(yil, ayNo, 0);
  // Dönem referansı: min(bugün, ayın son günü); geçmiş ay için son gün, gelecek ay için ayın ilk günü
  let referans = new Date() < ayinSonGunu ? new Date() : ayinSonGunu;
  if (referans < ayBas) referans = ayBas;

  const ayKayitlari = tumKayitlar.filter((r) => ayIci(r.ms));
  const pencere = storyPencereleri(commitler(kok), plan.storyEpic);
  const claudeAy = claudeKayitlari(kokGercek).filter((r) => ayIci(r.ts));
  const bag = bagla(claudeAy, pencere, oturumlar);

  // Abonelikler: dönem, MDK token'ı, payda (kaynak dönem toplamı ile MDK token'ının büyüğü), pay
  const oranlar = new Map(); // abonelik adı → USD ya da birim/token: ücret ÷ payda
  let claudeTumu = null;
  const abonelikler = abonelikListesi.map((a) => {
    const d = donem(a, referans) ?? { bas: yerelGun(ayBas), bit: yerelGun(ayinSonGunu) };
    const token = tumKayitlar
      .filter((r) => r.ms != null && r.token != null && doneminde(yerelGun(new Date(r.ms)), d.bas, d.bit) && abonelikBul(fiyat, r.model)?.ad === a.ad)
      .reduce((t, r) => t + r.token, 0);
    let kaynak = 0;
    if ((a.kapsar ?? []).some((k) => k.startsWith('claude'))) {
      claudeTumu ??= claudeKayitlari(null);
      kaynak = claudeTumu
        .filter((r) => r.ts != null && doneminde(yerelGun(new Date(r.ts)), d.bas, d.bit) && abonelikBul(fiyat, r.model)?.ad === a.ad)
        .reduce((t, r) => t + r.toplam, 0);
    } else if ((a.kapsar ?? []).some((k) => k.startsWith('opencode-go'))) {
      kaynak = opencodeDonemToplami(d.bas, d.bit);
    }
    const toplam = Math.max(kaynak, token);
    let pay = null;
    let payNot = null;
    if (a.ucret == null) payNot = 'ücret girilmedi';
    else if (toplam > 0) pay = (a.ucret * token) / toplam;
    else payNot = 'dönem toplamı yok';
    oranlar.set(a.ad, a.ucret != null && toplam > 0 ? a.ucret / toplam : null);
    const kotaYuzde = a.kota != null && a.kotaBirimi != null && a.kota > 0 ? (token * 100) / a.kota : null;
    return { ad: a.ad, ucret: a.ucret ?? null, paraBirimi: a.paraBirimi ?? null, donem: d, token, toplam, pay, payNot, kotaYuzde };
  });
  const oranFor = (model) => {
    const a = abonelikBul(fiyat, model);
    return a ? oranlar.get(a.ad) ?? null : null;
  };

  // Story başına toplamlar (MDK kayıtları + pencereyle bağlanan Claude)
  const hikaye = new Map();
  const kaydet = (no) => {
    if (!hikaye.has(no)) {
      hikaye.set(no, { kayit: 0, token: 0, tokenVar: false, maliyet: 0, apiEsdeger: 0, apiVar: false, pay: 0, payVar: false, claudeAna: 0, claudeAltajan: 0, claudePay: 0, claudePayVar: false });
    }
    return hikaye.get(no);
  };
  const gun = {};
  const yurutuculer = {};
  for (const r of ayKayitlari) {
    const g = (gun[yerelGun(new Date(r.ms))] ??= { token: 0, kayit: 0 });
    const y = (yurutuculer[`${r.yurutucu} ${r.model}`] ??= { token: 0, kayit: 0 });
    g.kayit += 1;
    y.kayit += 1;
    if (r.token != null) {
      g.token += r.token;
      y.token += r.token;
    }
    if (r.adim == null) continue;
    const h = kaydet(r.adim);
    h.kayit += 1;
    h.maliyet += r.maliyet;
    if (r.token != null) {
      h.token += r.token;
      h.tokenVar = true;
      const oran = oranFor(r.model);
      if (oran != null) {
        h.pay += oran * r.token;
        h.payVar = true;
      }
    }
    if (r.apiEsdeger != null) {
      h.apiEsdeger += r.apiEsdeger;
      h.apiVar = true;
    }
  }
  for (const [no, c] of Object.entries(bag.story)) {
    const h = kaydet(Number(no));
    h.claudeAna += c.ana;
    h.claudeAltajan += c.altajan;
    for (const [model, t] of Object.entries(c.modeller)) {
      const oran = oranFor(model);
      if (oran != null) {
        h.claudePay += oran * t;
        h.claudePayVar = true;
      }
    }
  }

  const epicler = {};
  const epicEkle = (e) => (epicler[e] ??= { token: 0, planlama: 0, story: 0 });
  const storyler = {};
  for (const no of [...hikaye.keys()].sort((x, y) => x - y)) {
    const h = hikaye.get(no);
    const epic = epicOf(no);
    if (args.epic != null && epic !== args.epic) continue;
    const claudeToplam = h.claudeAna + h.claudeAltajan;
    if (h.kayit === 0 && claudeToplam === 0) continue;
    storyler[no] = {
      epic,
      baslik: plan.baslik[no] ?? null,
      bitti: plan.bitti[no] === true,
      kayit: h.kayit,
      token: h.tokenVar ? h.token : null,
      maliyet: h.maliyet,
      apiEsdeger: h.apiVar ? h.apiEsdeger : null,
      claude: { ana: h.claudeAna, altajan: h.claudeAltajan, yaklasik: true },
      pay: h.payVar || h.claudePayVar ? h.pay + h.claudePay : null,
    };
    if (epic != null) {
      const e = epicEkle(epic);
      e.story += 1;
      e.token += (h.tokenVar ? h.token : 0) + claudeToplam;
    }
  }
  for (const [epic, c] of Object.entries(bag.planlama)) {
    if (args.epic != null && epic !== args.epic) continue;
    const e = epicEkle(epic);
    const t = c.ana + c.altajan;
    e.planlama += t;
    e.token += t;
  }

  const bitenler = Object.values(storyler).filter((s) => s.bitti);
  const toplamlar = (f) => bitenler.reduce((t, s) => t + f(s), 0);
  const n = bitenler.length;
  const ortalama = {
    story: n,
    token: n ? toplamlar((s) => (s.token ?? 0) + s.claude.ana + s.claude.altajan) / n : null,
    apiEsdeger: n ? toplamlar((s) => s.apiEsdeger ?? 0) / n : null,
  };

  const bilinmeyen = {
    kayit: ayKayitlari.filter((r) => r.token == null && (args.epic == null || epicOf(r.adim) === args.epic)).length,
    claude: args.epic == null ? { ana: bag.bilinmeyen.ana, altajan: bag.bilinmeyen.altajan, yaklasik: true } : { ana: 0, altajan: 0, yaklasik: true },
  };

  const sirali = (nesne) => Object.fromEntries(Object.keys(nesne).sort().map((k) => [k, nesne[k]]));
  return { ay: args.ay, epic: args.epic, abonelikler, gun: sirali(gun), epicler: sirali(epicler), storyler, yurutuculer: sirali(yurutuculer), ortalama, bilinmeyen };
}

function metinYaz(r, args) {
  const sayi = (x) => (x == null ? '-' : Math.round(x).toLocaleString('tr-TR'));
  const usd = (x) => (x == null ? '-' : x.toFixed(4));
  const s = [];
  s.push(`MDK maliyet raporu · ${r.ay}${args.epic != null ? ` · Epic ${args.epic}` : ''}`);
  s.push("Claude tutarları pencereyle bağlanır: yaklaşık (~).");
  s.push('');
  s.push('ABONELİKLER');
  if (!r.abonelikler.length) s.push("  (fiyat.json'da abonelik yok)");
  for (const a of r.abonelikler) {
    const pay = a.pay == null ? a.payNot ?? '-' : `${usd(a.pay)} ${a.paraBirimi ?? ''}`.trim();
    const kota = a.kotaYuzde == null ? '' : ` · kota %${a.kotaYuzde.toFixed(1)}`;
    s.push(`  ${a.ad} · ${a.donem.bas}–${a.donem.bit} · ücret ${a.ucret ?? '-'} · kullanılan ${sayi(a.token)} token · payda ${sayi(a.toplam)} · pay ${pay}${kota}`);
  }
  s.push('');
  s.push('GÜN');
  if (!Object.keys(r.gun).length) s.push('  (kayıt yok)');
  for (const [g, v] of Object.entries(r.gun)) s.push(`  ${g} · ${sayi(v.token)} token · ${v.kayit} kayıt`);
  s.push('');
  s.push('EPIC');
  if (!Object.keys(r.epicler).length) s.push('  (kayıt yok)');
  for (const [e, v] of Object.entries(r.epicler)) s.push(`  Epic ${e} · ${sayi(v.token)} token · planlama ~${sayi(v.planlama)} · ${v.story} story`);
  s.push('');
  s.push('STORY');
  if (!Object.keys(r.storyler).length) s.push('  (kayıt yok)');
  for (const [no, v] of Object.entries(r.storyler)) {
    const claude = v.claude.ana + v.claude.altajan;
    s.push(`  #${no} ${v.epic != null ? `Epic ${v.epic}` : '-'} ${v.bitti ? '✓' : '·'} ${v.baslik ?? ''} · ${sayi(v.token)} token · ${v.kayit} kayıt · claude ~${sayi(claude)} · maliyet ${usd(v.maliyet)} · pay ${v.pay == null ? '-' : usd(v.pay)}`);
  }
  s.push('');
  s.push('YÜRÜTÜCÜ / MODEL');
  if (!Object.keys(r.yurutuculer).length) s.push('  (kayıt yok)');
  for (const [k, v] of Object.entries(r.yurutuculer)) s.push(`  ${k} · ${sayi(v.token)} token · ${v.kayit} kayıt`);
  s.push('');
  s.push('ORTALAMA');
  if (r.ortalama.story === 0) s.push('  biten story yok');
  else s.push(`  biten story ${r.ortalama.story} · token/story ${sayi(r.ortalama.token)} · API eşdeğeri/story ${usd(r.ortalama.apiEsdeger)} (yalnız MDK kayıtları)`);
  s.push('');
  s.push('BİLİNMEYEN');
  s.push(`  token'sız kayıt: ${r.bilinmeyen.kayit} · pencere dışı Claude: ana ~${sayi(r.bilinmeyen.claude.ana)} · altajan ~${sayi(r.bilinmeyen.claude.altajan)}`);
  return s.join('\n');
}

// Ham metrik satırları: verim kipi ay/Epic süzgeci kullanmaz, bütün kayıtları gruplar.
function hamMetrikler(kok) {
  const yol = join(kok, 'metrikler.jsonl');
  if (!existsSync(yol)) return [];
  const satirlar = [];
  for (const satir of readFileSync(yol, 'utf8').split('\n')) {
    if (!satir.trim()) continue;
    try {
      const v = JSON.parse(satir);
      if (v && typeof v === 'object') satirlar.push(v);
    } catch {
      /* bozuk satır atlanır */
    }
  }
  return satirlar;
}

const sayiDeger = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// Verim: metrik satırlarını denetim|ozdenetim|rehber grubuna ayırır; alanları olmayanlar "önce".
function verimRaporu(args, kokYolu = KOK) {
  const kok = resolve(kokYolu);
  let satirlar = hamMetrikler(kok);
  if (args.gun != null) {
    const sinir = Date.now() - args.gun * 86400000;
    satirlar = satirlar.filter((v) => {
      const ms = milisaniye(v.ts);
      return ms != null && ms >= sinir;
    });
  }
  const gruplar = new Map();
  for (const v of satirlar) {
    const alanli = v.denetim != null && v.ozdenetim != null && v.rehber != null;
    const ad = alanli ? `${sayiDeger(v.denetim)}|${sayiDeger(v.ozdenetim)}|${sayiDeger(v.rehber)}` : 'önce';
    const g = gruplar.get(ad) ?? { satirlar: [] };
    g.satirlar.push(v);
    gruplar.set(ad, g);
  }
  const liste = [...gruplar].map(([grup, { satirlar: ss }]) => {
    const deneme = ss.length;
    const kabul = ss.filter((v) => v.gecti === true).length;
    const ilk = ss.filter((v) => Number(v.deneme) === 1);
    const ilkKabul = ilk.filter((v) => v.gecti === true).length;
    const tokenlar = ss.map((v) => sayiDeger(v.token)).filter((x) => x != null);
    const maliyet = ss.reduce((t, v) => t + (sayiDeger(v.maliyet) ?? 0), 0);
    const sure = ss.reduce((t, v) => t + (sayiDeger(v.sure_sn) ?? 0), 0);

    // kapı başına maliyet: gruptaki bütün kapı denemeleri (hiç geçmeyen kapılar da dahil) paya girer;
    // payda yalnız en az bir kez geçen farklı adımlardır. `okunan_dosya` artık koşul değildir.
    const kapilar = new Map();
    for (const v of ss) {
      if (v.tur !== 'kapi' || v.adim == null) continue;
      const a = kapilar.get(v.adim) ?? [];
      a.push(v);
      kapilar.set(v.adim, a);
    }
    let kapiMaliyet = 0;
    let kapiSayisi = 0;
    for (const denemeler of kapilar.values()) {
      kapiMaliyet += denemeler.reduce((t, v) => t + (sayiDeger(v.maliyet) ?? 0), 0);
      if (denemeler.some((v) => v.gecti === true)) kapiSayisi++;
    }

    // story başına maliyet: geçen kodu olan story'lerin bütün satırları (kapı + kod + eskale)
    const storyler = new Map();
    for (const v of ss) {
      if (v.adim == null) continue;
      const a = storyler.get(v.adim) ?? [];
      a.push(v);
      storyler.set(v.adim, a);
    }
    let storyMaliyet = 0;
    let storySayisi = 0;
    for (const rows of storyler.values()) {
      if (!rows.some((v) => v.tur !== 'kapi' && v.gecti === true)) continue;
      storySayisi++;
      storyMaliyet += rows.reduce((t, v) => t + (sayiDeger(v.maliyet) ?? 0), 0);
    }

    return {
      grup,
      deneme,
      kabulOrani: deneme ? kabul / deneme : null,
      ilkKabulOrani: ilk.length ? ilkKabul / ilk.length : null,
      ortalamaToken: tokenlar.length ? tokenlar.reduce((a, b) => a + b, 0) / tokenlar.length : null,
      maliyet,
      sure,
      kapiBasiMaliyet: kapiSayisi ? kapiMaliyet / kapiSayisi : null,
      storyBasiMaliyet: storySayisi ? storyMaliyet / storySayisi : null,
    };
  });
  return { verim: { gruplar: liste } };
}

function verimMetni(r) {
  const yuzde = (x) => (x == null ? '-' : `%${(x * 100).toFixed(0)}`);
  const sayi = (x) => (x == null ? '-' : Math.round(x).toLocaleString('tr-TR'));
  const usd = (x) => (x == null ? '-' : x.toFixed(4));
  const s = [];
  s.push('MDK maliyet raporu · verim');
  s.push("maliyet, opencode liste fiyatı tahminidir; Go aboneliği fiyat.json'dan ayrı gelir.");
  s.push('');
  s.push('GRUP · deneme · kabul · ilk kabul · ort. token · maliyet · süre · kapı başına · story başına');
  if (!r.verim.gruplar.length) s.push('  (kayıt yok)');
  for (const g of r.verim.gruplar)
    s.push(`  ${g.grup} · ${g.deneme} · ${yuzde(g.kabulOrani)} · ${yuzde(g.ilkKabulOrani)} · ${sayi(g.ortalamaToken)} · ${usd(g.maliyet)} · ${sayi(g.sure)} sn · ${usd(g.kapiBasiMaliyet)} · ${usd(g.storyBasiMaliyet)}`);
  return s.join('\n');
}

function calistir(argv) {
  let args;
  try {
    args = argumanlar(argv);
  } catch (e) {
    process.stderr.write(`${e.message}\n`);
    return 2;
  }
  let r;
  try {
    r = args.verim ? verimRaporu(args) : rapor(args);
  } catch (e) {
    process.stderr.write(`rapor üretilemedi: ${e.message}\n`);
    return 4;
  }
  const metin = args.verim ? verimMetni(r) : metinYaz(r, args);
  process.stdout.write(args.json ? `${JSON.stringify({ ...r }, null, 2)}\n` : `${metin}\n`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exitCode = calistir(process.argv.slice(2));
}
