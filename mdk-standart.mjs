// Kod standardı bekçisi: kurallar kodla denetlenir (standart.json). Yalnız Node yerleşikleri; ast-grep `sg` kuruluysa kullanılır.
// standartDenetle({ kok, taban = 'HEAD', dosyalar, env }) → { ihlaller: [], uyarilar: [] }
//   taban 'HEAD': değişen dosyalar (git diff HEAD + izlenmeyen) tabana göre denetlenir (koşturucu, kapı sonrası).
//   taban null : izlenen tüm kaynak dosyalar (bekçi); satır tavanı aşımı yalnız uyarıdır.
// Kurallar: dış paket importu (yerleşik ve izinliPaketler hariç), yeni döngüsel import, satır tavanı, katmanlar, sg kuralları.
// Kullanım: node mdk-standart.mjs [--hepsi]   (çıkış 0 temiz, 1 ihlal)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const KAYNAK_RE = /\.(mjs|cjs|js)$/;
const YERLESIK = new Set(builtinModules.flatMap((m) => [m, m.split('/')[0]]));
const git = (kok, ...a) => spawnSync('git', a, { cwd: kok, encoding: 'utf8', maxBuffer: 64 << 20 });

export function standartOku(kok) {
  try { return JSON.parse(readFileSync(join(kok, 'standart.json'), 'utf8')); } catch { return null; }
}

// Statik import/require ve dinamik import('…') hedefleri (dize sabiti olanlar)
export function importlar(metin) {
  // yorumlar atılır (URL'deki // korunur); `ObjC.import(` gibi üye çağrıları import sayılmaz
  const s = String(metin ?? '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
  const bulunan = [];
  const re = /(?:^|[\s;])(?:import\s+(?:[\w*{}\s,$]+\s+from\s+)?|export\s+[\w*{}\s,$]+\s+from\s+)['"]([^'"]+)['"]|(?<![.\w])require\(\s*['"]([^'"]+)['"]\s*\)|(?<![.\w])import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const m of s.matchAll(re)) bulunan.push({ hedef: m[1] || m[2] || m[3], statik: Boolean(m[1]) });
  return bulunan;
}

const paketAdi = (h) => (h.startsWith('@') ? h.split('/').slice(0, 2).join('/') : h.split('/')[0]);
const goreliMi = (h) => h.startsWith('./') || h.startsWith('../') || h.startsWith('/');
const cozumle = (dosya, h) => normalize(join(dirname(dosya), h)).split('\\').join('/');

function satirSayisi(metin) {
  if (!metin) return 0;
  const n = metin.split('\n').length;
  return metin.endsWith('\n') ? n - 1 : n;
}

function tabanMetni(kok, taban, dosya) {
  if (!taban) return null;
  const r = git(kok, 'show', `${taban}:${dosya}`);
  return r.status === 0 ? r.stdout : null;
}

function degisenler(kok, taban) {
  const d = git(kok, 'diff', '--name-only', taban).stdout.split('\n');
  const u = git(kok, 'ls-files', '--others', '--exclude-standard').stdout.split('\n');
  return [...new Set([...d, ...u].filter(Boolean))].filter((f) => existsSync(join(kok, f)));
}

// Göreli statik import grafiği: dosya → [hedef dosyalar]; okuyucu(yol) metin ya da null döner
function grafKur(dosyalar, okuyucu) {
  const g = new Map();
  for (const f of dosyalar) {
    const m = okuyucu(f);
    if (m === null) continue;
    g.set(f, importlar(m).filter((i) => i.statik && goreliMi(i.hedef) && !i.hedef.startsWith('/')).map((i) => cozumle(f, i.hedef)));
  }
  return g;
}

// Grafikteki döngüler (her biri başlangıca dönen yol); yalnız `ilgili` dosyalardan birini içerenler
function donguler(g, ilgili) {
  const sonuc = [], anahtarlar = new Set();
  for (const bas of ilgili) {
    if (!g.has(bas)) continue;
    const yigin = [[bas, [bas]]];
    const ziyaret = new Set();
    while (yigin.length) {
      const [d, yol] = yigin.pop();
      for (const h of g.get(d) || []) {
        if (h === bas) {
          const dongu = [...yol, bas];
          const anahtar = [...yol].sort().join('|');
          if (!anahtarlar.has(anahtar)) { anahtarlar.add(anahtar); sonuc.push(dongu); }
        } else if (!ziyaret.has(h) && g.has(h) && yol.length < 12) { ziyaret.add(h); yigin.push([h, [...yol, h]]); }
      }
    }
  }
  return sonuc;
}

function sgBulgulari(kok, dosyalar, env) {
  const d = join(kok, 'kurallar');
  if (!existsSync(d)) return [];
  const kurallar = readdirSync(d).filter((f) => /\.ya?ml$/.test(f));
  if (!kurallar.length || !dosyalar.length) return [];
  const bulgular = [];
  for (const k of kurallar) {
    const r = spawnSync('sg', ['scan', '--rule', join('kurallar', k), '--json=compact', ...dosyalar], { cwd: kok, encoding: 'utf8', env: env || process.env });
    if (r.error || r.status === null) return []; // sg kurulu değil: sessizce atla
    let liste = [];
    try { liste = JSON.parse(r.stdout || '[]'); } catch { continue; }
    for (const b of liste) bulgular.push(`sg ${b.ruleId || k}: ${b.file}:${(b.range?.start?.line ?? 0) + 1} ${b.message || ''}`.trim());
  }
  return bulgular;
}

export function standartDenetle({ kok = process.cwd(), taban = 'HEAD', dosyalar, env } = {}) {
  const ihlaller = [], uyarilar = [];
  const std = standartOku(kok);
  if (!std) return { ihlaller, uyarilar };
  const izinli = new Set(std.izinliPaketler || []);
  const tavan = Number(std.tavan) || 0;
  const tumKaynak = git(kok, 'ls-files', '--cached', '--others', '--exclude-standard').stdout.split('\n').filter((f) => KAYNAK_RE.test(f) && existsSync(join(kok, f)));
  const liste = (dosyalar || (taban ? degisenler(kok, taban) : tumKaynak)).filter((f) => KAYNAK_RE.test(f) && existsSync(join(kok, f)));
  const oku = (f) => { try { return readFileSync(join(kok, f), 'utf8'); } catch { return null; } };

  for (const f of liste) {
    const metin = oku(f) ?? '';
    for (const { hedef } of importlar(metin)) {
      if (hedef.startsWith('node:') || goreliMi(hedef)) continue;
      const p = paketAdi(hedef);
      if (!YERLESIK.has(p) && !izinli.has(p)) ihlaller.push(`dış paket: ${f} → '${hedef}' (yeni bağımlılık yok; standart.json izinliPaketler)`);
    }
    for (const k of std.katmanlar || []) {
      if (!f.startsWith(k.kaynak)) continue;
      for (const { hedef } of importlar(metin)) {
        if (!goreliMi(hedef)) continue;
        const c = cozumle(f, hedef);
        const yasak = (k.yasak || []).find((y) => c.startsWith(y));
        if (yasak) ihlaller.push(`katman: ${f} → ${c} (${k.kaynak} → ${yasak} yasak)`);
      }
    }
    if (tavan) {
      const n = satirSayisi(metin);
      const eski = tabanMetni(kok, taban, f);
      const n0 = eski === null ? null : satirSayisi(eski);
      if (n > tavan) {
        if (!taban) uyarilar.push(`satır tavanı: ${f} ${n} satır (tavan ${tavan})`);
        else if (n0 === null || n0 <= tavan) ihlaller.push(`satır tavanı: ${f} ${n} satır (tavan ${tavan}); dosyayı böl`);
        else if (n > n0) uyarilar.push(`satır tavanı: ${f} zaten aşkındı, büyüdü ${n0} → ${n}`);
      }
    }
  }

  // döngüler: şimdiki grafikte değişen dosyalardan geçen ve tabanda olmayan döngüler
  const simdi = grafKur(tumKaynak, oku);
  // tabandaki kenarlar yalnız bulunan döngülerin dosyaları için okunur (her dosyaya git show yok)
  const tabanKenar = (f) => { const m = tabanMetni(kok, taban, f); return m === null ? [] : (grafKur([f], () => m).get(f) || []); };
  for (const d of donguler(simdi, liste)) {
    const tabandaVar = Boolean(taban) && d.slice(0, -1).every((f, i) => tabanKenar(f).includes(d[i + 1]));
    // tam taramada (bekçi) "yeni" bilinemez: döngü uyarıdır; koşturucuda tabanda olmayan döngü ihlaldir
    if (!taban) uyarilar.push(`döngüsel import: ${d.join(' → ')}`);
    else if (!tabandaVar) ihlaller.push(`döngüsel import: ${d.join(' → ')}`);
  }

  ihlaller.push(...sgBulgulari(kok, liste, env));
  return { ihlaller, uyarilar };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = standartDenetle({ kok: process.cwd(), taban: process.argv.includes('--hepsi') ? null : 'HEAD' });
  for (const u of s.uyarilar) process.stdout.write(`UYARI: ${u}\n`);
  for (const i of s.ihlaller) process.stdout.write(`İHLAL: ${i}\n`);
  if (!s.ihlaller.length) process.stdout.write('standart: temiz\n');
  process.exit(s.ihlaller.length ? 1 : 0);
}
