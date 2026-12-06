// Kapı: story 253 — Pano'dan iş gönderilince Epic açılır ve plan modunda Claude oturumu başlar; Devam et / Oturumu aç.
// Epic 64'ten beri oturum Claude Code terminalinde (story 258). Gerçek Claude yerine sahte `claude` betiği (MDK_CLAUDE).
// Electron yoksa ya da macOS dışındaysa atlanır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-oturum-e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');

// Sahte claude: her başlangıcı kayda yazar; ilk istemde "HATA" varsa başlatma hatası basıp çıkar; "cik" yazılınca çıkar.
const KAYIT = join(R, '.sahte-claude.log');
const SAHTE = join(R, '.sahte-claude');
writeFileSync(SAHTE, `#!/usr/bin/env node
const a = process.argv.slice(2);
require('fs').appendFileSync(${JSON.stringify(KAYIT)}, JSON.stringify(a) + '\\n');
if (a.join(' ').includes('HATA')) { process.stdout.write('Claude Code bulunamadı\\r\\n'); process.exit(1); }
process.stdout.write('Planlayıcı hazır ' + a.join(' ') + '\\r\\n');
process.stdin.on('data', (d) => { if (String(d).trim() === 'cik') process.exit(0); });
`);
chmodSync(SAHTE, 0o755);
const acilislar = () => { try { return readFileSync(KAYIT, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const deger = (a, ad) => (a.includes(ad) ? a[a.indexOf(ad) + 1] : null);
const epicNolari = () => [...readFileSync(join(R, 'PLAN.md'), 'utf8').matchAll(/^## Epic (\d+)/gm)].map((m) => Number(m[1]));

const PORT = 9400 + Math.floor(Math.random() * 400);
const kullanici = join(R, '.electron-veri');
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${kullanici}`], { cwd: join(KOK, 'uygulama'), env: { ...process.env, MDK_PROJE: R, MDK_CLAUDE: SAHTE }, stdio: 'ignore' });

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
  };
  await new Promise((coz) => (ws.onopen = coz));
  const gonder = (method, params = {}) => new Promise((coz) => { const i = ++id; bek.set(i, coz); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000); });
  ws.onclose = () => { for (const [i, coz] of bek) { bek.delete(i); coz({}); } };
  await gonder('Runtime.enable');
  const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const bekle = async (ifade, ad) => { for (let i = 0; i < 80; i++) { if (await degerlendir(ifade)) return; await uyu(250); } throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 600)) + ' · hatalar: ' + JSON.stringify(hatalar)); };

  const terminalMetni = `(document.querySelector('#orta .xterm-rows')?.innerText ?? '')`;
  const kayitBekle = async (kosul, ad) => { for (let i = 0; i < 80; i++) { if (kosul(acilislar())) return; await uyu(250); } throw new Error('sahteye ulaşmadı: ' + ad + ' · kayıt: ' + JSON.stringify(acilislar())); };
  const isGonder = (metin) => degerlendir(`(() => { document.getElementById('istek-metin').value = ${JSON.stringify(metin)}; document.querySelector('#istek [type=submit]').click(); })()`);
  const panoyaDon = async () => { await degerlendir(`document.querySelector('[data-ekran="pano"]').click()`); await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'Pano'); };

  await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'istek kutusu');

  // Senaryo 1: iş gönderilir → Epic oluşur, uygulama o Epic'e geçer, terminalde plan modunda Claude başlar
  const once = epicNolari();
  await isGonder('Terminalden gelen deneme işi');
  await kayitBekle((k) => k.length >= 1, 'ilk oturum');
  const yeni = epicNolari().find((n) => !once.includes(n));
  assert.ok(yeni, "PLAN'a yeni Epic eklendi");
  const ilk = acilislar()[0];
  assert.equal(deger(ilk, '--permission-mode'), 'plan', 'plan modunda');
  assert.equal(deger(ilk, '--resume'), null, 'yeni oturum');
  const kimlik = deger(ilk, '--session-id');
  assert.ok(kimlik, 'kimlik baştan verilir');
  assert.match(ilk.at(-1), new RegExp(`Epic ${yeni}\\b`), "istem Epic no'sunu içerir");
  assert.match(ilk.at(-1), new RegExp(`epic/${yeni}/is\\.md`), "istem is.md'yi içerir");
  await bekle(`!!document.querySelector('.epic-sec.secili[data-epic="${yeni}"]')`, 'yeni Epic seçili');
  await bekle(`${terminalMetni}.includes('Planlayıcı hazır')`, 'terminal ortada');

  // Senaryo 2: Claude kapandıktan sonra "Devam et" → aynı oturum (--resume kayıtlı kimlik)
  await degerlendir(`document.querySelector('#orta .xterm-helper-textarea').focus()`);
  await gonder('Input.insertText', { text: 'cik' });
  await gonder('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await gonder('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await bekle(`${terminalMetni}.includes('Claude kapandı')`, 'claude kapandı');
  await panoyaDon();
  await degerlendir(`document.querySelector('.epic-sec[data-epic="${yeni}"]').click()`);
  await bekle(`!!document.querySelector('[data-oturum-devam]')`, 'Devam et düğmesi');
  await degerlendir(`document.querySelector('[data-oturum-devam]').click()`);
  await kayitBekle((k) => k.length >= 2, 'devam açılışı');
  assert.equal(deger(acilislar()[1], '--resume'), kimlik, 'kaydedilen oturum sürer');

  // Senaryo 3: oturumu olmayan Epic'te "Oturumu aç" → yeni oturum
  await degerlendir(`document.querySelector('.epic-sec[data-epic="7"]').click()`);
  await bekle(`!!document.querySelector('[data-oturum-ac]')`, 'Oturumu aç düğmesi');
  assert.equal(await degerlendir(`!!document.querySelector('[data-oturum-devam]')`), false, 'oturumu yoksa Devam et yok');
  await degerlendir(`document.querySelector('[data-oturum-ac]').click()`);
  await kayitBekle((k) => k.length >= 3, 'yeni açılış');
  assert.equal(deger(acilislar()[2], '--resume'), null);
  assert.match(acilislar()[2].at(-1), /Epic 7\b/);

  // Senaryo 4: oturum başlatılamıyor → Epic yine oluşur, terminalde anlaşılır hata
  await panoyaDon();
  const once2 = epicNolari();
  await isGonder('HATA denemesi');
  await kayitBekle((k) => k.length >= 4, 'hatalı açılış');
  assert.equal(epicNolari().length, once2.length + 1, 'Epic yine oluşur');
  await bekle(`${terminalMetni}.includes('Claude Code bulunamadı')`, 'hata iletisi terminalde');

  ws.close();
} finally {
  c.kill();
  await uyu(300);
}

console.log('uygulama-oturum-e2e ok');
