// Bekçi: izdüşüm kayması, değişmez ihlali, sahipsiz koşu ve YZ payı tek komutta.
// Kullanım: node mdk-bekci.mjs [--duzelt] [--json]
// Çıkış 0 temiz, 1 bulgu. --duzelt izdüşüm motorunu uygular ve tek commit atar.
import { standartDenetle } from './mdk-standart.mjs';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { planFarki, planUret } from './mdk-izdusum.mjs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { parse, epicDurum } from './panel/plan.mjs';
import { ARSIV } from './mdk-arsiv.mjs';
import { olaylariOku } from './mdk-olay.mjs';
import { indirge } from './mdk-fsm.mjs';

const sayi = (x) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

const kayitlar = (m) => (Array.isArray(m) ? m : Object.values(m || {}));

// Pano dosyasındaki durumu olaylardan türetilen beklenen durumla karşılaştırır.
function panoFarklari(kok, durum) {
  const yol = join(kok, 'yapilacaklar.json');
  if (!existsSync(yol)) return [];

  let liste;
  try {
    liste = JSON.parse(readFileSync(yol, 'utf8'));
  } catch {
    return ['fark: yapilacaklar.json okunamadı'];
  }
  if (!Array.isArray(liste)) return [];

  const beklenen = new Map();
  for (const pano of kayitlar(durum?.pano)) {
    const id = sayi(pano?.id);
    if (id !== null && pano?.durum) beklenen.set(id, pano.durum);
  }
  for (const epic of kayitlar(durum?.epicler)) {
    const id = sayi(epic?.pano);
    if (id !== null && (epic.durum === 'tamamlandi' || epic.durum === 'arsiv')) beklenen.set(id, 'bitti');
  }

  const farklar = [];
  for (const madde of liste) {
    const id = sayi(madde?.id);
    if (id === null) continue;
    const hedef = beklenen.get(id);
    if (hedef && madde.durum !== hedef) farklar.push(`fark: pano ${id} ${madde.durum} → ${hedef}`);
  }
  return farklar;
}

// PLAN.md commit edilmemiş değişiklik taşıyor mu?
function planKirli(kok) {
  if (!existsSync(join(kok, 'PLAN.md'))) return [];
  const r = spawnSync('git', ['status', '--porcelain', '--', 'PLAN.md'], { cwd: kok, encoding: 'utf8' });
  if (r.status !== 0 || !(r.stdout || '').trim()) return [];
  return ['fark: PLAN.md commit edilmemiş değişiklik var (git durumu kirli)'];
}

// PLAN.md olaylardaki bloklardan farklıysa (342): elle düzenleme
function planElle(kok, durum) {
  if (!durum?.plan?.sira || !existsSync(join(kok, 'PLAN.md'))) return [];
  const f = planFarki(readFileSync(join(kok, 'PLAN.md'), 'utf8'), durum);
  if (!f) return [];
  const cozum = '(olaylardaki hâle dön: node mdk-bekci.mjs --duzelt; düzenlemeyi kabul et: node mdk-motor.mjs plan-al)';
  return [...f.bloklar.map((k) => `fark: elle düzenleme: PLAN.md ${k} ${cozum}`), ...(f.sira && !f.bloklar.length ? [`fark: elle düzenleme: PLAN.md blok sırası ${cozum}`] : [])];
}

// "gelistirme" durumunda story'si olmayan Epic'ler değişmez ihlalidir.
function storysuzEpicler(kok) {
  const yol = join(kok, 'PLAN.md');
  if (!existsSync(yol)) return [];

  let parsed;
  try {
    parsed = parse(readFileSync(yol, 'utf8'));
  } catch {
    return [];
  }

  const ihlaller = [];
  for (const kat of parsed.kategoriler) {
    const adimlar = Array.isArray(kat.adimlar) ? kat.adimlar : [];
    if (epicDurum(kat) === 'gelistirme' && adimlar.length === 0) {
      ihlaller.push(`değişmez ihlali: ${kat.ad} — gelistirme durumunda story yok`);
    }
  }
  return ihlaller;
}

// PLAN.md ile arşivde aynı numaralı story'ler çakışır.
function cakismalar(kok) {
  const dosyalar = ['PLAN.md', ARSIV].filter((f) => existsSync(join(kok, f)));
  const harita = new Map();

  for (const dosya of dosyalar) {
    let parsed;
    try {
      parsed = parse(readFileSync(join(kok, dosya), 'utf8'));
    } catch {
      continue;
    }
    for (const kat of parsed.kategoriler) {
      for (const a of kat.adimlar || []) {
        const no = sayi(a.no);
        if (no === null) continue;
        if (!harita.has(no)) harita.set(no, []);
        harita.get(no).push({ dosya, baslik: a.baslik });
      }
    }
  }

  const ihlaller = [];
  for (const [no, liste] of harita) {
    const dosyaSayisi = new Set(liste.map((x) => x.dosya)).size;
    if (dosyaSayisi < 2) continue;
    const adlar = liste.map((x) => `${x.dosya} "${x.baslik}"`).join('; ');
    ihlaller.push(`değişmez ihlali: story ${no} çakışıyor: ${adlar}`);
  }
  return ihlaller;
}

// .mdk-log/wt/ altında koşan süreci olmayan worktree'ler sahipsiz koşudur.
function sahipsizler(kok) {
  const dizin = join(kok, '.mdk-log', 'wt');
  if (!existsSync(dizin)) return [];

  let girisler;
  try {
    girisler = readdirSync(dizin, { withFileTypes: true });
  } catch {
    return [];
  }

  const sahipsiz = [];
  for (const giris of girisler) {
    if (!giris.isDirectory()) continue;
    const m = giris.name.match(/^adim-.*-(\d+)$/);
    if (!m) continue;
    if (!existsSync(join(dizin, giris.name, '.git'))) continue;
    const pid = Number(m[1]);
    if (!Number.isInteger(pid) || pid <= 0) continue;

    let yasiyor = true;
    try {
      process.kill(pid, 0);
    } catch (e) {
      yasiyor = e.code === 'EPERM';
    }
    if (!yasiyor) sahipsiz.push(`sahipsiz koşu: ${join('.mdk-log', 'wt', giris.name)} (süreç ${pid} koşmuyor)`);
  }
  return sahipsiz;
}

// Aktör dağılımı ve YZ payı.
function aktorOzet(olaylar) {
  const aktorler = {};
  for (const olay of olaylar) {
    const a = olay?.aktor;
    if (typeof a !== 'string') continue;
    aktorler[a] = (aktorler[a] || 0) + 1;
  }
  const toplam = olaylar.length;
  const yzPayi = toplam ? (aktorler.yz || 0) / toplam : 0;
  return { aktorler, yzPayi };
}

// Epic sonu incelemesi uyum < 80 kaldıysa (341): diff'i planlayıcı okumalı
function incelemeBekleyenler(durum) {
  return Object.values(durum?.epicler || {})
    .filter((e) => e?.durum === 'inceleme_bekliyor')
    .map((e) => `epic ${e.no}: inceleme bekliyor (uyum ${e.inceleme?.uyum ?? '?'} < 80; story ${e.inceleme?.story ?? '?'} diff'ini oku: node mdk-incele.mjs ${e.inceleme?.story ?? ''})`.trim());
}

// Kod standardı (344): standart.json varsa tüm kaynak taranır; satır tavanı burada yalnız uyarıdır (ihlale girmez)
function standartIhlalleri(kok) {
  try { return standartDenetle({ kok, taban: null }).ihlaller.map((x) => `standart: ${x}`); } catch { return []; }
}

// Tüm denetimleri tek geçişte yapar; hiçbir dosyayı değiştirmez.
export function denetle(kok = process.cwd()) {
  const { olaylar } = olaylariOku(kok);
  const durum = indirge(olaylar);

  const farklar = [...panoFarklari(kok, durum), ...planKirli(kok), ...planElle(kok, durum)];
  const ihlaller = [...storysuzEpicler(kok), ...cakismalar(kok), ...incelemeBekleyenler(durum), ...standartIhlalleri(kok)];
  const sahipsiz = sahipsizler(kok);
  const { aktorler, yzPayi } = aktorOzet(olaylar);

  return { farklar, ihlaller, sahipsiz, aktorler, yzPayi };
}

// Değişen yolları tek commit ile kaydeder.
function tekCommit(kok, yollar) {
  const depo = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: kok, encoding: 'utf8' });
  if (depo.status !== 0) return;
  spawnSync('git', ['add', ...yollar], { cwd: kok, encoding: 'utf8' });
  spawnSync('git', ['commit', '-qm', `bekçi: düzeltme (${yollar.length} dosya)`], { cwd: kok, encoding: 'utf8' });
}

async function calistir(argv) {
  const kok = process.cwd();
  const duzelt = argv.includes('--duzelt');
  const json = argv.includes('--json');

  if (duzelt) {
    const { izdusumUygula } = await import('./mdk-izdusum.mjs');
    const durum = indirge(olaylariOku(kok).olaylar);
    // PLAN.md önce olaylardaki bloklardan yeniden üretilir (342), sonra izdüşüm
    const uretilen = planUret(durum);
    const planYol = join(kok, 'PLAN.md');
    const planDegisti = uretilen !== null && existsSync(planYol) && readFileSync(planYol, 'utf8') !== uretilen;
    if (planDegisti) writeFileSync(planYol, uretilen);
    const yollar = [...new Set([...(planDegisti ? ['PLAN.md'] : []), ...(await izdusumUygula(kok, durum))])];
    if (yollar.length) tekCommit(kok, yollar);
  }

  const { farklar, ihlaller, sahipsiz, aktorler, yzPayi } = denetle(kok);
  const bulgular = [...farklar, ...ihlaller, ...sahipsiz];

  if (json) {
    process.stdout.write(JSON.stringify({ farklar, ihlaller, sahipsiz, aktorler, yzPayi }) + '\n');
  } else {
    for (const bulgu of bulgular) process.stdout.write(bulgu + '\n');
  }
  process.exitCode = bulgular.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await calistir(process.argv.slice(2));
}
