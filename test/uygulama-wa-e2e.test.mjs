// Kapı: story 274 — Web Awesome altyapısı ve açık/koyu tema (gerçek Electron + CDP)
// Electron ikilisi yoksa ya da macOS dışındaysa atlanır (çıkış 0, "atlandı" basar). Bu Mac'te gerçek koşar.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-wa-e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');

const SAHTE = join(R, '.sahte-sorgu.mjs');
writeFileSync(SAHTE, "export function query() { const it = (async function* () { await new Promise(() => {}); })(); it.setPermissionMode = async () => {}; it.interrupt = async () => {}; return it; }\n");
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
const kullanici = join(R, '.electron-veri');

// Yerel dosyalar ve panel sunucusu dışında adres yasak
const IZINLI = /^(file:|data:|blob:|devtools:|chrome-extension:|http:\/\/127\.0\.0\.1[:/])/;

async function ac() {
  const PORT = 9400 + Math.floor(Math.random() * 400);
  const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${kullanici}`], {
    cwd: join(KOK, 'uygulama'),
    env: { ...process.env, MDK_CLAUDE: SAHTE_CLAUDE, MDK_PROJE: R, MDK_OTURUM_SAHTE: SAHTE },
    stdio: 'ignore',
  });
  let sayfa = null;
  for (let i = 0; i < 80 && !sayfa; i++) {
    try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(2000) })).json()).find((x) => x.type === 'page') ?? null; } catch {}
    if (!sayfa) await uyu(250);
  }
  console.error('· pencere ' + (sayfa ? 'bulundu' : 'yok'));
  if (!sayfa) { c.kill(); throw new Error('pencere açılmadı'); }
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  let id = 0; const bek = new Map(); const hatalar = []; const istekler = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') hatalar.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') hatalar.push(m.params.entry.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') hatalar.push(m.params.args?.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Network.requestWillBeSent') istekler.push(m.params.request.url);
  };
  await new Promise((coz, red) => { ws.onopen = coz; ws.onerror = () => red(new Error('CDP bağlantısı açılmadı')); setTimeout(() => red(new Error('CDP bağlantısı zaman aşımı')), 10000); });
  const gonder = (method, params = {}) => new Promise((coz) => { const i = ++id; bek.set(i, coz); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000); });
  ws.onclose = () => { for (const [i, coz] of bek) { bek.delete(i); coz({}); } };
  await gonder('Runtime.enable'); await gonder('Log.enable'); await gonder('Network.enable'); await gonder('Page.enable');
  // Not: Page.reload sonrası Electron sayfası CDP'ye yanıt vermiyor; bu yüzden yeniden yüklenmez.
  // Bağlanmadan önceki dış adres denemeleri CSP tarafından engellenir ve konsol hatası olarak yakalanır.
  console.error('· CDP açık');
  const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const bekle = async (ifade, ad) => { for (let i = 0; i < 60; i++) { if (await degerlendir(ifade)) { console.error('· ' + ad); return; } await uyu(250); } throw new Error('beklenen olmadı: ' + ad + ' · hatalar: ' + JSON.stringify(hatalar)); };
  const kapat = async () => {
    // Zarif kapanış: localStorage diske yazılsın diye pencere kapatılır, uygulama kendisi çıkar
    try { await degerlendir('window.close()'); } catch {}
    for (let i = 0; i < 20 && c.exitCode === null; i++) await uyu(250);
    try { ws.close(); } catch {}
    if (c.exitCode === null) { await uyu(1500); c.kill(); await uyu(300); }
  };
  return { c, degerlendir, bekle, hatalar, istekler, kapat };
}

// Bir CSS değerinin çözülmüş rengi (geçici öğe ile)
const renk = (ozellik, deger) => `(() => { const d = document.createElement('div'); d.style.${ozellik} = '${deger}'; document.body.appendChild(d); const r = getComputedStyle(d).${ozellik}; d.remove(); return r; })()`;

const KENAR = `(() => { const d = document.createElement('div'); d.style.border = '1px solid var(--kenar)'; document.body.appendChild(d); const r = getComputedStyle(d).borderTopColor; d.remove(); return r; })()`;

// Tüm koşu için üst sınır: takılırsa kırmızı biter, sonsuza dek beklemez
const SINIR = setTimeout(() => { console.error('uygulama-wa-e2e: 240 sn sınırı aşıldı'); process.exit(1); }, 240000);
SINIR.unref();

let u = await ac();
try {
  // Senaryo 1: pencere yüklenir → Web Awesome bileşenleri tanımlı, konsolda hata yok
  await u.bekle(`!!document.querySelector('#sol [data-epic="7"]')`, 'Epic listesi');
  await u.bekle(`!!document.querySelector('[data-tema]')`, 'tema düğmesi');
  await u.bekle(`!!customElements.get('wa-button')`, 'wa-button tanımlı');
  assert.equal(await u.degerlendir(`document.querySelector('[data-tema]').tagName`), 'WA-BUTTON', 'Senaryo 1: tema düğmesi Web Awesome düğmesi');
  assert.equal(await u.degerlendir(`document.querySelectorAll(':not(:defined)').length === 0 || [...document.querySelectorAll(':not(:defined)')].every((e) => !e.tagName.startsWith('WA-'))`), true, 'Senaryo 1: tanımsız wa-* öğesi kalmaz');
  assert.ok(await u.degerlendir(`!!document.getElementById('durum')`), 'Senaryo 1: #durum yerinde');

  // Senaryo 3: hiç tema seçilmemiş → koyu tema ve turuncu vurgu (bugünkü renkler)
  assert.equal(await u.degerlendir(`document.documentElement.classList.contains('wa-dark')`), true, 'Senaryo 3: ilk açılış koyu');
  assert.equal(await u.degerlendir(`document.documentElement.classList.contains('wa-light')`), false, 'Senaryo 3: açık sınıfı yok');
  const koyuZemin = await u.degerlendir(`getComputedStyle(document.body).backgroundColor`);
  assert.equal(koyuZemin, 'rgb(30, 30, 30)', 'Senaryo 3: zemin bugünkü #1e1e1e');
  assert.equal(await u.degerlendir(renk('color', 'var(--wa-color-brand-fill-loud)')), 'rgb(217, 119, 87)', 'Senaryo 3: marka rengi #d97757');

  // Senaryo 2: Pano ve bir Epic gezilir → yerel dosyalar ve 127.0.0.1 dışında istek yok
  await u.degerlendir(`document.querySelector('#sol [data-epic="7"]').click()`);
  await u.bekle(`!!document.querySelector('#orta #terminal-kap')`, 'Epic ekranı');
  await uyu(800);
  await u.degerlendir(`document.querySelector('[data-ekran="pano"]').click()`);
  await u.bekle(`!!document.getElementById('istek-metin')`, 'Pano');
  await u.degerlendir(`document.querySelector('#sol [data-epic="7"]').click()`);
  await u.bekle(`!!document.querySelector('#orta #terminal-kap .xterm')`, 'Epic ekranı terminal');
  assert.match(await u.degerlendir(`document.querySelector('script[data-webawesome]')?.src || ''`), /^file:.*node_modules\/@awesome\.me\/webawesome\/dist-cdn\//, 'Senaryo 2: Web Awesome yerelden yüklendi');
  assert.match(await u.degerlendir(`[...document.styleSheets].map((x) => x.href || '').join(' ')`), /file:[^ ]*\/dist-cdn\/styles\/webawesome\.css/, 'Senaryo 2: Web Awesome stili yerel');
  const dis = u.istekler.filter((x) => !IZINLI.test(x));
  assert.deepEqual(dis, [], 'Senaryo 2: dış adrese istek gitmez');

  // Senaryo 4: tema düğmesine basılır → zemin, metin, kenar ve bileşenler açık temaya geçer; terminal koyu kalır
  const koyuMetin = await u.degerlendir(`getComputedStyle(document.body).color`);
  const koyuYuzey = await u.degerlendir(renk('backgroundColor', 'var(--wa-color-surface-default)'));
  const koyuKenar = await u.degerlendir(KENAR);
  await u.degerlendir(`document.querySelector('[data-tema]').click()`);
  await u.bekle(`document.documentElement.classList.contains('wa-light')`, 'açık tema');
  assert.equal(await u.degerlendir(`document.documentElement.classList.contains('wa-dark')`), false, 'Senaryo 4: koyu sınıfı kalktı');
  assert.notEqual(await u.degerlendir(`getComputedStyle(document.body).backgroundColor`), koyuZemin, 'Senaryo 4: zemin değişti');
  assert.notEqual(await u.degerlendir(`getComputedStyle(document.body).color`), koyuMetin, 'Senaryo 4: metin rengi değişti');
  assert.notEqual(await u.degerlendir(renk('backgroundColor', 'var(--wa-color-surface-default)')), koyuYuzey, 'Senaryo 4: bileşen yüzeyi değişti');
  assert.notEqual(await u.degerlendir(KENAR), koyuKenar, 'Senaryo 4: kenar rengi değişti');
  assert.equal(await u.degerlendir(`getComputedStyle(document.getElementById('terminal-kap')).backgroundColor`), 'rgb(30, 30, 30)', 'Senaryo 4: terminal koyu kalır');
  assert.deepEqual(u.hatalar.filter(Boolean), [], 'Senaryo 1: konsol hatası olmamalı');
  await uyu(1500);
  await u.kapat();

  // Senaryo 5: açık tema seçildi → uygulama kapatılıp yeniden açılınca açık tema korunur
  u = await ac();
  await u.bekle(`!!document.querySelector('#sol [data-epic="7"]')`, 'ikinci açılış');
  await u.bekle(`!!customElements.get('wa-button')`, 'ikinci açılış wa-button');
  assert.equal(await u.degerlendir(`document.documentElement.classList.contains('wa-light')`), true, 'Senaryo 5: açık tema korunur');
  assert.notEqual(await u.degerlendir(`getComputedStyle(document.body).backgroundColor`), koyuZemin, 'Senaryo 5: zemin açık');
  // geri dönüş de çalışır
  await u.degerlendir(`document.querySelector('[data-tema]').click()`);
  await u.bekle(`document.documentElement.classList.contains('wa-dark')`, 'koyuya dönüş');
  assert.deepEqual(u.hatalar.filter(Boolean), [], 'Senaryo 5: konsol hatası olmamalı');
} finally {
  await u.kapat();
}

console.log('uygulama-wa-e2e ok');
