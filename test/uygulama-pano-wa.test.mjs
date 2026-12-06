// Kapı: story 275 — Pano ve menü Web Awesome ile: yükleme, bildirim, titremesiz yenileme.
// Saf HTML vakaları (panoHtml, panoKartlarHtml, panoIskeletHtml, menuHtml) + gerçek Electron penceresinde uçtan uca.
// Electron ikilisi yoksa ya da macOS dışındaysa gerçek pencere bölümü atlanır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const pano = await import('../uygulama/ekran/pano.mjs');
const { menuHtml } = await import('../uygulama/ekran/menu.mjs');

const VERI = { onayBekleyen: [{ no: 7, ad: 'Deneme', story: 1, senaryo: 2 }], kosular: [], maliyet: '1,00 $', olaylar: [{ mesaj: 'ilk', tarih: '2026-12-06' }] };

// Senaryo 1: istek kutusu wa-input, düğme wa-button (submit), kartlar wa-card
{
  const h = pano.panoHtml(VERI);
  assert.match(h, /<wa-(input|textarea)\b[^>]*id=["']istek-metin["']/, 'Senaryo 1: istek kutusu wa-input/wa-textarea');
  assert.match(h, /<wa-button\b[^>]*type=["']submit["']/, 'Senaryo 1: gönder düğmesi wa-button submit');
  assert.doesNotMatch(h, /<input\b|<button\b/i, 'Senaryo 1: yerel input/button kalmaz');
  const k = pano.panoKartlarHtml(VERI);
  assert.equal((k.match(/<wa-card\b/g) || []).length, 4, 'Senaryo 1: dört kart wa-card');
  assert.match(k, /Onay bekleyenler/, 'Senaryo 1: kart başlığı korunur');
}

// Senaryo 5: ilk yükleme iskeleti: wa-skeleton'lu kartlar
{
  assert.equal(typeof pano.panoIskeletHtml, 'function', 'Senaryo 5: panoIskeletHtml dışa aktarılır');
  const s = pano.panoIskeletHtml();
  assert.ok((s.match(/<wa-skeleton\b/g) || []).length >= 3, 'Senaryo 5: en az üç wa-skeleton');
}

// Senaryo 6: menü düğmeleri wa-button, seçili olan vurgulu ve aria-current
{
  const m = menuHtml('depo');
  const dugmeler = [...m.matchAll(/<wa-button\b([^>]*)>/g)].map((x) => x[1]);
  assert.equal(dugmeler.length, 5, 'Senaryo 6: beş menü wa-button');
  assert.doesNotMatch(m, /<button\b/, 'Senaryo 6: yerel button kalmaz');
  const secili = dugmeler.filter((a) => /aria-current=["']page["']/.test(a));
  assert.equal(secili.length, 1, 'Senaryo 6: tek seçili öğe');
  assert.match(secili[0], /data-ekran=["']depo["']/, 'Senaryo 6: seçili öğe depo');
  assert.match(secili[0], /appearance=["']filled["']/, 'Senaryo 6: seçili öğe vurgulu (filled)');
}

// ---------------------------------------------------------------------------
// Gerçek Electron penceresi
// ---------------------------------------------------------------------------
const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-pano-wa gerçek pencere bölümü atlandı (Electron ikilisi yok ya da macOS değil)');
  console.log('uygulama-pano-wa ok');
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

const SINIR = setTimeout(() => { console.error('uygulama-pano-wa: 240 sn sınırı aşıldı'); process.exit(1); }, 240000);
SINIR.unref();

const PORT = 9400 + Math.floor(Math.random() * 400);
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(R, '.electron-veri')}`], {
  cwd: join(KOK, 'uygulama'),
  env: { ...process.env, MDK_CLAUDE: SAHTE_CLAUDE, MDK_PROJE: R, MDK_OTURUM_SAHTE: SAHTE },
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
    throw new Error(`beklenen olmadı: ${ad} · orta: ${JSON.stringify(String(await degerlendir('document.getElementById("orta")?.innerText || ""')).slice(0, 400))} · istisnalar: ${JSON.stringify(hatalar)}`);
  };
  const sayi = () => (readFileSync(join(R, 'PLAN.md'), 'utf8').match(/^## Epic /gm) || []).length;

  await bekle(`!!document.querySelector('#istek-metin') && !!document.querySelector('#pano-kartlar wa-card')`, 'Pano çizildi');
  await bekle(`(!!customElements.get('wa-input') || !!customElements.get('wa-textarea')) && !!customElements.get('wa-card')`, 'bileşenler tanımlı');

  // Senaryo 1: gerçek pencerede de Web Awesome bileşenleri
  assert.match(await degerlendir(`document.getElementById('istek-metin').tagName`), /^WA-(INPUT|TEXTAREA)$/, 'Senaryo 1: istek kutusu wa-input/wa-textarea');
  assert.equal(await degerlendir(`document.querySelector('#istek [type=submit]').tagName`), 'WA-BUTTON', 'Senaryo 1: düğme wa-button');

  // Senaryo 4: veri değişmeden canlı güncelleme → sol liste, kartlar ve durum çubuğu yeniden çizilmez; kaydırma ve odak kalır
  await degerlendir(`(() => {
    window.__sol = document.querySelector('#sol [data-epic="7"]');
    window.__kart = document.querySelector('#pano-kartlar wa-card');
    const s = document.getElementById('sol'); s.style.height = '120px'; s.scrollTop = 40; window.__kaydir = s.scrollTop;
    document.getElementById('istek-metin').focus();
    return true;
  })()`);
  appendFileSync(join(R, 'PLAN.md'), '\n<!-- dokunma 1 -->\n'); await uyu(2500);
  appendFileSync(join(R, 'PLAN.md'), '\n<!-- dokunma 2 -->\n'); await uyu(2500);
  assert.equal(await degerlendir(`document.querySelector('#sol [data-epic="7"]') === window.__sol`), true, 'Senaryo 4: sol liste yeniden çizilmedi');
  assert.equal(await degerlendir(`document.querySelector('#pano-kartlar wa-card') === window.__kart`), true, 'Senaryo 4: kartlar yeniden çizilmedi');
  // Durum çubuğu Claude aboneliğinin canlı harcamasını gösterir (makinedeki başka oturumlar değiştirir); burada sınanmaz.
  assert.equal(await degerlendir(`document.getElementById('sol').scrollTop === window.__kaydir`), true, 'Senaryo 4: kaydırma yeri kaldı');
  assert.equal(await degerlendir(`document.activeElement?.id`), 'istek-metin', 'Senaryo 4: odak kutuda kaldı');
  await degerlendir(`document.getElementById('sol').style.height = ''; true`);

  // Senaryo 3: gönderim hata verir → kırmızı uyarı kutusu, kutudaki metin silinmez
  await degerlendir(`(() => { document.getElementById('istek-metin').value = '   '; document.querySelector('#istek [type=submit]').click(); return true; })()`);
  await bekle(`!!document.querySelector('#istek-durum wa-callout[variant="danger"]')`, 'Senaryo 3: kırmızı uyarı');
  assert.match(await degerlendir(`document.querySelector('#istek-durum wa-callout').textContent`), /boş/i, 'Senaryo 3: hata metni');
  assert.equal(await degerlendir(`document.getElementById('istek-metin').value`), '   ', 'Senaryo 3: kutudaki metin silinmedi');

  // Senaryo 2: gönderim → düğme yükleniyor ve ikinci basış Epic açmaz, bitince yeşil "Epic N oluşturuldu"
  await degerlendir(`(() => { window.__yukleniyor = false; new MutationObserver(() => { const b = document.querySelector('#istek [type=submit]'); if (b && b.hasAttribute('loading')) window.__yukleniyor = true; }).observe(document.getElementById('orta'), { subtree: true, attributes: true, attributeFilter: ['loading'] }); return true; })()`);
  const once = sayi();
  await degerlendir(`(() => { document.getElementById('istek-metin').value = 'Pano deneme işi'; const b = document.querySelector('#istek [type=submit]'); b.click(); b.click(); return true; })()`);
  await bekle(`(document.querySelector('.epic-sec.secili')?.innerText || '').includes('Pano deneme işi')`, 'Senaryo 2: yeni Epic açıldı');
  await uyu(1500);
  assert.equal(sayi(), once + 1, 'Senaryo 2: çift basış tek Epic açar');
  assert.equal(await degerlendir('window.__yukleniyor'), true, 'Senaryo 2: düğme yükleniyor gösterdi');
  await degerlendir(`document.querySelector('[data-ekran="pano"]').click(); true`);
  await bekle(`!!document.querySelector('#istek-durum wa-callout[variant="success"]')`, 'Senaryo 2: yeşil bildirim');
  assert.match(await degerlendir(`document.querySelector('#istek-durum wa-callout').textContent`), /Epic \d+ oluşturuldu/, 'Senaryo 2: bildirim metni');

  // Senaryo 6: menüden ekran seçilir → menü wa-button, seçili olan işaretli
  await degerlendir(`document.querySelector('#sol [data-ekran="depo"]').click(); true`);
  await bekle(`document.querySelector('#sol [data-ekran="depo"]')?.getAttribute('aria-current') === 'page'`, 'Senaryo 6: Depo seçili');
  assert.equal(await degerlendir(`document.querySelector('#sol [data-ekran="depo"]').tagName`), 'WA-BUTTON', 'Senaryo 6: menü wa-button');
  await degerlendir(`document.querySelector('#sol [data-ekran="pano"]').click(); true`);
  await bekle(`!!document.getElementById('istek-metin')`, 'Senaryo 6: Pano geri açıldı');

  // Senaryo 5: iskelet gerçek içerikle değişti (Pano'da iskelet kalmadı)
  assert.equal(await degerlendir(`document.querySelectorAll('#orta wa-skeleton').length`), 0, 'Senaryo 5: veri gelince iskelet kalkar');

  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol istisnası olmamalı');
  ws.close();
} finally {
  c.kill();
  await uyu(300);
}
console.log('uygulama-pano-wa ok');
