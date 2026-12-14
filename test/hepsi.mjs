// Tüm kapı testlerini çalıştırır (regresyon). Kullanım (proje kökünde): node test/hepsi.mjs
// HEPSI_HIZLI=1: ön kontrol kipi; yavaş koşturucu testleri (mdk-adim, mdk-hiz) atlanır.
// HEPSI_YOLLAR (virgüllü, story'nin Ne: yolları): hızlı kipte gerçek Electron açan (E2E) testler yalnız
// bu yollardan biri uygulama/ altındaysa koşar; yoksa hiç pencere açılmaz. Tam koşuda E2E her zaman koşar.
import { existsSync, readdirSync, readFileSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(KOK);
const yaz = (s) => writeSync(1, s + '\n');

// ileride commit edilen kırmızı kapı: yalnız bitmemiş adımların Kapı'larında geçen test dosyası atlanır;
// bitmiş bir adımda da geçiyorsa koşar (regresyon korunur)
function bekleyenler() {
  const bitti = new Set(), acik = new Set(); let k = null;
  let t = ''; try { t = readFileSync('PLAN.md', 'utf8'); } catch {}
  for (const l of t.split(/\r?\n/)) {
    const a = l.match(/^- \[([ x])\] \d+\./); if (a) { k = a[1] === 'x' ? bitti : acik; continue; }
    if (/^#/.test(l)) { k = null; continue; }
    const m = k && l.match(/^\s*- Kapı: `(.*)`/);
    if (m) for (const f of m[1].match(/[\w./-]+\.test\.(mjs|sh)/g) || []) k.add(f);
  }
  return new Set([...acik].filter((f) => !bitti.has(f)));
}
const BEKLEYEN = bekleyenler();
// süreç sayan, süre ölçen ya da kilit kullanan testler birbirini bozmasın diye sırayla, paralel grubun ardından koşar
const SIRALI = ['mdk-adim', 'mdk-hiz', 'mdk-paralel', 'persona-tur', 'persona-gorev', 'mdk-incele', 'epic-onay', 'mdk-panel', 'mdk-esitle', 'mdk-figma', 'tartis-bagimsiz', 'yuk-yuva', 'yuk-regresyon', 'paralel-tavan-cli'].map((a) => `test/${a}.test.mjs`).concat(['panel/radar-tara.test.mjs']); // radar-tara zamanlamaya dayalı: yük altında oynak, sırayla koşar
// hızlı kipte atlananlar: koşturucunun kendi uzun testleri (eskiden hepsi.sh'te de hızlı kipte atlanır ya da hiç koşmazdı)
const YAVAS = ['mdk-adim', 'mdk-hiz', 'mdk-paralel', 'persona-tur', 'persona-gorev', 'mdk-incele', 'epic-onay', 'paralel-tavan-cli'].map((a) => `test/${a}.test.mjs`);
const IOS = /^test\/ios-/; // simülatör ister; yalnız kendi adımının kapısında koşar
const DISARIDA = ['test/hepsi-hizli.test.mjs', // hepsi.mjs'i kendisi koşar (sonsuz döngü)
  'test/uygulama-gizli-pencere.test.mjs']; // OS odağı ister (masaüstü durumuna bağlı); yalnız kendi adımının (293) kapısında koşar

// E2E: gerçek Electron penceresi açan test (Epic 70)
// e2e testini alt süreç olarak koşan test de (ör. uygulama-temizlik) pencere açar, e2e sayılır
const E2E_IZ = new RegExp(['electron' + 'Ac\\(', 'spawn\\(' + 'ELECTRON', '-e2e' + '\\.test\\.mjs'].join('|'));
const e2eMi = (t) => E2E_IZ.test(readFileSync(t, 'utf8'));
// deney bayrakları (MDK_AB, MDK_REHBER, MDK_OZDENETIM) koşunun kendisi içindir; testlere sızarsa beklenen istemi değiştirir
const TEST_ENV = { MDK_INCELE_OTO: '0', ...process.env };
for (const k of ['MDK_AB', 'MDK_REHBER', 'MDK_OZDENETIM']) delete TEST_ENV[k];
const YOLLAR = (process.env.HEPSI_YOLLAR || '').split(',').map((y) => y.trim().replace(/^\.\//, '')).filter(Boolean);
const E2E_KOS = process.env.HEPSI_HIZLI !== '1' || YOLLAR.some((y) => y.startsWith('uygulama/'));

const dosyalar = [];
for (const d of ['panel', 'etki', 'test']) {
  if (!existsSync(d)) continue;
  for (const f of readdirSync(d).sort()) if (f.endsWith('.test.mjs')) dosyalar.push(`${d}/${f}`);
}
const kos = (t) => new Promise((coz) => {
  const c = spawn(process.execPath, [t], { stdio: ['ignore', 'pipe', 'pipe'], env: TEST_ENV }); // testler gerçek Epic sonu incelemesi başlatmasın
  let o = ''; c.stdout.on('data', (x) => (o += x)); c.stderr.on('data', (x) => (o += x));
  c.on('error', (e) => coz({ t, ok: false, o: String(e) }));
  c.on('close', (k) => coz({ t, ok: k === 0, o }));
});

const paralel = [], sirali = [];
for (const t of dosyalar) {
  if (IOS.test(t) || DISARIDA.includes(t)) continue;
  if (BEKLEYEN.has(t)) { yaz(`atlandı (bekleyen adımın kapısı): ${t}`); continue; }
  if (process.env.HEPSI_HIZLI === '1' && YAVAS.includes(t)) { yaz(`atlandı (hızlı): ${t}`); continue; }
  if (!E2E_KOS && e2eMi(t)) { yaz(`atlandı (e2e, ilgisiz): ${t}`); continue; }
  (SIRALI.includes(t) ? sirali : paralel).push(t);
}
// Gerçek Electron açan testler aynı anda iki pencere açınca birbirini bozar (yük altında "Bağlanıyor…"da kalır):
// bunlar kendi şeridinde sırayla (aynı anda tek pencere), diğer paralel testlerle eşzamanlı koşar.
const elektron = paralel.filter(e2eMi);
const digerleri = paralel.filter((t) => !elektron.includes(t));
const sonuc = [];
let i = 0;
const serit = async () => { for (const t of elektron) sonuc.push(await kos(t)); };
const havuz = Math.max(1, Number(process.env.HEPSI_PARALEL || 2) - (elektron.length ? 1 : 0));
await Promise.all([serit(), ...Array.from({ length: havuz }, async () => { while (i < digerleri.length) sonuc.push(await kos(digerleri[i++])); })]);
for (const t of SIRALI) if (sirali.includes(t)) sonuc.push(await kos(t));

let fail = false;
for (const r of sonuc.sort((a, b) => dosyalar.indexOf(a.t) - dosyalar.indexOf(b.t))) {
  if (r.ok) continue;
  fail = true;
  yaz(`BAŞARISIZ: ${r.t}`);
  yaz(r.o.replace(/\n+$/, '').split('\n').slice(-8).join('\n'));
}
if (fail) process.exit(1);
yaz('hepsi ok');
