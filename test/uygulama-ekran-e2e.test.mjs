// Kapı: story 249 — gerçek Electron penceresinde uçtan uca denetim (DevTools protokolüyle)
// Electron ikilisi yoksa ya da macOS dışındaysa atlanır (çıkış 0, "atlandı" basar). Bu Mac'te gerçek koşar.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-ekran-e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');

const PORT = 9400 + Math.floor(Math.random() * 400);
const kullanici = join(R, '.electron-veri');
// Gerçek Claude asla açılmasın: terminal (story 258) sahte claude'u çalıştırır
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${kullanici}`], { cwd: join(KOK, 'uygulama'), env: { ...process.env, MDK_CLAUDE: SAHTE_CLAUDE, MDK_PROJE: R }, stdio: 'ignore' });

async function sayfaBul() {
  for (let i = 0; i < 80; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const s = l.find((x) => x.type === 'page');
      if (s) return s;
    } catch {}
    await uyu(250);
  }
  throw new Error('pencere açılmadı');
}

try {
  const sayfa = await sayfaBul();
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  let id = 0; const bek = new Map(); const hatalar = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') hatalar.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') hatalar.push(m.params.entry.text);
  };
  await new Promise((coz) => (ws.onopen = coz));
  const gonder = (method, params = {}) => new Promise((coz) => { const i = ++id; bek.set(i, coz); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000); });
  ws.onclose = () => { for (const [i, coz] of bek) { bek.delete(i); coz({}); } };
  await gonder('Runtime.enable'); await gonder('Log.enable');
  const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const bekle = async (ifade, ad) => { for (let i = 0; i < 60; i++) { if (await degerlendir(ifade)) return; await uyu(250); } throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 400)) + ' · hatalar: ' + JSON.stringify(hatalar)); };

  // Senaryo 1: açılınca Pano gerçek pencerede görünür, konsol hatası yok
  await bekle(`document.body.innerText.includes('Ne geliştirmek istiyorsun?')`, 'Pano');
  // Senaryo 3: durum çubuğu dolu
  await bekle(`/Orca (bağlı|kapalı)/.test(document.getElementById('durum')?.innerText || '')`, 'durum çubuğu');
  // Senaryo 1 (devam): stil.css yüklü
  assert.equal(await degerlendir(`[...document.styleSheets].some((s) => (s.href || '').endsWith('stil.css'))`), true, 'stil.css yüklü');
  // Senaryo 2: soldaki Epic'e tıklanınca ayrıntı açılır
  await bekle(`!!document.querySelector('[data-epic="7"]')`, 'Epic satırı');
  await degerlendir(`document.querySelector('[data-epic="7"]').click()`);
  await bekle(`document.body.innerText.includes('Deneme story') && document.body.innerText.includes('Verilen x, olunca y, beklenen z')`, 'Epic ayrıntısı');
  // Senaryo 4: PLAN değişince açık ekran kendiliğinden yenilenir
  writeFileSync(join(R, 'PLAN.md'), PLAN.replace('Deneme story', 'Değişen story'));
  await bekle(`document.body.innerText.includes('Değişen story')`, 'canlı yenileme');
  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol hatası olmamalı');
  ws.close();
} finally {
  c.kill();
  await uyu(300);
}

console.log('uygulama-ekran-e2e ok');
