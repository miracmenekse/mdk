// Kapı: story 250 — Pano istek kutusu canlı güncellemelerde silinmez, gönderim sonucu görünür kalır
// Electron ikilisi yoksa ya da macOS dışındaysa atlanır (çıkış 0, "atlandı" basar). Bu Mac'te gerçek koşar.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-istek-e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');

// Story 253'ten beri gönderim Claude oturumu açar: gerçek Claude çağrılmasın diye sessiz sahte verilir.
const SAHTE = join(R, '.sahte-sorgu.mjs');
writeFileSync(SAHTE, "export function query() { const it = (async function* () { await new Promise(() => {}); })(); it.setPermissionMode = async () => {}; it.interrupt = async () => {}; return it; }\n");

const PORT = 9400 + Math.floor(Math.random() * 400);
const kullanici = join(R, '.electron-veri');
// Gerçek Claude asla açılmasın: terminal (story 258) sahte claude'u çalıştırır
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${kullanici}`], { cwd: join(KOK, 'uygulama'), env: { ...process.env, MDK_CLAUDE: SAHTE_CLAUDE, MDK_PROJE: R, MDK_OTURUM_SAHTE: SAHTE }, stdio: 'ignore' });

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

  const sayi = () => (readFileSync(join(R, 'PLAN.md'), 'utf8').match(/^## Epic /gm) || []).length;
  const dokun = (i) => writeFileSync(join(R, 'PLAN.md'), readFileSync(join(R, 'PLAN.md'), 'utf8') + `\n<!-- dokunma ${i} -->\n`);
  await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'istek kutusu');

  // Senaryo 1: kutuya yazılırken canlı güncelleme gelir → yazılan metin ve odak kaybolmaz
  await degerlendir(`(() => { const i = document.getElementById('istek-metin'); i.focus(); i.value = 'Pencereden gelen deneme işi'; })()`);
  dokun(1); await uyu(2500); dokun(2); await uyu(2500);
  assert.equal(await degerlendir(`document.getElementById('istek-metin')?.value`), 'Pencereden gelen deneme işi', 'güncellemeden sonra metin duruyor');
  assert.equal(await degerlendir(`document.activeElement?.id`), 'istek-metin', 'odak kutuda kalır');

  // Senaryo 2: "Plan modunda başlat"a basılır → iş yapılacaklara eklenip Epic'e çevrilir, sonuç görünür kalır
  const once = sayi();
  await degerlendir(`document.querySelector('#istek [type=submit]').click()`);
  // Story 253'ten beri başarıda uygulama yeni Epic'e geçer (sonuç = seçili yeni Epic) ve güncellemeden sonra orada kalır
  await bekle(`!!document.querySelector('.epic-sec.secili') && document.querySelector('.epic-sec.secili').innerText.includes('Pencereden gelen deneme işi')`, 'yeni Epic seçili');
  assert.equal(sayi(), once + 1, "PLAN'a yeni Epic eklendi");
  dokun(3); await uyu(2500);
  assert.ok(await degerlendir(`(document.querySelector('.epic-sec.secili')?.innerText || '').includes('Pencereden gelen deneme işi')`), 'güncellemeden sonra yeni Epic seçili kalır');
  await degerlendir(`document.querySelector('[data-ekran="pano"]').click()`);
  await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'Pano');
  assert.equal(await degerlendir(`document.getElementById('istek-metin')?.value`), '', 'başarıdan sonra kutu boşalır');

  // Senaryo 3: kutu boşken basılır → gönderilmez, uyarı görünür ve güncellemede kaybolmaz
  const once2 = sayi();
  await degerlendir(`document.querySelector('#istek [type=submit]').click()`);
  await bekle(`(document.getElementById('istek-durum')?.textContent || '').includes('boş')`, 'boş uyarısı');
  dokun(4); await uyu(2500);
  assert.match(await degerlendir(`document.getElementById('istek-durum')?.textContent || ''`), /boş/, 'uyarı güncellemeden sonra duruyor');
  assert.equal(sayi(), once2, 'boş istek Epic açmaz');

  // Senaryo 4: gönderim sürerken düğme tekrar basılamaz ("Gönderiliyor…"), çift Epic açılmaz
  const once3 = sayi();
  await degerlendir(`(() => { document.getElementById('istek-metin').value = 'Çift tıklama denemesi'; const b = document.querySelector('#istek [type=submit]'); b.click(); b.click(); })()`);
  await bekle(`(document.querySelector('.epic-sec.secili')?.innerText || '').includes('Çift tıklama denemesi')`, 'ikinci sonuç');
  await uyu(1500);
  assert.equal(sayi(), once3 + 1, 'çift tıklama tek Epic açar');
  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol hatası olmamalı');
  ws.close();
} finally {
  c.kill();
  await uyu(300);
}

console.log('uygulama-istek-e2e ok');
