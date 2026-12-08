// Kapı: PLAN adım 293 — Electron test kipi: görünmez, odak çalmayan pencere.
// Senaryo 1: MDK_TEST_GIZLI=1 ile açılınca pencere görünmez, öndeki uygulama değişmez,
// Dock'ta simge çıkmaz ve sayfa çizilmeye devam eder; değişken yokken bugünkü gibi normal, görünür pencere açılır.
// Linux (Epic 70 story 294): pencere ekran dışı çizilir (offscreen), hiç gösterilmez; ana süreç bunu
// "MDK_GIZLI offscreen=true gorunur=false" diye basar. Linux'ta görünür vaka koşulmaz (kullanıcının ekranına pencere düşmesin).
// Electron ikilisi yoksa ya da Windows'ta atlanır (çıkış 0).
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ELECTRON, KOK, commit, depo, electronAc, uyu } from './yardim.mjs';

if (!ELECTRON || !['darwin', 'linux'].includes(process.platform)) {
  console.log('uygulama-gizli-pencere atlandı (Electron ikilisi yok ya da macOS/Linux değil)');
  process.exit(0);
}

// Uygulamanın açılacağı geçici proje: gerçek Claude hiç başlamasın diye sahte betik de verilir.
const PLAN = [
  'Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', '',
].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);

const RAF_OLC = 'new Promise((coz) => { let n = 0; const t0 = performance.now(); let bitti = false;'
  + ' const bitir = () => { if (!bitti) { bitti = true; coz(n); } };'
  + ' const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else bitir(); };'
  + ' requestAnimationFrame(f); setTimeout(bitir, 1200); })';

if (process.platform === 'linux') {
  const e = await electronAc({ proje: R, env: { MDK_CLAUDE: SAHTE_CLAUDE, MDK_E2E_GORUNUR: '' } });
  try {
    await e.bekle(`document.readyState === 'complete' && location.href.includes('index.html')`, 'ekran yüklensin');
    for (let i = 0; i < 50 && !/MDK_GIZLI /.test(e.cikti()); i++) await uyu(100);
    const satir = (e.cikti().match(/MDK_GIZLI [^\n]*/) || [''])[0];
    assert.match(satir, /offscreen=true/, `Linux'ta gizli pencere ekran dışı çizilmeli (${satir || 'satır yok'})`);
    assert.match(satir, /gorunur=false/, `Linux'ta gizli pencere gösterilmemeli (${satir})`);
    assert.equal(await e.degerlendir('document.visibilityState'), 'visible', 'gizli pencerede visibilityState visible olmalı');
    const raf = await e.degerlendir(RAF_OLC);
    assert.ok(Number(raf) >= 5, `gizli pencerede rAF 1 sn içinde en az 5 kez çalışmalı (ölçülen ${raf})`);
  } finally {
    await e.kapat();
  }
  console.log('uygulama-gizli-pencere ok');
  process.exit(0);
}

// lsappinfo: pid → ASN, ASN → uygulama türü (Foreground/UIElement), öndeki uygulama ASN'i.
const lsappinfo = (...a) => spawnSync('lsappinfo', a, { encoding: 'utf8' }).stdout || '';
const asnTemiz = (s) => (String(s).match(/ASN:0x[0-9a-f]+-0x[0-9a-f]+/) || [''])[0];
const onUygulama = () => asnTemiz(lsappinfo('front'));
const tur = (asn) => (lsappinfo('info', '-only', 'ApplicationType', `${asn}:`).match(/type="([^"]+)"/) || [])[1] || '';
async function asnBul(pid) {
  for (let i = 0; i < 150; i++) {
    const m = lsappinfo('find', `pid=${pid}`).match(/ASN:0x[0-9a-f]+-0x[0-9a-f]+/);
    if (m) return m[0];
    await uyu(100);
  }
  throw new Error(`uygulama Launch Services'e kaydolmadı (pid ${pid})`);
}

// CoreGraphics pencere listesi: ana pencerenin alfa ve ekranda olma durumunu okur.
function katmanSifirPencereler(pid) {
  const betik = "ObjC.import('CoreGraphics');"
    + "const r=$.CGWindowListCopyWindowInfo($.kCGWindowListOptionAll,$.kCGNullWindowID);"
    + "const a=ObjC.deepUnwrap(ObjC.castRefToObject(r));"
    + `JSON.stringify(a.filter(w=>String(w.kCGWindowOwnerPID)==='${pid}'&&w.kCGWindowLayer===0)`
    + ".map(w=>({alpha:w.kCGWindowAlpha,onscreen:w.kCGWindowIsOnscreen})));";
  const r = spawnSync('osascript', ['-l', 'JavaScript', '-e', betik], { encoding: 'utf8' });
  if (r.status !== 0) return [];
  try { return JSON.parse(r.stdout); } catch { return []; }
}
async function pencereBekle(pid, kosul) {
  for (let i = 0; i < 80; i++) {
    const p = katmanSifirPencereler(pid);
    if (kosul(p)) return p;
    await uyu(100);
  }
  return katmanSifirPencereler(pid);
}

async function sayfaBul(port) {
  for (let i = 0; i < 200; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const s = l.find((x) => x.type === 'page');
      if (s) return s;
    } catch {}
    await uyu(100);
  }
  throw new Error('pencere açılmadı');
}

async function cdpBaglan(sayfa) {
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  let id = 0;
  const bek = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); }
  };
  await new Promise((coz, red) => { ws.onopen = coz; ws.onerror = red; });
  const gonder = (method, params = {}) => new Promise((coz) => {
    const i = ++id;
    bek.set(i, coz);
    ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000);
  });
  ws.onclose = () => { for (const [i, coz] of bek) { bek.delete(i); coz({}); } };
  const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', {
    expression: ifade, awaitPromise: true, returnByValue: true,
  })).result?.result?.value;
  return { degerlendir, kapat: () => ws.close() };
}

// Tek bir açılışı sınar: gizli ya da normal. Uygulamayı gerçekten başlatır, CDP ve lsappinfo ile davranışı ölçer.
async function vaka({ gizli }) {
  const port = 9600 + Math.floor(Math.random() * 300);
  const veri = join(R, gizli ? '.veri-gizli' : '.veri-normal');
  const env = { ...process.env, MDK_PROJE: R, MDK_CLAUDE: SAHTE_CLAUDE };
  delete env.MDK_TEST_GIZLI;
  if (gizli) env.MDK_TEST_GIZLI = '1';

  const once = onUygulama();
  const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${port}`, `--user-data-dir=${veri}`], {
    cwd: join(KOK, 'uygulama'), env, stdio: 'ignore',
  });
  let cdp;
  try {
    const asn = await asnBul(c.pid);
    const sayfa = await sayfaBul(port);
    cdp = await cdpBaglan(sayfa);
    const bekle = async (ifade, ad) => {
      for (let i = 0; i < 200; i++) {
        if (await cdp.degerlendir(ifade)) return;
        await uyu(100);
      }
      throw new Error('beklenen olmadı: ' + ad);
    };
    await bekle(`document.readyState === 'complete' && location.href.includes('index.html')`, 'ekran yüklensin');
    await bekle(`document.visibilityState === 'visible'`, 'görünür sayfa');

    // Sayfa çizilmeye devam ediyor mu: 1 saniyedeki requestAnimationFrame sayısı.
    const raf = await cdp.degerlendir(RAF_OLC);
    const simdi = onUygulama();
    const turSimdi = tur(asn);
    const odak = await cdp.degerlendir('document.hasFocus()');

    if (gizli) {
      // Senaryo 1: görünmez, odağı çalmayan, Dock simgesiz pencere; sayfa çizilmeye devam eder.
      assert.equal(await cdp.degerlendir('document.visibilityState'), 'visible', 'gizli pencerede visibilityState visible olmalı');
      assert.ok(Number(raf) >= 5, `gizli pencerede rAF 1 sn içinde en az 5 kez çalışmalı (ölçülen ${raf})`);
      assert.equal(odak, false, 'gizli pencere odak çalmamalı (document.hasFocus() false)');
      assert.equal(simdi, once, 'gizli pencerede öndeki uygulama değişmemeli');
      assert.notEqual(simdi, asnTemiz(asn), 'gizli pencere öne gelmemeli');
      assert.equal(turSimdi, 'UIElement', 'gizli uygulama accessory olmalı (Dock simgesi yok)');
      const pencereler = await pencereBekle(c.pid, (p) => p.length > 0);
      assert.ok(pencereler.length >= 1, `gizli pencere oluşmalı (${JSON.stringify(pencereler)})`);
      assert.ok(pencereler.every((p) => p.alpha === 0), `gizli pencerenin alfa 0 olmalı (${JSON.stringify(pencereler)})`);
    } else {
      // Senaryo 1: değişken yokken bugünkü gibi normal, görünür pencere.
      assert.equal(await cdp.degerlendir('document.visibilityState'), 'visible', 'normal pencerede visibilityState visible olmalı');
      assert.equal(odak, true, 'normal pencere odak almalı (document.hasFocus() true)');
      assert.equal(simdi, asnTemiz(asn), 'normal pencere öndeki uygulama olmalı');
      assert.notEqual(simdi, once, 'normal pencere öndeki uygulamayı değiştirmeli');
      assert.equal(turSimdi, 'Foreground', 'normal uygulama ön planda olmalı');
      const pencereler = await pencereBekle(c.pid, (p) => p.some((w) => w.alpha > 0 && w.onscreen === true));
      assert.ok(
        pencereler.some((w) => w.alpha > 0 && w.onscreen === true),
        `normal pencerenin görünür (alfa>0, ekranda) olması gerekir (${JSON.stringify(pencereler)})`,
      );
    }
  } finally {
    cdp?.kapat();
    c.kill('SIGTERM');
    await uyu(500);
    if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL');
    await uyu(300);
  }
}

// Senaryo 1: önce gizli, sonra normal açılış (normal açılış odağı en son alsın).
await vaka({ gizli: true });
await vaka({ gizli: false });

console.log('uygulama-gizli-pencere ok');
