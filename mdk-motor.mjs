import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { parse, epicDurum } from './panel/plan.mjs';
import { tumPlanMetni } from './mdk-arsiv.mjs';
import { olayEkle, olaylariOku } from './mdk-olay.mjs';
import { indirge, gecisDenetle } from './mdk-fsm.mjs';
import { izdusumUygula } from './mdk-izdusum.mjs';

const GUNLUK = join('.mdk', 'olaylar.jsonl');

const sayi = (x) => {
  if (x === null || x === undefined || x === '') return null;
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

const git = (kok, ...args) => spawnSync('git', args, { cwd: kok, encoding: 'utf8' });

function panoOku(kok) {
  try {
    const veri = JSON.parse(readFileSync(join(kok, 'yapilacaklar.json'), 'utf8'));
    return Array.isArray(veri) ? veri : [];
  } catch {
    return [];
  }
}

export async function ilklendir(kok) {
  let metin = '';
  try { metin = tumPlanMetni(kok); } catch { metin = ''; } // PLAN.md'siz kök (yalnız pano)
  const plan = parse(metin);
  const pano = panoOku(kok);
  const olaylar = [];

  for (const kategori of plan.kategoriler) {
    // Numarasız bölümün (ör. "## K") story'leri de göç eder (epic: null): [x] yalnız izdüşümle yazıldığından
    const no = sayi(kategori.no);
    const storyler = kategori.adimlar.map((a) => a.no).filter((n) => Number.isFinite(n));
    if (no !== null) {
      const panoKaydi = pano.find((x) => sayi(x.epic) === no);
      olaylar.push({
        tur: 'epic_acildi',
        varlik: 'epic',
        veri: { no, storyler, pano: panoKaydi ? sayi(panoKaydi.id) : null },
        aktor: 'goc',
        anahtar: `goc:epic:${no}`,
      });

      // Epic'in PLAN'daki durumu: tasarım ya da geliştirme ise olayla taşınır
      const ic = epicDurum(kategori);
      if (ic === 'tasarim') {
        olaylar.push({ tur: 'karar_verildi', varlik: 'epic', veri: { no }, aktor: 'goc', anahtar: `goc:karar:${no}` });
      } else if (ic === 'gelistirme' && storyler.length > 0) {
        olaylar.push({ tur: 'gelistirmeye_gecildi', varlik: 'epic', veri: { no }, aktor: 'goc', anahtar: `goc:gelistirme:${no}` });
      }
    }

    for (const adim of kategori.adimlar) {
      const sn = sayi(adim.no);
      if (sn === null) continue;
      olaylar.push({
        tur: 'story_acildi',
        varlik: 'story',
        veri: { no: sn, epic: no, bitti: Boolean(adim.bitti) },
        aktor: 'goc',
        anahtar: `goc:story:${sn}`,
      });
      // Biten story'ler başlayıp geçti olarak taşınır (bekliyor → kosuyor → gecti)
      if (adim.bitti) {
        olaylar.push({ tur: 'story_basladi', varlik: 'story', veri: { no: sn }, aktor: 'goc', anahtar: `goc:story-basladi:${sn}` });
        olaylar.push({ tur: 'story_gecti', varlik: 'story', veri: { no: sn }, aktor: 'goc', anahtar: `goc:story-gecti:${sn}` });
      }
    }
  }

  for (const madde of pano) {
    const id = sayi(madde.id);
    if (id === null) continue;
    olaylar.push({
      tur: 'pano_eklendi',
      varlik: 'pano',
      veri: { id, epic: sayi(madde.epic), durum: madde.durum ?? 'bekliyor', baslik: madde.baslik ?? '' },
      aktor: 'goc',
      anahtar: `goc:pano:${id}`,
    });
  }

  let eklenen = 0;
  for (const olay of olaylar) {
    const sonuc = await olayEkle(kok, olay);
    if (sonuc.yeni) eklenen += 1;
  }
  return eklenen;
}

// ekYollar: olayla birlikte commit'e girecek çağıran dosyaları (PLAN.md, epic/<no>); var olmalı.
export async function uygula(kok, olay, { mesaj, sahne, ekYollar = [] } = {}) {
  const durum = indirge(olaylariOku(kok).olaylar);
  const denetim = gecisDenetle(durum, olay);
  if (!denetim.ok) throw new Error(denetim.neden || 'geçersiz geçiş');

  const sonuc = await olayEkle(kok, olay);
  const guncel = indirge(olaylariOku(kok).olaylar);
  // ek yol diskte yoksa yalnız git'te izleniyorsa (silme) eklenir; aksi hâlde `git add` tümden düşerdi
  const izlenen = (y) => existsSync(join(kok, y)) || (existsSync(join(kok, '.git')) && git(kok, 'ls-files', '--', y).stdout.trim() !== '');
  const yollar = [...new Set([GUNLUK, ...(await izdusumUygula(kok, guncel)), ...ekYollar.filter(izlenen)])];
  // Epic sonu (341): bu olayla tamamlanan Epic'in sadelik raporu aynı commit'e girer
  const son = sonuc.yeni ? await epicSonuIsle(kok, durum, guncel, olay) : { raporlar: [], yollar: [], inceleme: [] };
  for (const y of son.yollar) if (!yollar.includes(y)) yollar.push(y);
  const donus = { ...sonuc, raporlar: son.raporlar, yollar };

  if (!sonuc.yeni && yollar.length === 1) return donus;
  if (!existsSync(join(kok, '.git'))) return donus;

  git(kok, 'add', '--', ...yollar);
  if (!sahne) {
    const baslik = mesaj || `motor: ${olay.tur} ${olay.varlik}`;
    git(kok, 'commit', '-qm', baslik, '--', ...yollar);
  }
  // inceleme commit'ten sonra arka planda başlar (sahnede çağıran commit'ini atınca "adım N:" commit'ini bekler)
  for (const [e, n] of son.inceleme) incelemeBaslat(kok, e, n);
  return donus;
}

// Bu olayla 'tamamlandi'ya geçen Epic'ler: sadelik raporu (mdk-sadelik epicSonu) ve inceleme isteği.
async function epicSonuIsle(kok, once, sonra, olay) {
  const sonuc = { raporlar: [], yollar: [], inceleme: [] };
  const epicler = Object.values(sonra?.epicler || {}).filter((e) => e?.durum === 'tamamlandi' && once?.epicler?.[e.no]?.durum !== 'tamamlandi');
  if (!epicler.length) return sonuc;
  let plan = '';
  try { plan = readFileSync(join(kok, 'PLAN.md'), 'utf8'); } catch {}
  const incele = process.env.MDK_INCELE_OTO !== '0' && /^Görev inceleme:\s*\S/m.test(plan.split(/^##\s/m)[0] || '');
  for (const e of epicler) {
    const olayNo = sayi(olay?.veri?.no);
    const n = olay?.varlik === 'story' && (e.storyler || []).includes(olayNo) ? olayNo : Math.max(...(e.storyler || [0]));
    if (existsSync(join(kok, '.git')) && existsSync(join(kok, 'epic', String(e.no), 'is.md'))) {
      try {
        const { epicSonu } = await import('./mdk-sadelik.mjs');
        const r = epicSonu({ kok, planMetni: plan, n });
        if (r) { sonuc.raporlar.push(r); sonuc.yollar.push(`epic/${e.no}/is.md`); }
      } catch (h) { sonuc.raporlar.push(`UYARI: sadelik raporu yazılamadı: ${h?.message || h}`); }
    }
    if (incele && n > 0) sonuc.inceleme.push([e.no, n]);
  }
  return sonuc;
}

// `node mdk-motor.mjs inceleme <epic> <story>` ayrık süreçte; çıktı .mdk-log/inceleme-<epic>.log
function incelemeBaslat(kok, epicNo, storyNo) {
  try {
    const d = join(kok, '.mdk-log');
    mkdirSync(d, { recursive: true });
    if (!existsSync(join(d, '.gitignore'))) writeFileSync(join(d, '.gitignore'), '*\n');
    const fd = openSync(join(d, `inceleme-${epicNo}.log`), 'a');
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), 'inceleme', String(epicNo), String(storyNo)], { cwd: kok, detached: true, stdio: ['ignore', fd, fd], env: process.env });
    closeSync(fd);
    c.on('error', () => {});
    c.unref();
  } catch {}
}

// İnceleme süreci: story'nin "adım N:" commit'ini bekler (en çok MDK_INCELE_BEKLE sn), mdk-incele'yi koşar,
// "UYUM: N" sonucunu inceleme_sonuclandi olayıyla kendi commit'inde yazar.
async function incelemeKos(kok, epicNo, storyNo) {
  const bitis = Date.now() + Number(process.env.MDK_INCELE_BEKLE || 600) * 1000;
  while (Date.now() < bitis && !git(kok, 'log', '-1', '--format=%H', '--grep', `^adım ${storyNo}: `).stdout.trim()) await new Promise((r) => setTimeout(r, 500));
  const betik = process.env.MDK_INCELE_BETIGI || join(dirname(fileURLToPath(import.meta.url)), 'mdk-incele.mjs');
  const r = spawnSync(process.execPath, [betik, String(storyNo)], { cwd: kok, encoding: 'utf8', timeout: Number(process.env.MDK_INCELE_TAVAN || 1200) * 1000 });
  process.stdout.write(r.stdout || '');
  const m = String(r.stdout || '').match(/UYUM:\s*(\d+)/);
  const uyum = m ? Number(m[1]) : null;
  const olay = { tur: 'inceleme_sonuclandi', varlik: 'epic', veri: { no: Number(epicNo), story: Number(storyNo), uyum }, aktor: 'yz', anahtar: `inceleme_sonuclandi:${epicNo}:${randomUUID()}` };
  await uygula(kok, olay, { mesaj: `epic ${epicNo}: inceleme (story ${storyNo}, uyum ${uyum ?? '?'})` });
  return uyum === null ? 1 : 0;
}

// Komut yazıcısı (panel, CLI): göç → geçiş denetimi → `yaz()` (dosyaları yazar) → olay + izdüşüm + tek commit.
// Reddedilirse hiçbir dosya ve günlük değişmez (göçün eklediği de geri alınır): { ok: false, neden }.
export async function yazVeUygula(kok, olay, { mesaj, ekYollar = [], yaz } = {}) {
  const gunluk = join(kok, GUNLUK);
  const onceki = existsSync(gunluk) ? readFileSync(gunluk) : null;
  const geriAl = () => {
    if (onceki === null) rmSync(gunluk, { force: true });
    else writeFileSync(gunluk, onceki);
  };
  await ilklendir(kok);
  const denetim = gecisDenetle(indirge(olaylariOku(kok).olaylar), olay);
  if (!denetim.ok) { geriAl(); return { ok: false, neden: denetim.neden }; }
  if (yaz) await yaz();
  await uygula(kok, olay, { mesaj, ekYollar });
  return { ok: true };
}

// Koşturucu sonucu (mdk-adim, mdk-rol, mdk-isci…): story'nin olaylarını sırayla yazar; sonuncusu `secenek`le
// (sahne/mesaj), öncekiler yalnız sahnelenir. Günlük yoksa önce göç. Story motor durumunda yoksa (numaralı Epic
// dışında) hiçbir şey yazılmaz ve göçün açtığı günlük de geri alınır. Hata fırlatmaz: { ok } | { atlandi } | { hata }.
export async function storySonucu(kok, no, turler, secenek = {}) {
  const gunluk = join(kok, GUNLUK);
  const vardi = existsSync(gunluk);
  try {
    await ilklendir(kok);
    const n = sayi(no);
    const d = indirge(olaylariOku(kok).olaylar);
    if (n === null || !d.storyler[n]) {
      if (!vardi) rmSync(gunluk, { force: true });
      return { atlandi: true };
    }
    const raporlar = [];
    const sahnelenen = []; // önceki olayların izdüşüm yolları (ör. arşiv) son commit'e de girsin
    for (let i = 0; i < turler.length; i++) {
      const tur = turler[i];
      const olay = { tur, varlik: 'story', veri: { no: n }, aktor: 'kod', anahtar: `${tur}:${n}:${randomUUID()}` };
      const sonOlay = i === turler.length - 1;
      const r = await uygula(kok, olay, sonOlay ? { ...secenek, ekYollar: [...(secenek.ekYollar || []), ...sahnelenen] } : { sahne: true });
      raporlar.push(...(r?.raporlar || []));
      sahnelenen.push(...(r?.yollar || []));
    }
    return { ok: true, raporlar };
  } catch (h) {
    if (!vardi) rmSync(gunluk, { force: true });
    return { hata: h?.message || String(h) };
  }
}

async function calistir(argv) {
  const [komut, arg] = argv;
  const kok = process.cwd();

  if (komut === 'inceleme') {
    const [, e, n] = argv;
    if (!sayi(e) || !sayi(n)) { process.stderr.write('kullanım: node mdk-motor.mjs inceleme <epic> <story>\n'); return 2; }
    try { return await incelemeKos(kok, e, n); } catch (h) { process.stderr.write(`${h?.message || h}\n`); return 1; }
  }

  if (komut === 'ilklendir') {
    try {
      const eklenen = await ilklendir(kok);
      process.stdout.write(`göç: ${eklenen} yeni olay\n`);
      return 0;
    } catch (e) {
      process.stderr.write(`${e.message}\n`);
      return 1;
    }
  }

  if (komut === 'uygula') {
    let olay;
    try {
      olay = JSON.parse(arg);
    } catch {
      process.stderr.write('geçersiz olay JSON\n');
      return 2;
    }
    try {
      await uygula(kok, olay);
      return 0;
    } catch (e) {
      process.stderr.write(`${e.message}\n`);
      return 1;
    }
  }

  if (komut === 'durum') {
    process.stdout.write(`${JSON.stringify(indirge(olaylariOku(kok).olaylar), null, 2)}\n`);
    return 0;
  }

  process.stderr.write('kullanım: node mdk-motor.mjs ilklendir|uygula <json>|durum\n');
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exitCode = await calistir(process.argv.slice(2));
}
