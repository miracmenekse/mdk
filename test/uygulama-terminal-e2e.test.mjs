// Kapı: story 258 — Epic orta bölmesinde gerçek terminal (xterm.js) ve içinde Claude Code.
// Gerçek Claude yerine sahte `claude` betiği (MDK_CLAUDE). Electron ikilisi yoksa ya da macOS dışındaysa atlanır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-terminal-e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n\nİŞ DOSYASI GÖVDESİ\n');
commit(R, 'ilk');

// Sahte claude: her başlangıcı kayda yazar, argümanları basar, boyut değişimini ve yazılanı bildirir.
const KAYIT = join(R, '.sahte-claude.log');
const SAHTE = join(R, '.sahte-claude');
writeFileSync(SAHTE, `#!/usr/bin/env node
require('fs').appendFileSync(${JSON.stringify(KAYIT)}, JSON.stringify(process.argv.slice(2)) + '\\n');
process.stdout.write('SAHTE CLAUDE ' + process.argv.slice(2).join(' ') + '\\r\\n');
process.stdout.write('BOYUT ' + process.stdout.columns + '\\r\\n');
process.stdout.on('resize', () => process.stdout.write('BOYUT ' + process.stdout.columns + '\\r\\n'));
process.stdin.on('data', (d) => process.stdout.write('ALDIM: ' + String(d).trim() + '\\r\\n'));
`);
chmodSync(SAHTE, 0o755);
const baslangiclar = () => { try { return readFileSync(KAYIT, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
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
  const kayitBekle = async (kosul, ad) => { for (let i = 0; i < 80; i++) { if (kosul(kayit())) return; await uyu(250); } throw new Error('sahteye ulaşmadı: ' + ad + ' · kayıt: ' + JSON.stringify(kayit())); };
  const isGonder = (metin) => degerlendir(`(() => { document.getElementById('istek-metin').value = ${JSON.stringify(metin)}; document.querySelector('#istek [type=submit]').click(); })()`);
  const panoyaDon = async () => { await degerlendir(`document.querySelector('[data-ekran="pano"]').click()`); await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'Pano'); };

  const terminalMetni = `(document.querySelector('#orta .xterm-rows')?.innerText ?? '')`;
  const boyutlar = async () => [...String(await degerlendir(terminalMetni)).matchAll(/BOYUT (\d+)/g)].map((m) => Number(m[1]));
  await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'istek kutusu');

  // Senaryo 1: Pano'dan iş gönderilince Epic açılır, orta bölmede Claude terminali başlar (plan modu, ilk istem)
  const once = epicNolari();
  await degerlendir(`(() => { document.getElementById('istek-metin').value = 'Terminal deneme işi'; document.querySelector('#istek [type=submit]').click(); })()`);
  await bekle(`!!document.querySelector('#orta .xterm')`, 'terminal ortada');
  const yeni = epicNolari().find((n) => !once.includes(n));
  assert.ok(yeni, 'yeni Epic');
  await bekle(`!!document.querySelector('.epic-sec.secili[data-epic="${yeni}"]')`, 'yeni Epic seçili');
  await bekle(`${terminalMetni}.includes('SAHTE CLAUDE')`, 'claude terminalde başladı');
  const t1 = await degerlendir(terminalMetni);
  assert.match(t1, /--permission-mode plan/);
  assert.match(t1, new RegExp(`Epic ${yeni}`), 'ilk istem Epic no\'sunu içerir');
  assert.equal(baslangiclar().length, 1);
  // terminal orta bölmenin genişliğini kullanır (dar sabit kutu değil)
  const genislik = await degerlendir(`document.querySelector('#orta .xterm').getBoundingClientRect().width / document.getElementById('orta').getBoundingClientRect().width`);
  assert.ok(genislik > 0.85, 'terminal orta bölmeyi doldurur: ' + genislik);

  // Yazılanlar Claude'a gider (klavye: xterm'in gizli yazma alanı)
  await degerlendir(`document.querySelector('#orta .xterm-helper-textarea').focus()`);
  await gonder('Input.insertText', { text: 'merhaba' });
  await gonder('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await gonder('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await bekle(`${terminalMetni}.includes('ALDIM: merhaba')`, 'yazılan claude\'a ulaştı');

  // Senaryo 2: pencere (terminal kutusu) daralınca terminal yeni boyuta uyar (claude yeni sütun sayısını görür)
  const ilkBoyut = (await boyutlar()).at(-1);
  // Electron CDP'de Browser.setWindowBounds yok: pencere küçülünce olan şey (terminal kutusunun daralması) doğrudan yapılır
  await degerlendir(`document.getElementById('terminal-kap').style.width = '55%'`);
  await bekle(`(() => { const b = [...${terminalMetni}.matchAll(/BOYUT (\\d+)/g)].map((m) => Number(m[1])); return b.length > 1 && b.at(-1) !== ${ilkBoyut}; })()`, 'yeni boyut claude\'a ulaştı');
  assert.ok((await boyutlar()).at(-1) < ilkBoyut, 'daralan pencerede sütun azalır');

  // Senaryo 3: oturumu olan Epic'te iş dosyası kapalı durur, tıklanınca açılır
  assert.equal(await degerlendir(`document.querySelector('#orta .is-katla').open`), false, 'iş dosyası kapalı');
  await degerlendir(`(() => { const d = document.querySelector('#orta .is-katla'); (d.querySelector('summary') || d.shadowRoot?.querySelector('summary')).click(); })()`);
  await bekle(`document.querySelector('#orta .is-katla').open`, 'iş dosyası açıldı');

  // Ekrandan çıkıp dönünce terminal yeniden bağlanır: önceki çıktı görünür, claude yeniden başlamaz (story 257 senaryo 3)
  await degerlendir(`document.querySelector('[data-ekran="pano"]').click()`);
  await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'Pano');
  await degerlendir(`document.querySelector('.epic-sec[data-epic="${yeni}"]').click()`);
  await bekle(`${terminalMetni}.includes('ALDIM: merhaba')`, 'önceki çıktı geri geldi');
  assert.equal(baslangiclar().length, 1, 'claude yeniden başlamadı');
  assert.equal(String(await degerlendir(terminalMetni)).split('SAHTE CLAUDE').length - 1, 1, 'çıktı çoğalmadı');

  // Oturumu olmayan Epic'te "Oturumu aç" terminali başlatır
  await degerlendir(`document.querySelector('.epic-sec[data-epic="7"]').click()`);
  await bekle(`!!document.querySelector('[data-oturum-ac]')`, 'Oturumu aç düğmesi');
  await degerlendir(`document.querySelector('[data-oturum-ac]').click()`);
  await bekle(`${terminalMetni}.includes('Epic 7')`, 'Epic 7 terminali');
  assert.equal(baslangiclar().length, 2);
  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol hatası olmamalı');

  ws.close();
} finally {
  c.kill();
  await uyu(300);
}

console.log('uygulama-terminal-e2e ok');
