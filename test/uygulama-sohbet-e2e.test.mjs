// Kapı: story 252 — sohbet ekranı gerçek pencerede. Gerçek Claude yerine sahte query modülü (MDK_OTURUM_SAHTE).
// Electron ikilisi yoksa ya da macOS dışındaysa atlanır (çıkış 0, "atlandı" basar). Bu Mac'te gerçek koşar.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-sohbet-e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n\n## Hazır çözüm\n- Aranan: x; bulunan: y\n');
commit(R, 'ilk');

// Sahte query: kararları ve iletileri kayıt dosyasına yazar.
const KAYIT = join(R, '.sahte-kayit.json');
const SAHTE = join(R, '.sahte-sorgu.mjs');
writeFileSync(SAHTE, `
import { writeFileSync } from 'node:fs';
const kayit = { iletiler: [], kararlar: {}, mod: null, durdu: false };
const yaz = () => writeFileSync(${JSON.stringify(KAYIT)}, JSON.stringify(kayit));
export function query({ prompt, options }) {
  const girdi = prompt[Symbol.asyncIterator]();
  async function* akis() {
    const ilk = await girdi.next(); kayit.iletiler.push(ilk.value?.message?.content); yaz();
    yield { type: 'system', subtype: 'init', session_id: 'sahte-1' };
    yield { type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Merhaba ' } } };
    yield { type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'planlayıcı' } } };
    yield { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: 'epic/7/is.md' } }] } };
    const s = { signal: new AbortController().signal };
    kayit.kararlar.soru = await options.canUseTool('AskUserQuestion', { questions: [{ question: 'Hangi ekran?', options: [{ label: 'Pano', description: 'a' }, { label: 'Epic', description: 'b' }] }] }, s); yaz();
    kayit.kararlar.izin = await options.canUseTool('Bash', { command: 'npm test' }, s); yaz();
    kayit.kararlar.plan = await options.canUseTool('ExitPlanMode', { plan: '# Plan\\n1. ilk adım\\n\\n- [ ] 2. Pencere story\\n  - Kabul: Verilen a, olunca b, beklenen c\\n  - Ne: x.mjs\\n  - Kapı: node -e 0\\n' }, s); yaz();
    const ikinci = await girdi.next(); if (!ikinci.done) kayit.iletiler.push(ikinci.value?.message?.content); yaz();
    yield { type: 'result', subtype: 'success', total_cost_usd: 0.05, session_id: 'sahte-1' };
    await new Promise(() => {}); // oturum açık kalır (durdurulana kadar)
  }
  const it = akis();
  it.setPermissionMode = async (m) => { kayit.mod = m; yaz(); };
  it.interrupt = async () => { kayit.durdu = true; yaz(); };
  return it;
}
`);
const kayit = () => { try { return JSON.parse(readFileSync(KAYIT, 'utf8')); } catch { return { iletiler: [], kararlar: {} }; } };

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
  const bekle = async (ifade, ad) => { for (let i = 0; i < 60; i++) { if (await degerlendir(ifade)) return; await uyu(250); } throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 600)) + ' · hatalar: ' + JSON.stringify(hatalar)); };
  const kayitBekle = async (kosul, ad) => { for (let i = 0; i < 60; i++) { if (kosul(kayit())) return; await uyu(250); } throw new Error('sahteye ulaşmadı: ' + ad + ' · kayıt: ' + JSON.stringify(kayit())); };

  await bekle(`!!(window.mdk && window.mdk.oturum && document.getElementById('orta'))`, 'oturum köprüsü');
  // Sohbet orta bölmeye kurulur ve oturum açılır (Pano bağlantısı story 253'te)
  await degerlendir(`import('./sohbet.mjs').then((m) => { window.__bag = m.sohbetBagla({ kap: document.getElementById('orta'), mdk: window.mdk, epic: 7 }); return window.mdk.oturum.ac({ epic: 7, istem: 'Epic 7 planla' }); }).then(() => true)`);
  await kayitBekle((k) => k.iletiler[0] === 'Epic 7 planla', 'ilk istem');

  // Senaryo 1: yanıt canlı akar, araç kısa satırla görünür
  await bekle(`document.getElementById('orta').innerText.includes('Merhaba planlayıcı')`, 'akan yanıt');
  await bekle(`document.getElementById('orta').innerText.includes('Read')`, 'araç satırı');

  // Senaryo 2: soru kartı; seçenek düğmesi cevabı gönderir, kart yanıtlandı olur
  await bekle(`!!document.querySelector('[data-soru] [data-secenek]')`, 'soru kartı');
  await degerlendir(`[...document.querySelectorAll('[data-secenek]')].find((b) => b.textContent.includes('Epic')).click()`);
  await kayitBekle((k) => k.kararlar.soru, 'soru cevabı');
  assert.deepEqual(kayit().kararlar.soru.updatedInput.answers, { 'Hangi ekran?': 'Epic' });
  await bekle(`!!document.querySelector('[data-soru].yanitlandi, .yanitlandi[data-soru]')`, 'kart yanıtlandı');

  // Senaryo 3: izin kartı; "İzin ver" kararı Claude'a gider
  await bekle(`!!document.querySelector('[data-izin]')`, 'izin kartı');
  await degerlendir(`[...document.querySelectorAll('[data-izin] button')].find((b) => b.textContent.includes('İzin ver')).click()`);
  await kayitBekle((k) => k.kararlar.izin, 'izin kararı');
  assert.equal(kayit().kararlar.izin.behavior, 'allow');

  // Senaryo 4: plan kartı; "Planı onayla" çalışır (story 255'ten beri tek onay: story'ler PLAN.md'ye Kabul onaylı yazılır)
  await bekle(`!!document.querySelector('[data-plan] pre')`, 'plan kartı');
  assert.match(await degerlendir(`document.querySelector('[data-plan] pre').textContent`), /1\. ilk adım/);
  await bekle(`[...document.querySelectorAll('[data-plan] button')].some((b) => b.textContent.includes('Yorum yaz'))`, 'yorum düğmesi');
  await degerlendir(`[...document.querySelectorAll('[data-plan] button')].find((b) => b.textContent.includes('Planı onayla')).click()`);
  await kayitBekle((k) => k.kararlar.plan, 'plan kararı');
  assert.equal(kayit().kararlar.plan.behavior, 'allow');
  assert.equal(kayit().kararlar.plan.updatedPermissions?.[0]?.mode, 'auto', 'onayla Auto moda geçer');
  await bekle(`document.getElementById('sohbet-mod').value === 'auto'`, 'mod seçici Otomatik');
  await bekle(`document.getElementById('orta').innerText.includes('Plan onaylandı · 1 story yazıldı')`, 'tek onay satırı');
  assert.match(readFileSync(join(R, 'PLAN.md'), 'utf8'), /- \[ \] 2\. Pencere story\n  - Kabul: [^\n]*\n  - Kabul onayı: evet/, 'tek onay: story PLAN.md\'ye Kabul onaylı yazılır');

  // Senaryo 5: yazma kutusundan mesaj sohbete eklenir ve Claude'a gider
  await degerlendir(`(() => { document.getElementById('sohbet-metin').value = 'Story taslağını kısalt'; [...document.querySelectorAll('#orta button')].find((b) => b.textContent.trim() === 'Gönder').click(); })()`);
  await kayitBekle((k) => k.iletiler[1] === 'Story taslağını kısalt', 'ikinci ileti');
  await bekle(`document.getElementById('orta').innerText.includes('Story taslağını kısalt')`, 'mesaj sohbette');

  // Senaryo 6: mod seçici oturumun modunu değiştirir
  await degerlendir(`(() => { const s = document.getElementById('sohbet-mod'); s.value = 'acceptEdits'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await kayitBekle((k) => k.mod === 'acceptEdits', 'mod değişimi');

  // Senaryo 7: "Durdur" Claude'u durdurur
  await degerlendir(`[...document.querySelectorAll('#orta button')].find((b) => b.textContent.includes('Durdur')).click()`);
  await kayitBekle((k) => k.durdu === true, 'durdurma');

  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol hatası olmamalı');
  ws.close();
} finally {
  c.kill();
  await uyu(300);
}

console.log('uygulama-sohbet-e2e ok');
