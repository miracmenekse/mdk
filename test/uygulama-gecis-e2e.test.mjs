// Kapı: story 278 — Ekran geçişleri yumuşar, "hareketi azalt" ayarına uyar (gerçek Electron + CDP).
// Electron ikilisi yoksa ya da macOS dışındaysa atlanır (çıkış 0, "atlandı" basar).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-gecis-e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);

const SINIR = setTimeout(() => { console.error('uygulama-gecis-e2e: 240 sn sınırı aşıldı'); process.exit(1); }, 240000);
SINIR.unref();

const PORT = 9400 + Math.floor(Math.random() * 400);
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(R, '.electron-veri')}`], {
  cwd: join(KOK, 'uygulama'),
  env: { ...process.env, MDK_CLAUDE: SAHTE_CLAUDE, MDK_PROJE: R },
  stdio: 'ignore',
});

try {
  let sayfa = null;
  for (let i = 0; i < 80 && !sayfa; i++) {
    try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(2000) })).json()).find((x) => x.type === 'page') ?? null; } catch {}
    if (!sayfa) await uyu(250);
  }
  if (!sayfa) throw new Error('pencere açılmadı');
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  let id = 0; const bek = new Map(); const hatalar = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') hatalar.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
  };
  await new Promise((coz, red) => { ws.onopen = coz; setTimeout(() => red(new Error('CDP zaman aşımı')), 10000); });
  const gonder = (method, params = {}) => new Promise((coz) => { const i = ++id; bek.set(i, coz); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000); });
  ws.onclose = () => { for (const [, coz] of bek) coz({}); bek.clear(); };
  await gonder('Runtime.enable');
  const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const bekle = async (ifade, ad) => {
    for (let i = 0; i < 120; i++) { if (await degerlendir(ifade)) return; await uyu(100); }
    throw new Error(`beklenen olmadı: ${ad} · orta: ${JSON.stringify(String(await degerlendir('document.getElementById("orta")?.innerText || ""')).slice(0, 300))} · istisnalar: ${JSON.stringify(hatalar)}`);
  };
  const DEPO = `(document.getElementById('orta')?.innerText || '').includes('Testleri çalıştır')`;
  const PANO = `!!document.getElementById('istek-metin')`;

  await bekle(`${PANO} && !!document.querySelector('#sol [data-epic="7"]')`, 'Pano açıldı');
  // Casus: uygulamanın çağırdığı startViewTransition sayılır (gerçek geçiş yine çalışır)
  assert.equal(await degerlendir(`typeof document.startViewTransition`), 'function', 'Chromium View Transitions destekler');
  await degerlendir(`(() => { const asil = document.startViewTransition.bind(document); window.__vt = 0; document.startViewTransition = (f) => { window.__vt++; return asil(f); }; return true; })()`);

  // Senaryo 1: menüden başka ekrana ya da bir Epic'e geçilir → yumuşak geçiş (~180 ms), orta ve sağ bölme adlı
  await degerlendir(`document.querySelector('#sol [data-ekran="depo"]').click(); true`);
  await bekle(DEPO, 'Senaryo 1: Depo açıldı');
  assert.ok(await degerlendir('window.__vt') >= 1, 'Senaryo 1: menü geçişi startViewTransition kullandı');
  const sayac1 = await degerlendir('window.__vt');
  await degerlendir(`document.querySelector('#sol [data-epic="7"]').click(); true`);
  await bekle(`!!document.querySelector('#orta #terminal-kap')`, 'Senaryo 1: Epic açıldı');
  assert.ok(await degerlendir('window.__vt') > sayac1, 'Senaryo 1: Epic seçimi startViewTransition kullandı');
  assert.equal(await degerlendir(`getComputedStyle(document.getElementById('orta')).viewTransitionName`), 'orta', 'Senaryo 1: orta bölme geçiş adı');
  assert.equal(await degerlendir(`getComputedStyle(document.getElementById('sag')).viewTransitionName`), 'sag', 'Senaryo 1: sağ bölme geçiş adı');
  assert.notEqual(await degerlendir(`getComputedStyle(document.getElementById('sol')).viewTransitionName`), 'sol', 'Senaryo 1: sol menü sabit kalır');
  const sure = await degerlendir(`(() => { for (const s of document.styleSheets) { let kurallar; try { kurallar = s.cssRules; } catch { continue; } for (const k of kurallar) { if (k.selectorText && /::view-transition-(old|new)\\(orta\\)/.test(k.selectorText) && k.style.animationDuration) return k.style.animationDuration; } } return null; })()`);
  assert.ok(sure === '180ms' || sure === '0.18s', `Senaryo 1: geçiş süresi ~180 ms (bulunan: ${sure})`);

  // Senaryo 4: canlı güncelleme → geçiş oynamaz
  const sayac4 = await degerlendir('window.__vt');
  appendFileSync(join(R, 'PLAN.md'), '\n<!-- dokunma 1 -->\n'); await uyu(2500);
  appendFileSync(join(R, 'PLAN.md'), '\n<!-- dokunma 2 -->\n'); await uyu(2500);
  assert.equal(await degerlendir('window.__vt'), sayac4, 'Senaryo 4: canlı güncellemede geçiş yok');

  // Senaryo 3: geçiş sürerken hızla başka ekrana basılır → son seçilen ekran açılır, eski içerik görünmez
  await degerlendir(`(() => { document.querySelector('#sol [data-ekran="depo"]').click(); document.querySelector('#sol [data-ekran="pano"]').click(); return true; })()`);
  await bekle(PANO, 'Senaryo 3: son seçilen Pano açıldı');
  await uyu(1500);
  assert.equal(await degerlendir(PANO), true, 'Senaryo 3: Pano açık kaldı');
  assert.equal(await degerlendir(DEPO), false, 'Senaryo 3: eski Depo içeriği görünmez');
  assert.equal(await degerlendir(`document.querySelector('#sol [data-ekran="pano"]').getAttribute('aria-current')`), 'page', 'Senaryo 3: menüde Pano seçili');

  // Senaryo 2: "hareketi azalt" açık → geçiş oynamaz, içerik hemen değişir
  await gonder('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  assert.equal(await degerlendir(`matchMedia('(prefers-reduced-motion: reduce)').matches`), true, 'Senaryo 2: hareketi azalt etkin');
  const sayac2 = await degerlendir('window.__vt');
  await degerlendir(`document.querySelector('#sol [data-ekran="depo"]').click(); true`);
  await bekle(DEPO, 'Senaryo 2: Depo açıldı');
  assert.equal(await degerlendir('window.__vt'), sayac2, 'Senaryo 2: hareketi azaltta startViewTransition çağrılmaz');
  await degerlendir(`document.querySelector('#sol [data-epic="7"]').click(); true`);
  await bekle(`!!document.querySelector('#orta #terminal-kap')`, 'Senaryo 2: Epic açıldı');
  assert.equal(await degerlendir('window.__vt'), sayac2, 'Senaryo 2: Epic seçiminde de geçiş yok');

  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol istisnası olmamalı');
  ws.close();
} finally {
  c.kill();
  await uyu(300);
}
console.log('uygulama-gecis-e2e ok');
