// Kapı: story 270 — etki krokisi gerçek uygulamada açılır.
// Gerçek Electron penceresi + geçici proje klasörü; iframe adresleri Node fetch ile sunucudan doğrulanır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-etki-iframe atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = [
  'Görev kod: m/a',
  '',
  '## Epic 20 — Etkisiz Epic',
  '- Durum: analiz',
  '',
  '## Epic 21 — Etki Krokisi',
  '- Durum: analiz',
  '- Etki: etki/x.html',
  '',
].join('\n');

const KROKI = [
  '<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Kroki</title></head><body>',
  '<figure><figcaption>Önce</figcaption><svg id="once" viewBox="0 0 100 50"><rect width="100" height="50"/></svg></figure>',
  '<figure><figcaption>Sonra</figcaption><svg id="sonra" viewBox="0 0 100 50"><circle cx="25" cy="25" r="20"/></svg></figure>',
  '</body></html>',
].join('\n');

const R = depo({ 'PLAN.md': PLAN, 'etki/x.html': KROKI });
commit(R, 'ilk');

const PORT = 9400 + Math.floor(Math.random() * 400);
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
mkdirSync(join(R, '.claude-projeler'), { recursive: true });

const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(R, '.electron-veri')}`], {
  cwd: join(KOK, 'uygulama'),
  env: { ...process.env, MDK_PROJE: R, MDK_CLAUDE: SAHTE_CLAUDE, CLAUDE_PROJECTS: join(R, '.claude-projeler') },
  stdio: 'ignore',
});

const sayfaBul = async () => {
  for (let i = 0; i < 80; i++) {
    try {
      const s = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page');
      if (s) return s;
    } catch {}
    await uyu(250);
  }
  throw new Error('pencere açılmadı');
};

let ws = null;
try {
  ws = new WebSocket((await sayfaBul()).webSocketDebuggerUrl);
  let id = 0;
  const bek = new Map();
  const istisnalar = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') {
      istisnalar.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    }
  };
  await new Promise((coz) => (ws.onopen = coz));
  const gonder = (method, params = {}) => new Promise((coz) => {
    const i = ++id;
    bek.set(i, coz);
    ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000);
  });
  ws.onclose = () => { for (const [, coz] of bek) coz({}); bek.clear(); };
  await gonder('Runtime.enable');

  const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const bekle = async (ifade, ad) => {
    for (let i = 0; i < 120; i++) {
      if (await degerlendir(ifade)) return;
      await uyu(100);
    }
    const ekran = await degerlendir('document.body?.innerText || ""');
    throw new Error(`beklenen olmadı: ${ad} · ekran: ${JSON.stringify(String(ekran).slice(0, 700))} · istisnalar: ${JSON.stringify(istisnalar)}`);
  };

  // Senaryo 1 (sınır): etki satırı olmayan Epic'te "Etki krokisi" düğmesi görünmez
  await bekle(`!!document.querySelector('#sol [data-epic="20"]')`, 'Epic 20 satırı');
  await degerlendir(`document.querySelector('#sol [data-epic="20"]').click()`);
  await bekle(`!!document.querySelector('#sol [data-epic="20"].secili')`, 'Epic 20 açılır');
  assert.equal(await degerlendir(`!!document.querySelector('#sag button[data-etki]')`), false, 'etki yokken "Etki krokisi" düğmesi görünmez');

  // Senaryo 1: etki krokisi olan Epic'te "Etki krokisi"ne basılınca orta bölmede iki iframe panel sunucusundan yüklenir
  await bekle(`!!document.querySelector('#sol [data-epic="21"]')`, 'Epic 21 satırı');
  await degerlendir(`document.querySelector('#sol [data-epic="21"]').click()`);
  await bekle(`!!document.querySelector('#sag button[data-etki]')`, '"Etki krokisi" düğmesi');

  const taban = await degerlendir(`String(window.mdk?.taban ?? '')`);
  assert.ok(taban.startsWith('http://127.0.0.1:'), 'window.mdk.taban yerel panel sunucusuyla başlar: ' + JSON.stringify(taban));

  await degerlendir(`document.querySelector('#sag button[data-etki]').click()`);
  await bekle(`document.querySelectorAll('#orta iframe').length === 2`, 'orta bölmede iki etki iframe');

  const srcs = await degerlendir(`[...document.querySelectorAll('#orta iframe')].map((f) => f.getAttribute('src'))`);
  assert.equal(Array.isArray(srcs), true, 'iframe src listesi okunur');
  assert.equal(srcs.length, 2, 'tam iki iframe vardır');
  for (const s of srcs) {
    assert.ok(!/^file:/.test(s), 'iframe src file:// olmaz, panel sunucusundan gelir: ' + s);
  }
  const onceRe = /^http:\/\/127\.0\.0\.1:\d+\/dosya\?yol=etki%2Fx\.html&goster=once$/;
  const sonraRe = /^http:\/\/127\.0\.0\.1:\d+\/dosya\?yol=etki%2Fx\.html&goster=sonra$/;
  const onceSrc = srcs.find((s) => onceRe.test(s));
  const sonraSrc = srcs.find((s) => sonraRe.test(s));
  assert.ok(onceSrc, 'Önce iframe src panel sunucusundan ve goster=once: ' + JSON.stringify(srcs));
  assert.ok(sonraSrc, 'Sonra iframe src panel sunucusundan ve goster=sonra: ' + JSON.stringify(srcs));

  const onceYanit = await fetch(onceSrc);
  assert.equal(onceYanit.status, 200, 'Önce adresi 200 döner');
  const onceHtml = await onceYanit.text();
  assert.match(onceHtml, /body > figure:has\(#once\)/, 'Önce yalnız kendi (#once) figürünü gösterir');
  assert.doesNotMatch(onceHtml, /body > figure:has\(#sonra\)/, 'Önce #sonra figürünü göstermez');
  assert.match(onceHtml, /id="once"/, 'Önce içeriği silinmez');
  assert.match(onceHtml, /id="sonra"/, 'Sonra figürü de yanıtta kalır');

  const sonraYanit = await fetch(sonraSrc);
  assert.equal(sonraYanit.status, 200, 'Sonra adresi 200 döner');
  const sonraHtml = await sonraYanit.text();
  assert.match(sonraHtml, /body > figure:has\(#sonra\)/, 'Sonra yalnız kendi (#sonra) figürünü gösterir');
  assert.doesNotMatch(sonraHtml, /body > figure:has\(#once\)/, 'Sonra #once figürünü göstermez');
  assert.match(sonraHtml, /id="once"/, 'Önce figürü de yanıtta kalır');
  assert.match(sonraHtml, /id="sonra"/, 'Sonra içeriği silinmez');

  // Senaryo 2: sayfanın güvenlik kuralı yalnız 127.0.0.1 çerçevesine izin verir, başka dış kaynağa izin vermez
  const csp = await degerlendir(`document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || ''`);
  assert.ok(typeof csp === 'string' && csp.trim() !== '', 'sayfada CSP meta kuralı vardır');
  assert.ok(csp.includes('frame-src http://127.0.0.1:*'), 'CSP frame-src yalnız yerel panel sunucusuna izin verir: ' + JSON.stringify(csp));

  const yonergeler = csp.split(';').map((y) => y.trim()).filter(Boolean);
  const cerceve = yonergeler.find((y) => /^frame-src\b/.test(y));
  assert.ok(cerceve, 'CSP frame-src yönergesi bulunur');
  const kaynaklar = cerceve.split(/\s+/).slice(1);
  assert.ok(kaynaklar.length > 0, 'frame-src en az bir kaynak taşır');
  for (const k of kaynaklar) {
    assert.ok(/^http:\/\/127\.0\.0\.1:(\*|\d+)$/.test(k), 'frame-src yalnız yerel 127.0.0.1 kaynağına izin verir: ' + k);
  }
  const tumKaynaklar = yonergeler.flatMap((y) => y.split(/\s+/).slice(1));
  assert.equal(tumKaynaklar.includes('*'), false, 'CSP\'de tek başına * kaynağı yoktur');

  assert.deepEqual(istisnalar.filter(Boolean), [], 'çalışma zamanı JS hatası olmamalı');
} finally {
  try { ws?.close(); } catch {}
  c.kill();
  await uyu(300);
}

console.log('uygulama-etki-iframe ok');
