// Kapı: story 276 — Epic ekranı Web Awesome ile: düğmeler, metin alanları, katlanır bölümler, geri bildirim.
// Saf HTML vakaları (epicSagHtml, storyHtml, epicKararHtml) + gerçek Electron penceresinde geçici proje klasörüyle uçtan uca.
// Electron ikilisi yoksa ya da macOS dışındaysa gerçek pencere bölümü atlanır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const { epicSagHtml, storyHtml, epicKararHtml } = await import('../uygulama/ekran/epic.mjs');

const TARTISMA = {
  epic: '21', durum: 'bitti', neden: 'Kapsam',
  personalar: [{ ad: 'Ürün Yöneticisi' }, { ad: 'Mühendis' }],
  turlar: [{ tur: 1, ad: 'Değerlendirme', mesajlar: [{ persona: 'Ürün Yöneticisi', model: 'm', metin: 'Karar yükü azalır.' }, { persona: 'Mühendis', model: 'm', metin: 'Tek modülde çözülür.' }] }],
  cozum: { model: 'm', metin: ['## Çözüm', 'Sağ bölmede özet karar kutusu.', '', '## Tahmini story listesi', '- Kutu çizilir'].join('\n') },
};

const yerelYok = (h, ad) => {
  assert.doesNotMatch(h, /<button\b/i, `${ad}: yerel <button> kalmaz`);
  assert.doesNotMatch(h, /<textarea\b/i, `${ad}: yerel <textarea> kalmaz`);
  assert.doesNotMatch(h, /<details\b/i, `${ad}: yerel <details> kalmaz`);
};

// ---------------------------------------------------------------------------
// Saf vakalar
// ---------------------------------------------------------------------------
const AYRINTI = {
  no: '20', ad: 'Deneme Epic', durum: 'gelistirme',
  adimlar: [
    { no: 1, baslik: 'Onaysız story', bitti: false, senaryolar: ['Verilen x, olunca y, beklenen z'], onayli: false },
    { no: 2, baslik: 'Onaylı story', bitti: false, senaryolar: ['Verilen a, olunca b, beklenen c'], onayli: true },
  ],
};

// Senaryo 1: aşamalar rozet, story'ler kart, düğmeler Web Awesome düğmesi
{
  const h = epicSagHtml(AYRINTI, false, null, null, '');
  assert.ok((h.match(/<wa-badge\b/g) || []).length >= 4, 'Senaryo 1: dört aşama wa-badge');
  assert.equal((h.match(/<wa-card\b/g) || []).length, 2, 'Senaryo 1: her story bir wa-card');
  assert.match(h, /<wa-button\b[^>]*\bdata-adim=["']1["']/, 'Senaryo 1: Kabul onayla wa-button');
  assert.match(h, /<wa-button\b[^>]*\bdata-kostur=["']2["']/, 'Senaryo 1: Koştur wa-button');
  assert.match(h, /<wa-button\b[^>]*\bdata-oturum-ac=/, 'Senaryo 1: Oturumu aç wa-button');
  assert.match(h, /<wa-button\b[^>]*\bdata-epic-kostur=/, "Senaryo 1: Epic'i koştur wa-button");
  assert.match(h, /<form[^>]*class=["']karar["'][\s\S]*<wa-textarea\b[^>]*name=["']metin["']/, 'Senaryo 3: yorum alanı wa-textarea');
  assert.match(h, /<wa-button\b[^>]*type=["']submit["'][^>]*data-tur=["']yorum["']|<wa-button\b[^>]*data-tur=["']yorum["'][^>]*type=["']submit["']/, 'Senaryo 3: Yorum gönder düğmesi wa-button submit');
  yerelYok(h, 'Senaryo 1 epicSagHtml');
}
{
  const k = epicKararHtml({ no: '21', durum: 'analiz', etki: 'etki/x.html' }, TARTISMA);
  assert.match(k, /<wa-button\b[^>]*\bdata-epic-karar=["']onay["']/, 'Senaryo 1: Onayla wa-button');
  assert.match(k, /<wa-button\b[^>]*\bdata-epic-karar=["']figma["']/, "Senaryo 1: Figma'da çiz wa-button");
  assert.match(k, /<wa-button\b[^>]*\bdata-etki=["']etki\/x\.html["']/, 'Senaryo 1: Etki krokisi wa-button');
  assert.match(k, /<form[^>]*class=["']epic-red["'][\s\S]*<wa-textarea\b[^>]*name=["']metin["']/, 'Senaryo 4: ret notu wa-textarea');
  assert.match(k, /<wa-button\b[^>]*\bdata-epic-karar=["']red["']/, 'Senaryo 4: Reddet wa-button');
  assert.match(k, /<wa-details\b[^>]*class=["'][^"']*tartisma-turlar/, 'Senaryo 5: tartışma turları wa-details');
  yerelYok(k, 'Senaryo 1 epicKararHtml');
}

// Senaryo 6: koşan story'nin Koştur düğmesi "yükleniyor"; koşmayan story'ninki değil
{
  const s = { no: 2, baslik: 'Onaylı story', bitti: false, senaryolar: ['x'], onayli: true };
  const kosan = storyHtml(s, { simdi: { adim: 2, durum: 'calisiyor', model: 'm' } });
  const kostur = (kosan.match(/<wa-button\b[^>]*\bdata-kostur=["']2["'][^>]*>/) || [''])[0];
  assert.match(kostur, /\bloading\b/, 'Senaryo 6: koşan story düğmesi loading');
  const duran = storyHtml(s, null);
  const kostur2 = (duran.match(/<wa-button\b[^>]*\bdata-kostur=["']2["'][^>]*>/) || [''])[0];
  assert.ok(kostur2, 'Senaryo 6: koşmayan story düğmesi var');
  assert.doesNotMatch(kostur2, /\bloading\b/, 'Senaryo 6: koşmayan story düğmesi loading değil');
}

// ---------------------------------------------------------------------------
// Gerçek Electron penceresi
// ---------------------------------------------------------------------------
const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-epic-wa-e2e gerçek pencere bölümü atlandı (Electron ikilisi yok ya da macOS değil)');
  console.log('uygulama-epic-wa-e2e ok');
  process.exit(0);
}

const PLAN = [
  'Görev kod: m/a', '',
  '## Epic 20 — Geliştirmedeki Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Onaysız story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', '',
  '## Epic 21 — Tartışmalı Epic', '- Durum: analiz', '- Tartışma: epic/21', '',
  '## Epic 23 — Ret Denemesi', '- Durum: analiz', '- Tartışma: epic/23', '',
].join('\n');

const R = depo({
  'PLAN.md': PLAN,
  'epic/20/is.md': '# Geliştirmedeki Epic\n',
  'epic/21/is.md': '# Tartışmalı Epic\n',
  'epic/21/tartisma.json': JSON.stringify(TARTISMA, null, 2) + '\n',
  'epic/23/is.md': '# Ret Denemesi\n',
  'epic/23/tartisma.json': JSON.stringify({ ...TARTISMA, epic: '23' }, null, 2) + '\n',
});
commit(R, 'ilk');

const kararlar = () => {
  const yol = join(R, 'etki', 'kararlar.jsonl');
  return existsSync(yol) ? readFileSync(yol, 'utf8').split('\n').filter(Boolean).map((s) => JSON.parse(s)) : [];
};
const kararBekle = async (kosul, ad) => {
  for (let i = 0; i < 80; i++) { if (kosul(kararlar())) return; await uyu(100); }
  throw new Error('kararlar.jsonl beklenen kaydı almadı: ' + ad + ' · ' + JSON.stringify(kararlar()));
};

const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
mkdirSync(join(R, '.claude-projeler'), { recursive: true });

const SINIR = setTimeout(() => { console.error('uygulama-epic-wa-e2e: 240 sn sınırı aşıldı'); process.exit(1); }, 240000);
SINIR.unref();

const PORT = 9400 + Math.floor(Math.random() * 400);
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(R, '.electron-veri')}`], {
  cwd: join(KOK, 'uygulama'),
  env: { ...process.env, MDK_PROJE: R, MDK_CLAUDE: SAHTE_CLAUDE, CLAUDE_PROJECTS: join(R, '.claude-projeler') },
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
    throw new Error(`beklenen olmadı: ${ad} · sağ: ${JSON.stringify(String(await degerlendir('document.getElementById("sag")?.innerText || ""')).slice(0, 500))} · istisnalar: ${JSON.stringify(hatalar)}`);
  };
  const dokun = (i) => appendFileSync(join(R, 'PLAN.md'), `\n<!-- dokunma ${i} -->\n`);

  // "loading" niteliği bir kez bile konursa yakalanır (gönderim kısa sürse de)
  await bekle(`!!document.querySelector('#sol [data-epic="20"]')`, 'Epic 20 satırı');
  await degerlendir(`(() => { window.__yukleniyor = []; new MutationObserver((l) => { for (const m of l) if (m.type === 'attributes' && m.attributeName === 'loading' && m.target.hasAttribute('loading')) window.__yukleniyor.push([...m.target.attributes].map((a) => a.name).join(' ')); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['loading'] }); })()`);

  // Senaryo 1: Epic açılır → aşamalar rozet, story kart, düğmeler wa-button (tanımlı)
  await degerlendir(`document.querySelector('#sol [data-epic="20"]').click()`);
  await bekle(`!!document.querySelector('#sag [data-adim="1"]')`, 'Kabul onayla düğmesi');
  await bekle(`!!customElements.get('wa-badge') && !!customElements.get('wa-card')`, 'wa-badge ve wa-card tanımlı');
  assert.ok(await degerlendir(`document.querySelectorAll('#sag wa-badge').length >= 4`), 'Senaryo 1: aşama rozetleri');
  assert.equal(await degerlendir(`document.querySelector('#sag [data-adim="1"]').tagName`), 'WA-BUTTON', 'Senaryo 1: Kabul onayla wa-button');
  assert.equal(await degerlendir(`document.querySelectorAll('#sag button').length`), 0, 'Senaryo 1: sağ bölmede yerel düğme yok');

  // Senaryo 2: Kabul onayla → yükleniyor, onaylı görünür, yeşil bildirim
  await degerlendir(`document.querySelector('#sag [data-adim="1"]').click()`);
  await bekle(`(document.getElementById('sag')?.innerText || '').includes('Kabul onaylandı')`, 'story onaylı');
  assert.match(readFileSync(join(R, 'PLAN.md'), 'utf8'), /Kabul onayı: evet/, "Senaryo 2: PLAN'a onay yazıldı");
  assert.ok((await degerlendir('window.__yukleniyor')).some((n) => n.includes('data-adim')), 'Senaryo 2: Kabul onayla düğmesi yükleniyor gösterdi');
  await bekle(`!!document.querySelector('#sag wa-callout[variant="success"]')`, 'Senaryo 2: yeşil bildirim');

  // Senaryo 6: koşan story için canlı güncelleme → terminal yeniden bağlanmaz
  await bekle(`!!document.querySelector('#orta #terminal-kap .xterm')`, 'terminal bağlı');
  await degerlendir(`window.__xt = document.querySelector('#orta #terminal-kap .xterm'); true`);
  dokun(1); await uyu(2500);
  assert.equal(await degerlendir(`document.querySelector('#orta #terminal-kap .xterm') === window.__xt`), true, 'Senaryo 6: terminal aynı kaldı');

  // Senaryo 3: yorum → kutu boşalır, "kaydedildi" bildirimi
  await degerlendir(`(() => { const t = document.querySelector('#sag form.karar wa-textarea'); t.value = 'Güzel gidiyor'; t.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#sag form.karar [data-tur="yorum"]').click(); })()`);
  await kararBekle((l) => l.some((k) => k.epic === '20' && k.tur === 'yorum' && k.metin === 'Güzel gidiyor'), 'Senaryo 3: yorum kaydı');
  await bekle(`(document.querySelector('#sag form.karar wa-textarea')?.value ?? 'x') === ''`, 'Senaryo 3: yorum kutusu boşaldı');
  await bekle(`[...document.querySelectorAll('#sag wa-callout')].some((e) => /kaydedildi/i.test(e.textContent))`, 'Senaryo 3: kaydedildi bildirimi');

  // Senaryo 5: tartışma bölümü açık → canlı güncelleme → açık kalır
  await degerlendir(`document.querySelector('#sol [data-epic="21"]').click()`);
  await bekle(`!!document.querySelector('#sag wa-details.tartisma-turlar')`, 'tartışma bölümü');
  await degerlendir(`document.querySelector('#sag wa-details.tartisma-turlar').open = true; true`);
  await bekle(`document.querySelector('#sag wa-details.tartisma-turlar').open === true`, 'tartışma açıldı');
  appendFileSync(join(R, 'PLAN.md'), '\n<!-- yeni -->\n');
  writeFileSync(join(R, 'PLAN.md'), readFileSync(join(R, 'PLAN.md'), 'utf8').replace('## Epic 23 — Ret Denemesi', '- [ ] 9. Canlı eklenen story\n  - Kabul: Verilen q, olunca w, beklenen e\n  - Kapı: `node -e 0`\n\n## Epic 23 — Ret Denemesi'));
  await bekle(`(document.getElementById('sag')?.innerText || '').includes('Canlı eklenen story')`, 'canlı güncelleme geldi');
  await uyu(300);
  assert.equal(await degerlendir(`document.querySelector('#sag wa-details.tartisma-turlar')?.open`), true, 'Senaryo 5: tartışma bölümü açık kaldı');
  assert.equal(await degerlendir(`document.querySelector('#orta .is-katla')?.open`), true, 'Senaryo 5: iş dosyası açık kaldı');

  // Senaryo 4: analizdeki Epic'te ret notu → karar kaydı (bugünkü davranış), alan wa-textarea
  await degerlendir(`document.querySelector('#sol [data-epic="23"]').click()`);
  await bekle(`!!document.querySelector('#sag form.epic-red[data-epic="23"]')`, 'Epic 23 ret formu');
  assert.equal(await degerlendir(`document.querySelector('#sag form.epic-red [name="metin"]').tagName`), 'WA-TEXTAREA', 'Senaryo 4: ret alanı wa-textarea');
  await degerlendir(`(() => { const t = document.querySelector('#sag form.epic-red wa-textarea'); t.value = 'Kapsamı daraltalım'; t.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#sag [data-epic-karar="red"]').click(); })()`);
  await kararBekle((l) => l.some((k) => k.epic === '23' && k.tur === 'red' && k.metin === 'Kapsamı daraltalım'), 'Senaryo 4: ret kaydı');

  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol istisnası olmamalı');
  ws.close();
} finally {
  c.kill();
  await uyu(300);
}
console.log('uygulama-epic-wa-e2e ok');
