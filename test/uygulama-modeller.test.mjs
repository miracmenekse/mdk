// Kapı: adım 264 — ekran menüsü ve Modeller ekranı.
// Saf HTML: menuHtml, modellerOrta, modelSag, modellerBagla. Gerçek pencere: menü → Modeller → model → görev modeli kaydı.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';
import { menuHtml } from '../uygulama/ekran/menu.mjs';
import { modellerOrta, modelSag, modellerBagla } from '../uygulama/ekran/modeller.mjs';
import { baslat } from '../panel/sunucu.mjs';

const ETIKETLER = { pano: 'Pano', modeller: 'Modeller', depo: 'Depo', arastirma: 'Araştırma', persona: 'Personalar' };

function dugmeler(html) {
  return [...String(html).matchAll(/<(?:wa-)?button\b([^>]*)>([\s\S]*?)<\/(?:wa-)?button>/g)].map((m) => ({
    ozellik: m[1],
    metin: m[2].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(),
    ekran: (m[1].match(/data-ekran\s*=\s*["']?([a-z]+)/) || [])[1] ?? null,
  }));
}

function isaretli(ozellik) {
  return /aria-current\s*=\s*["'](?!false)[^"']+["']/.test(ozellik) ||
    /aria-selected\s*=\s*["']true["']/.test(ozellik) ||
    /\bdata-secili\b/.test(ozellik) ||
    /class\s*=\s*["'][^"']*\b(secili|aktif|selected)\b/.test(ozellik);
}

const SNAP = () => ({
  modeller: [
    { yurutucu: 'opencode', model: 'opencode/iceman-free', deneme: 42, gecen: 21, ilkDenemeOrani: 0.5, token: 800, maliyet: 0, ortSure: 10, uyum: 1, sessiz: 0, etiket: 'olculdu' },
    { yurutucu: 'opencode', model: 'opencode/flint-40b-free', deneme: 5, gecen: 1, ilkDenemeOrani: 0.2, token: 400, maliyet: 0, ortSure: 20, uyum: 0.5, sessiz: 0, etiket: 'olculdu' },
  ],
  telemetri: { var: true, toplam: { mesaj: 4, toplam: 2000, giris: 1200, cikis: 800 }, tasarruf: { listeFiyati: 1.25 } },
  claude: {
    var: true,
    toplam: { mesaj: 2, toplam: 1000, ana: 800, altajan: 200, maliyet: 12.5, fiyatsiz: [] },
    ilk: '2026-12-01',
    son: '2026-12-05',
    modeller: [{ model: 'claude-opus-test', mesaj: 2, giris: 600, cikis: 400, cacheOkuma: 0, cacheYazma: 0, toplam: 1000, maliyet: 12.5 }],
  },
  gorevler: [{ gorev: 'kod', modeller: ['opencode/iceman-free', 'opencode/flint-40b-free'] }],
  serbestModeller: ['opencode/iceman-free', 'opencode/flint-40b-free', 'opencode/glm-5.3-flash-free'],
  matris: {
    adimlar: [777],
    modeller: [
      { yurutucu: 'opencode', model: 'opencode/matris-model', deney: null, hucreler: { 777: { durum: 'ilk', deneme: 1, token: 300, istek: 1 } } },
      { yurutucu: 'opencode', model: 'opencode/iceman-free', deney: null, hucreler: { 777: { durum: 'cok', deneme: 2, token: 200, istek: 2 } } },
    ],
    adimToplam: { 777: { token: 500, istek: 3 } },
  },
});

function sahteSecim({ gorev, sira, model }) {
  const dinleyiciler = {};
  const el = {
    dataset: { gorev, sira: String(sira) },
    value: model,
    className: 'gorev-model',
    dinleyiciler,
    addEventListener(tur, f) { (dinleyiciler[tur] ||= []).push(f); },
    closest: () => el,
    matches: () => true,
    hasAttribute: () => true,
    getAttribute: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return el;
}

function sahteKap(secimler = []) {
  const dinleyiciler = {};
  return {
    innerHTML: '',
    dinleyiciler,
    secimler,
    addEventListener(tur, f) { (dinleyiciler[tur] ||= []).push(f); },
    querySelector: () => secimler[0] ?? null,
    querySelectorAll: () => secimler,
    contains: () => true,
  };
}

function olayVer(hedef, tur, hedefEl) {
  const olay = { target: hedefEl, preventDefault() {}, stopPropagation() {} };
  for (const f of hedef.dinleyiciler[tur] ?? []) f(olay);
}

// Senaryo 1: uygulama açılınca sol bölmede menü görünür, seçili öğe işaretlidir.
{
  const h = menuHtml('modeller');
  const d = dugmeler(h);
  assert.deepEqual(d.map((x) => x.ekran).sort(), Object.keys(ETIKETLER).sort(), 'her ekran button[data-ekran] olmalı');
  for (const [ekran, etiket] of Object.entries(ETIKETLER)) {
    const b = d.find((x) => x.ekran === ekran);
    assert.ok(b, `menüde ${ekran} yok`);
    assert.equal(b.metin, etiket, `${ekran} etiketi`);
  }
  assert.equal(d.filter((x) => isaretli(x.ozellik)).map((x) => x.ekran).join(','), 'modeller', 'yalnız seçili öğe işaretli');
  assert.equal(dugmeler(menuHtml('pano')).filter((x) => isaretli(x.ozellik)).map((x) => x.ekran).join(','), 'pano', 'Pano seçili');
  const css = readFileSync(join(KOK, 'uygulama', 'ekran', 'stil.css'), 'utf8');
  assert.match(css, /\.menu\b/, 'menü stili');
}

// Senaryo 2: Modeller seçilince orta bölmede paylar, görev modelleri, model × story tablosu ve Claude harcaması görünür.
{
  const h = modellerOrta(SNAP());
  assert.equal(typeof h, 'string', 'modellerOrta HTML döndürür');
  assert.match(h, /token pay[ıi]|TOKEN PAYI/i, 'model payı kartı');
  assert.match(h, /(%\s*67|67\s*%)/, 'OpenCode token payı');
  assert.match(h, /(%\s*33|33\s*%)/, 'Claude token payı');
  assert.match(h, /<(?:wa-)?select[^>]*data-gorev=["']?kod/, 'görev modeli seçicisi');
  assert.ok(h.includes('opencode/flint-40b-free'), 'görev modeli seçeneği');
  assert.ok(h.includes('data-model="opencode/iceman-free"') || h.includes("data-model='opencode/iceman-free'") || h.includes('data-model=opencode/iceman-free'), 'model seçilebilir');
  assert.match(h, /matris-model/, 'model × story tablosu modeli');
  assert.match(h, /777/, 'model × story tablosu story numarası');
  assert.match(h, /Claude harcama/i, 'Claude harcaması');
  assert.ok(h.includes('claude-opus-test'), 'Claude model satırı');
  assert.doesNotThrow(() => modellerOrta({}), 'boş anlık görüntü çökmez');
  const kaynak = readFileSync(join(KOK, 'uygulama', 'ekran', 'modeller.mjs'), 'utf8');
  assert.ok(!/from\s+['"][^'"]*panel\//.test(kaynak), 'panel/ altından içe aktarım yok');
}

// Senaryo 3: bir model seçilince sağ bölmede deneme sayısı, geçme oranı ve token toplamı görünür.
{
  const h = modelSag(SNAP(), 'opencode/iceman-free');
  assert.equal(typeof h, 'string', 'modelSag HTML döndürür');
  assert.match(h, /opencode\/iceman-free/, 'model adı');
  assert.match(h, /42/, 'deneme sayısı');
  assert.match(h, /(%\s*50|50\s*%)/, 'geçme oranı');
  assert.match(h, /800/, 'token toplamı');
  assert.doesNotThrow(() => modelSag({}, 'yok'), 'olmayan model çökmez');
}

// Senaryo 4: bir görevin model sırası değiştirilince kaydedilir, PLAN.md'deki `Görev <tür>:` satırı güncellenir.
{
  const cagrilar = [];
  const secim = sahteSecim({ gorev: 'kod', sira: 0, model: 'opencode/glm-5.3-flash-free' });
  const kap = sahteKap([secim]);
  let coz;
  const beklenti = new Promise((c) => (coz = c));
  const mdk = {
    api: async (yol, govde) => {
      cagrilar.push([yol, govde]);
      if (yol === '/api/gorev-model') coz();
      return yol === '/api/durum' ? SNAP() : { tamam: true };
    },
  };
  await modellerBagla({ kap, mdk });
  olayVer(kap, 'change', secim);
  olayVer(secim, 'change', secim);
  await Promise.race([beklenti, uyu(1000)]);
  const kayit = cagrilar.find(([yol]) => yol === '/api/gorev-model');
  assert.ok(kayit, 'görev modeli kaydı gönderilir');
  assert.equal(kayit[1].gorev, 'kod', 'görev türü');
  assert.equal(Number(kayit[1].sira), 0, 'değişen sıra');
  assert.equal(kayit[1].model, 'opencode/glm-5.3-flash-free', 'seçilen model');
}

{
  const PLAN = [
    'Görev kod: opencode/iceman-free, opencode/flint-40b-free',
    '',
    '## Epic 1 — Deneme',
    '- Durum: gelistirme',
    '',
    '- [ ] 1. İş',
    '  - Kapı: `node -e 0`',
    '',
  ].join('\n');
  const R = depo({ 'PLAN.md': PLAN });
  commit(R, 'ilk');
  const srv = await baslat(R, 0);
  const kok = `http://127.0.0.1:${srv.port}`;
  const post = async (govde) => {
    const r = await fetch(`${kok}/api/gorev-model`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(govde),
    });
    const metin = await r.text();
    let json = null;
    try { json = JSON.parse(metin); } catch {}
    return { status: r.status, json, metin };
  };
  try {
    const r = await post({ gorev: 'kod', sira: 0, model: 'opencode/glm-5.3-flash-free' });
    assert.equal(r.status, 200, r.metin);
    assert.equal(r.json?.tamam, true, 'kayıt onayı');
    const plan = readFileSync(join(R, 'PLAN.md'), 'utf8');
    assert.match(plan, /^Görev kod: opencode\/glm-5\.3-flash-free, opencode\/flint-40b-free$/m, 'görev satırı güncellenir');

    const kotu = await post({ gorev: 'kod', sira: 0, model: 'opencode/olmayan-model' });
    assert.equal(kotu.status, 400, 'bilinmeyen model reddedilir');
    assert.equal(readFileSync(join(R, 'PLAN.md'), 'utf8'), plan, 'hata PLAN.md değiştirmez');
  } finally {
    await srv.kapat();
  }
}

// Gerçek pencere: menü → Modeller → model seçimi → görev modeli kaydı; yazılmamış ekran yer tutucusu.
const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-modeller gerçek pencere bölümü atlandı (Electron ikilisi yok ya da macOS değil)');
} else {
  const PLAN = [
    'Kurallar (tüm adımlar için):',
    '- x',
    '',
    'Görev kod: opencode/iceman-free, opencode/flint-40b-free',
    'Görev eskale: opencode/iceman-free',
    '',
    '## Epic 7 — Deneme Epic',
    '- Durum: gelistirme',
    '',
    '- [ ] 1. Deneme story',
    '  - Kabul: Verilen x, olunca y, beklenen z',
    '  - Kapı: `node -e 0`',
    '',
  ].join('\n');
  const METRIK = [
    JSON.stringify({ adim: 1, model: 'opencode/iceman-free', yurutucu: 'opencode', deneme: 1, gecti: true, token: 500, sure_sn: 10 }),
    JSON.stringify({ adim: 2, model: 'opencode/iceman-free', yurutucu: 'opencode', deneme: 1, gecti: false, token: 300, sure_sn: 12 }),
    '',
  ].join('\n');
  const FIYAT = JSON.stringify({ claude: { 'claude-sonnet-5-5': { giris: 2, cikis: 10, cacheOkuma: 0.1, cacheYazma: 2.5 } } });
  const R = depo({ 'PLAN.md': PLAN, 'metrikler.jsonl': METRIK, 'fiyat.json': FIYAT });
  mkdirSync(join(R, 'epic', '7'), { recursive: true });
  writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');

  // Claude harcaması görünsün diye sahte Claude oturum kaydı (cwd bu geçici proje).
  const CLAUDE = join(R, '.claude-projeler');
  mkdirSync(join(CLAUDE, 'p1'), { recursive: true });
  writeFileSync(join(CLAUDE, 'p1', 's1.jsonl'), JSON.stringify({
    type: 'assistant',
    cwd: R,
    timestamp: '2026-12-05T10:00:00.000Z',
    message: { id: 'm1', model: 'claude-sonnet-5-5', usage: { input_tokens: 600, output_tokens: 400, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
  }) + '\n');

  commit(R, 'ilk');

  const PORT = 9400 + Math.floor(Math.random() * 400);
  const kullanici = join(R, '.electron-veri');
  const SAHTE_CLAUDE = join(R, '.sahte-claude');
  writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
  chmodSync(SAHTE_CLAUDE, 0o755);
  const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${kullanici}`], {
    cwd: join(KOK, 'uygulama'),
    env: { ...process.env, MDK_PROJE: R, MDK_CLAUDE: SAHTE_CLAUDE, CLAUDE_PROJECTS: CLAUDE },
    stdio: 'ignore',
  });

  const sayfaBul = async () => {
    for (let i = 0; i < 80; i++) {
      try {
        const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
        const s = l.find((x) => x.type === 'page');
        if (s) return s;
      } catch {}
      await uyu(250);
    }
    throw new Error('pencere açılmadı');
  };

  try {
    const sayfa = await sayfaBul();
    const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
    let id = 0;
    const bek = new Map();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); }
    };
    await new Promise((coz) => (ws.onopen = coz));
    const gonder = (method, params = {}) => new Promise((coz) => {
      const i = ++id;
      bek.set(i, coz);
      ws.send(JSON.stringify({ id: i, method, params }));
      setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000);
    });
    ws.onclose = () => { for (const [i, coz] of bek) { bek.delete(i); coz({}); } };
    await gonder('Runtime.enable');
    const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
    const bekle = async (ifade, ad) => {
      for (let i = 0; i < 80; i++) {
        if (await degerlendir(ifade)) return;
        await uyu(250);
      }
      throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 600)));
    };
    const seciliEkran = `(() => {
      const isaretli = (el) => {
        const a = el.getAttribute('aria-current');
        if (a && a !== 'false') return true;
        if (el.getAttribute('aria-selected') === 'true') return true;
        if (el.hasAttribute('data-secili')) return true;
        return ['secili', 'aktif', 'selected'].some((c) => el.classList.contains(c));
      };
      return [...document.querySelectorAll('#sol [data-ekran]')].filter(isaretli).map((el) => el.dataset.ekran).join(',');
    })()`;

    // Senaryo 1: menü görünür ve Pano işaretlidir.
    await bekle(`!!document.querySelector('#sol [data-ekran="pano"]')`, 'menü');
    const etiketler = await degerlendir(`document.getElementById('sol').innerText`);
    for (const ad of Object.values(ETIKETLER)) assert.ok(etiketler.includes(ad), `menüde ${ad} yok: ${etiketler}`);
    await bekle(`(${seciliEkran}) === 'pano'`, 'Pano seçili işaretli');

    // Senaryo 2: Modeller seçilir.
    await degerlendir(`document.querySelector('#sol [data-ekran="modeller"]').click()`);

    // Senaryo 1 (devam): seçili menü öğesi işaretlenir.
    await bekle(`(${seciliEkran}) === 'modeller'`, 'Modeller seçili işaretli');

    // Senaryo 2: Modeller ekranı açılır; paylar, görev modelleri, matris ve Claude harcaması görünür.
    await bekle(`!!document.querySelector('#orta [data-gorev="kod"]')`, 'görev modelleri');
    await bekle(`!!document.querySelector('#orta table')`, 'model × story tablosu');
    const orta = await degerlendir(`document.getElementById('orta').innerText`);
    assert.ok(orta.includes('opencode/iceman-free'), 'model adı ortada');
    assert.match(orta, /Claude/i, 'Claude harcaması');
    assert.ok(orta.includes('claude-sonnet-5-5'), 'Claude model satırı');
    assert.match(orta, /(%\s*\d+|\d+\s*%)/, 'token payı yüzdesi');

    // Senaryo 3: model tıklanır; sağ bölmede deneme, geçme oranı ve token toplamı görünür.
    const tiklandi = await degerlendir(`(() => {
      const hedef = document.querySelector('#orta [data-model="opencode/iceman-free"]');
      if (!hedef) return false;
      hedef.click();
      return true;
    })()`);
    assert.equal(tiklandi, true, 'model seçilebilir öğe');
    await bekle(`/800/.test(document.getElementById('sag').innerText)`, 'sağ model ayrıntısı');
    const sag = await degerlendir(`document.getElementById('sag').innerText`);
    assert.match(sag, /800/, 'token toplamı');
    assert.match(sag, /(%\s*50|50\s*%)/, 'geçme oranı');
    assert.match(sag, /deneme/i, 'deneme sayısı etiketi');

    // Senaryo 4: görev modeli değiştirilir; POST /api/gorev-model PLAN.md satırını günceller.
    const degisti = await degerlendir(`(() => {
      const s = document.querySelector('#orta select[data-gorev="kod"][data-sira="0"]');
      if (!s) return false;
      s.value = 'opencode/glm-5.3-flash-free';
      s.dispatchEvent(new Event('change', { bubbles: true }));
      return s.value === 'opencode/glm-5.3-flash-free';
    })()`);
    assert.equal(degisti, true, 'görev modeli seçicisi');
    let plan = '';
    for (let i = 0; i < 80; i++) {
      plan = readFileSync(join(R, 'PLAN.md'), 'utf8');
      if (/^Görev kod:.*opencode\/glm-5\.3-flash-free/m.test(plan)) break;
      await uyu(250);
    }
    assert.match(plan, /^Görev kod:.*opencode\/glm-5\.3-flash-free/m, 'PLAN.md görev satırı güncellenir');

    // Senaryo 5: yazılmamış ekranlar "Bu ekran yakında" gösterir; menü her zaman görünür.
    //   Sonraki story'ler (265-267) ekranı yazdıkça yer tutucu kalkar: yalnız modülü olmayan ekranda beklenir.
    for (const ekran of ['depo', 'arastirma', 'persona']) {
      await degerlendir(`document.querySelector('#sol [data-ekran="${ekran}"]').click()`);
      if (!existsSync(join(KOK, 'uygulama', 'ekran', `${ekran}.mjs`))) await bekle(`document.getElementById('orta').innerText.includes('Bu ekran yakında')`, `${ekran} yer tutucusu`);
      else await bekle(`document.getElementById('orta').innerText.trim().length > 0`, `${ekran} ekranı`);
      assert.ok(await degerlendir(`!!document.querySelector('#sol [data-ekran="modeller"]')`), 'menü her zaman görünür');
    }

    ws.close();
  } finally {
    c.kill();
    await uyu(300);
  }

  console.log('uygulama-modeller gerçek pencere ok');
}

console.log('uygulama-modeller ok');
