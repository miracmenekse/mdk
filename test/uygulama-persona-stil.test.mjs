// Kapı: story 279 — Personalar ekranı düzenli görünür (gerçek Electron + CDP, ölçülen yerleşim).
// Electron ikilisi yoksa ya da macOS dışındaysa atlanır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, uyu } from './yardim.mjs';

const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) { console.log('uygulama-persona-stil atlandı'); process.exit(0); }

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: analiz', ''].join('\n');
const TAKIM = { personalar: [
  { ad: 'Bilişsel Yük Bekçisi', optimize: 'karar sayısını azaltmak', korluk: 'uzman hızı', soru: 'kaç şey akılda?' },
  { ad: 'Ürün Yöneticisi', optimize: 'ürün değeri', korluk: 'maliyet', soru: 'hangi sorun?', yorumlar: ['iyi gidiyor'] },
] };
const R = depo({ 'PLAN.md': PLAN, 'persona/takim.json': JSON.stringify(TAKIM, null, 2) + '\n' });
const SINIR = setTimeout(() => { console.error('uygulama-persona-stil: 180 sn sınırı'); process.exit(1); }, 180000); SINIR.unref();
const PORT = 9800 + Math.floor(Math.random() * 150);
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(R, '.electron-veri')}`], { cwd: join(KOK, 'uygulama'), env: { ...process.env, MDK_PROJE: R }, stdio: 'ignore' });

try {
  let sayfa = null;
  for (let i = 0; i < 80 && !sayfa; i++) { try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(2000) })).json()).find((x) => x.type === 'page') ?? null; } catch {} if (!sayfa) await uyu(250); }
  if (!sayfa) throw new Error('pencere açılmadı');
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  let id = 0; const bek = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); } };
  await new Promise((coz, red) => { ws.onopen = coz; setTimeout(() => red(new Error('CDP zaman aşımı')), 10000); });
  const gonder = (method, params = {}) => new Promise((coz) => { const i = ++id; bek.set(i, coz); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000); });
  const ol = async (x) => (await gonder('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const bekle = async (x, ad) => { for (let i = 0; i < 100; i++) { if (await ol(x)) return; await uyu(150); } throw new Error('beklenen olmadı: ' + ad); };
  await gonder('Runtime.enable');
  await bekle(`!!document.querySelector('#sol [data-ekran="persona"]')?.matches(':defined')`, 'menü');
  await ol(`document.querySelector('#sol [data-ekran="persona"]').click(); true`);
  await bekle(`document.querySelectorAll('#orta .persona-kart').length === 2 && [...document.querySelectorAll('#orta wa-button, #orta wa-input')].every((e) => e.matches(':defined'))`, 'persona kartları');
  await uyu(600);
  const kutu = `((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; })`;
  const olc = async () => ol(`(() => { const k = ${kutu}; const kartlar = [...document.querySelectorAll('#orta .persona-kart')]; const ilk = kartlar[0]; const cs = getComputedStyle(ilk); const av = ilk.querySelector('.avatar');
    return { k0: k(ilk), k1: k(kartlar[1]), kenar: parseFloat(cs.borderTopWidth), dolgu: parseFloat(cs.paddingLeft), kenarRenk: cs.borderTopColor,
      av: k(av), avYuvarlak: getComputedStyle(av).borderRadius, ad: k(ilk.querySelector('.ad')), sil: k(ilk.querySelector('[data-persona-sil]')),
      yIn: k(ilk.querySelector('.persona-yorum wa-input')), yBtn: k(ilk.querySelector('.persona-yorum wa-button')), yForm: k(ilk.querySelector('.persona-yorum')),
      etiketRenk: getComputedStyle(ilk.querySelector('.ara-alan span')).color, metinRenk: getComputedStyle(ilk.querySelector('.ara-alan')).color }; })()`);

  for (const tema of ['koyu', 'acik']) {
    if (tema === 'acik') { await ol(`document.querySelector('[data-tema]').click(); true`); await uyu(400); }
    const o = await olc();
    const ek = `(${tema}) `;
    // Senaryo 1: her persona çerçeveli, iç boşluklu ayrı bir kart; kartlar arasında boşluk var
    assert.ok(o.kenar >= 1, ek + 'Senaryo 1: kart kenarlığı: ' + o.kenar);
    assert.ok(o.dolgu >= 8, ek + 'Senaryo 1: kart iç boşluğu: ' + o.dolgu);
    assert.ok(o.k1.t - o.k0.b >= 8, ek + 'Senaryo 1: kartlar arası boşluk: ' + (o.k1.t - o.k0.b));
    assert.notEqual(o.kenarRenk, 'rgba(0, 0, 0, 0)', ek + 'Senaryo 1: kenarlık görünür');
    // Senaryo 2: baş harf yuvarlak rozet, addan ayrı; sil küçük, başlık satırında sağda
    assert.ok(o.av.w >= 22 && o.av.w <= 40 && Math.abs(o.av.w - o.av.h) <= 1, ek + 'Senaryo 2: rozet kare ölçülü: ' + JSON.stringify(o.av));
    assert.ok(parseFloat(o.avYuvarlak) >= o.av.w / 2 - 1 || /50%/.test(o.avYuvarlak), ek + 'Senaryo 2: rozet yuvarlak: ' + o.avYuvarlak);
    assert.ok(o.ad.l - o.av.r >= 6, ek + 'Senaryo 2: rozet ile ad arasında boşluk: ' + (o.ad.l - o.av.r));
    assert.ok(o.sil.h <= 32, ek + 'Senaryo 2: sil düğmesi küçük: ' + o.sil.h);
    assert.ok(o.k0.r - o.sil.r <= 32 && o.sil.l > o.ad.r, ek + 'Senaryo 2: sil sağda: ' + JSON.stringify({ sil: o.sil, kart: o.k0 }));
    assert.ok(Math.abs((o.sil.t + o.sil.b) / 2 - (o.ad.t + o.ad.b) / 2) <= 8, ek + 'Senaryo 2: sil adla aynı satırda');
    // Senaryo 3: yorum kutusu ile gönder aynı satırda, kutu satırın çoğunu kaplar
    assert.ok(Math.abs(o.yIn.t - o.yBtn.t) <= 6 && o.yBtn.l >= o.yIn.r - 1, ek + 'Senaryo 3: yorum ve gönder yan yana: ' + JSON.stringify({ i: o.yIn, b: o.yBtn }));
    assert.ok(o.yIn.w >= o.yForm.w * 0.6, ek + 'Senaryo 3: yorum kutusu geniş: ' + o.yIn.w + '/' + o.yForm.w);
    // Senaryo 4: alan etiketleri (optimize eder, körlüğü, sorusu) metinden ayrışan soluk renkte
    assert.notEqual(o.etiketRenk, o.metinRenk, ek + 'Senaryo 4: etiket rengi metinden farklı');
  }
  ws.close();
} finally { c.kill(); await uyu(300); }
console.log('uygulama-persona-stil ok');
