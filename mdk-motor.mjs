import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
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

  if (!sonuc.yeni && yollar.length === 1) return sonuc;
  if (!existsSync(join(kok, '.git'))) return sonuc;

  git(kok, 'add', '--', ...yollar);
  if (!sahne) {
    const baslik = mesaj || `motor: ${olay.tur} ${olay.varlik}`;
    git(kok, 'commit', '-qm', baslik, '--', ...yollar);
  }
  return sonuc;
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
    for (let i = 0; i < turler.length; i++) {
      const tur = turler[i];
      const olay = { tur, varlik: 'story', veri: { no: n }, aktor: 'kod', anahtar: `${tur}:${n}:${randomUUID()}` };
      await uygula(kok, olay, i === turler.length - 1 ? secenek : { sahne: true });
    }
    return { ok: true };
  } catch (h) {
    if (!vardi) rmSync(gunluk, { force: true });
    return { hata: h?.message || String(h) };
  }
}

async function calistir(argv) {
  const [komut, arg] = argv;
  const kok = process.cwd();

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
