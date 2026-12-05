// Kapı: story 253 — Pano'dan iş gönderilince Epic açılır ve sohbette plan modunda oturum başlar; Devam et / Oturumu aç.
// Gerçek Claude yerine sahte query modülü (MDK_OTURUM_SAHTE). Electron yoksa ya da macOS dışındaysa atlanır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// Sahte query: her açılışı (ilk istem + resume) kayda yazar; istemde "HATA" geçerse başlatma hatası atar.
const KAYIT = join(R, '.sahte-kayit.json');
const SAHTE = join(R, '.sahte-sorgu.mjs');
writeFileSync(SAHTE, `
import { writeFileSync } from 'node:fs';
const kayit = { acilislar: [] };
const yaz = () => writeFileSync(${JSON.stringify(KAYIT)}, JSON.stringify(kayit));
export function query({ prompt, options }) {
  const girdi = prompt[Symbol.asyncIterator]();
  const acilis = { resume: options.resume ?? null, mod: options.permissionMode, istem: null };
  kayit.acilislar.push(acilis); yaz();
  async function* akis() {
    const ilk = await girdi.next(); acilis.istem = ilk.value?.message?.content; yaz();
    if (String(acilis.istem).includes('HATA')) throw new Error('Claude Code bulunamadı');
    const kimlik = options.resume || 'sahte-' + kayit.acilislar.length;
    yield { type: 'system', subtype: 'init', session_id: kimlik };
    yield { type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Planlayıcı hazır ' + kayit.acilislar.length } } };
    yield { type: 'result', subtype: 'success', total_cost_usd: 0.01, session_id: kimlik };
    await new Promise(() => {});
  }
  const it = akis();
  it.setPermissionMode = async () => {};
  it.interrupt = async () => {};
  return it;
}
`);
const kayit = () => { try { return JSON.parse(readFileSync(KAYIT, 'utf8')); } catch { return { acilislar: [] }; } };
const epicNolari = () => [...readFileSync(join(R, 'PLAN.md'), 'utf8').matchAll(/^## Epic (\d+)/gm)].map((m) => Number(m[1]));

const PORT = 9400 + Math.floor(Math.random() * 400);
const kullanici = join(R, '.electron-veri');
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${kullanici}`], { cwd: join(KOK, 'uygulama'), env: { ...process.env, MDK_PROJE: R, MDK_OTURUM_SAHTE: SAHTE }, stdio: 'ignore' });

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
  const isGonder = (metin) => degerlendir(`(() => { document.getElementById('istek-metin').value = ${JSON.stringify(metin)}; document.querySelector('#istek button[type=submit]').click(); })()`);
  const panoyaDon = async () => { await degerlendir(`document.querySelector('[data-pano]').click()`); await bekle(`!!document.getElementById('istek-metin')`, 'Pano'); };

  await bekle(`!!document.getElementById('istek-metin')`, 'istek kutusu');

  // Senaryo 1: iş gönderilir → Epic oluşur, uygulama o Epic'e geçer, sohbette plan modunda oturum başlar
  const once = epicNolari();
  await isGonder('Sohbetten gelen deneme işi');
  await kayitBekle((k) => k.acilislar[0]?.istem, 'ilk oturum');
  const yeni = epicNolari().find((n) => !once.includes(n));
  assert.ok(yeni, "PLAN'a yeni Epic eklendi");
  const ilk = kayit().acilislar[0];
  assert.equal(ilk.mod, 'plan', 'plan modunda');
  assert.equal(ilk.resume, null, 'yeni oturum');
  assert.match(ilk.istem, new RegExp(`Epic ${yeni}\\b`), "istem Epic no'sunu içerir");
  assert.match(ilk.istem, new RegExp(`epic/${yeni}/is\\.md`), "istem is.md'yi içerir");
  await bekle(`!!document.querySelector('.epic-sec.secili[data-epic="${yeni}"]')`, 'yeni Epic seçili');
  await bekle(`document.getElementById('orta').innerText.includes('Planlayıcı hazır 1')`, 'sohbet ortada');
  await bekle(`!!document.getElementById('sohbet-metin')`, 'yazma kutusu');

  // Senaryo 2: oturumu olan Epic'te "Devam et" → aynı oturum (resume)
  await panoyaDon();
  await degerlendir(`document.querySelector('.epic-sec[data-epic="${yeni}"]').click()`);
  await bekle(`!!document.querySelector('[data-oturum-devam]')`, 'Devam et düğmesi');
  await degerlendir(`document.querySelector('[data-oturum-devam]').click()`);
  await kayitBekle((k) => k.acilislar.length >= 2, 'devam açılışı');
  assert.equal(kayit().acilislar[1].resume, 'sahte-1', 'kaydedilen oturum sürer');

  // Senaryo 3: oturumu olmayan Epic'te "Oturumu aç" → yeni oturum
  await degerlendir(`document.querySelector('.epic-sec[data-epic="7"]').click()`);
  await bekle(`!!document.querySelector('[data-oturum-ac]')`, 'Oturumu aç düğmesi');
  assert.equal(await degerlendir(`!!document.querySelector('[data-oturum-devam]')`), false, 'oturumu yoksa Devam et yok');
  await degerlendir(`document.querySelector('[data-oturum-ac]').click()`);
  await kayitBekle((k) => k.acilislar.length >= 3 && k.acilislar[2].istem, 'yeni açılış');
  assert.equal(kayit().acilislar[2].resume, null);
  assert.match(kayit().acilislar[2].istem, /Epic 7\b/);

  // Senaryo 4: oturum başlatılamıyor → Epic yine oluşur, sohbette anlaşılır hata
  await panoyaDon();
  const once2 = epicNolari();
  await isGonder('HATA denemesi');
  await kayitBekle((k) => k.acilislar.length >= 4, 'hatalı açılış');
  assert.equal(epicNolari().length, once2.length + 1, 'Epic yine oluşur');
  await bekle(`document.getElementById('orta').innerText.includes('Claude Code bulunamadı')`, 'hata iletisi sohbette');

  ws.close();
} finally {
  c.kill();
  await uyu(300);
}

console.log('uygulama-oturum-e2e ok');
