// Kapı: story 262 — Epic ekranında koşu: Koştur düğmeleri, canlı satır, sonuç/maliyet, durum çubuğunda kota saati.
// Saf storyHtml/epicSagHtml/cubukVerisi vakaları + gerçek Electron penceresinde sahte mdk-adim ile Koştur → canlı satır → sonuç.
// Kullanım: node test/uygulama-kosu-ekran.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const { storyHtml, epicSagHtml, epicAyrinti } = await import('../uygulama/ekran/epic.mjs');
const { cubukVerisi } = await import('../uygulama/ekran/durum-cubugu.mjs');

const story = (no, o = {}) => ({ no, baslik: `İş ${no}`, bitti: false, kabul: ['Verilen a, olunca b, beklenen c'], kabulOnay: true, ...o });
const SIMDI = { adim: 5, model: 'acme/model-x', deneme: 1, durum: 'calisiyor', aciklama: 'Dosyalar okunuyor' };

// 5 ve 9 onaylı/bitmemiş, 6 onaysız/bitmemiş, 8 onaylı/bitmiş
const DURUM = {
  simdi: SIMDI,
  plan: { kategoriler: [
    { no: '7', ad: 'Epic 7 — Koşu', durum: 'gelistirme', adimlar: [story(5), story(6, { kabulOnay: false }), story(8, { bitti: true }), story(9)] },
  ] },
};
const ayrinti = () => epicAyrinti(DURUM, '7');
const canliAyrinti = () => {
  const a = ayrinti();
  // simdi'yi hangi yoldan okursa okusun (ayrinti/simdi ya da kosu.simdi) canlı satır çalışsın
  a.simdi = SIMDI;
  a.adimlar = a.adimlar.map((s) => ({ ...s, simdi: SIMDI }));
  return a;
};
const storyMetni = (s, kosu, maliyet) => {
  if (typeof storyHtml === 'function') return storyHtml(s, kosu, maliyet);
  // storyHtml ayrıca dışa açılmadıysa aynı davranışı Epic bölmesinden doğrula
  return epicSagHtml({ no: '7', ad: 'Epic 7 — Koşu', durum: 'gelistirme', adimlar: [s], simdi: kosu?.simdi }, false, kosu, maliyet);
};
const kosuBos = () => ({ calisan: null, sira: [], bekleyen: null, son: {} });

// Senaryo 1: Epic geliştirmede, story'ler Kabul onaylı → her bitmemiş onaylı story'de "Koştur", üstte "Epic'i koştur"
{
  const h = epicSagHtml(ayrinti(), false, kosuBos(), { storyler: {} });
  assert.match(h, /data-kostur="5"/, 'bitmemiş onaylı story 5 için Koştur düğmesi');
  assert.match(h, /data-kostur="9"/, 'bitmemiş onaylı story 9 için Koştur düğmesi');
  assert.match(h, /data-epic-kostur/, "üstte Epic'i koştur düğmesi");
  assert.match(h, /Koştur/, 'düğme metni Koştur');
  assert.doesNotMatch(h, /data-kostur="8"/, 'bitmiş story için Koştur yok');
}

// Senaryo 2: Bir story koşuyor → canlı satırda "koşuyor · model · deneme 1/2 · aşama"
{
  const s5 = canliAyrinti().adimlar.find((s) => s.no === 5);
  const kosu = { calisan: 5, sira: [], bekleyen: null, son: {}, simdi: SIMDI };
  const h = storyMetni(s5, kosu, { storyler: {} });
  assert.match(h, /kosu-canli/, 'canlı satır gösterilir');
  assert.match(h, /koşuyor/i, 'koşuyor ifadesi');
  assert.ok(h.includes(SIMDI.model), 'model görünür');
  assert.match(h, /deneme 1\/2/, 'deneme 1/2 görünür');
  assert.ok(h.includes(SIMDI.aciklama), 'aşama (açıklama) görünür');

  // Sınır: anlık görüntü başka adımı gösteriyorsa canlı satır yok
  const baska = { ...SIMDI, adim: 6 };
  const s5b = { ...s5, simdi: baska };
  const hBaska = storyMetni(s5b, { calisan: null, sira: [], bekleyen: null, son: {}, simdi: baska }, { storyler: {} });
  assert.doesNotMatch(hBaska, /kosu-canli/, 'başka adım koşarken satır canlı görünmez');
}

// Senaryo 3: Story bitti → satırda sonuç ve story'nin token ve maliyeti görünür
{
  const s8 = ayrinti().adimlar.find((s) => s.no === 8);
  const kosu = { calisan: null, sira: [], bekleyen: null, son: { 8: { kod: 0, ileti: 'geçti', cikti: [] } } };
  const maliyet = { storyler: { 8: { token: 12000, maliyet: 0.42, pay: null } } };
  const h = storyMetni(s8, kosu, maliyet);
  assert.ok(h.includes('geçti'), 'sonuç iletisi görünür');
  assert.match(h, /12 bin token/, 'token "N bin token" biçiminde');
  assert.match(h, /0[.,]42/, 'story maliyeti görünür');
  assert.doesNotMatch(h, /data-kostur="8"/, 'bitmiş story koşturulamaz');
}

// Senaryo 4: Sırada bekleyen story'ler → satırlarında "sırada"
{
  const kosu = { calisan: null, sira: [5, 9], bekleyen: null, son: {} };
  const a = ayrinti();
  for (const no of [5, 9]) {
    const h = storyMetni(a.adimlar.find((s) => s.no === no), kosu, { storyler: {} });
    assert.match(h, /sırada/, `story ${no} satırında sırada`);
  }
  const h8 = storyMetni(a.adimlar.find((s) => s.no === 8), { calisan: null, sira: [5], bekleyen: null, son: {} }, { storyler: {} });
  assert.doesNotMatch(h8, /sırada/, 'sırada olmayan story sırada yazmaz');
}

// Senaryo 5: Kota dolu ve story bekliyor → durum çubuğunda "Kota 15:00'te açılıyor · 2 story bekliyor"
{
  const acilis = new Date(2026, 11, 6, 15, 0, 0).toISOString(); // yerel saat 15:00
  const parcalar = cubukVerisi({ abonelikler: [] }, { hazir: true }, null, { calisan: null, sira: [], bekleyen: { nolar: [5, 9], acilis }, son: {} });
  const kota = parcalar.find((p) => /Kota/.test(p.metin));
  assert.ok(kota, 'kota parçası var: ' + JSON.stringify(parcalar));
  assert.match(kota.metin, /Kota 15:00['’]te açılıyor · 2 story bekliyor/, 'kota saati ve bekleyen sayısı');
  assert.equal(kota.tur, 'uyari', 'kota parçası uyarı türünde');

  const yok = cubukVerisi({ abonelikler: [] }, { hazir: true }, null, { calisan: null, sira: [], bekleyen: null, son: {} });
  assert.ok(!yok.some((p) => /Kota .* açılıyor/.test(p.metin)), 'bekleyen yoksa kota satırı yok');
}

// Senaryo 6: Story Kabul onaysız → Epic açılır, o story'de "Koştur" görünmez
{
  const h = epicSagHtml(ayrinti(), false, kosuBos(), { storyler: {} });
  assert.doesNotMatch(h, /data-kostur="6"/, 'onaysız story için Koştur yok');

  // Hiç bitmemiş onaylı story yoksa "Epic'i koştur" da yok
  const tekOnaysiz = epicAyrinti({ plan: { kategoriler: [
    { no: '9', ad: 'Epic 9', durum: 'gelistirme', adimlar: [story(66, { kabulOnay: false })] },
  ] } }, '9');
  const h9 = epicSagHtml(tekOnaysiz, false, kosuBos(), { storyler: {} });
  assert.doesNotMatch(h9, /data-kostur="66"/, 'onaysız story koşturulamaz');
  assert.doesNotMatch(h9, /data-epic-kostur/, 'onaylı bitmemiş story yoksa Epic koşturulamaz');
}

// ---------------------------------------------------------------------------
// Gerçek pencere: geçici kökte sahte mdk-adim ile "Koştur" → canlı satır → sonuç
// ---------------------------------------------------------------------------
const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-kosu-ekran e2e atlandı (Electron ikilisi yok ya da macOS değil)');
  console.log('uygulama-kosu-ekran ok');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 5. Koşan story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kabul onayı: evet', '  - Kapı: `node -e 0`', '',
  '- [ ] 6. Onaysız story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');

const T = depo({ 'PLAN.md': PLAN });
mkdirSync(join(T, 'epic', '7'), { recursive: true });
writeFileSync(join(T, 'epic', '7', 'is.md'), '# Deneme işi\n');
// /api/maliyet bu ayın kaydından story 5'in token ve maliyetini okur
writeFileSync(join(T, 'metrikler.jsonl'), JSON.stringify({ ts: Date.now(), adim: 5, yurutucu: 'opencode', model: 'sahte-model', token: 50000, maliyet: 0.5, gecti: true }) + '\n');

// Uygulamayı geçici köke kopyala: mdk kökü de bu kök olsun, böylece sahte mdk-adim.mjs çalışsın.
cpSync(join(KOK, 'uygulama'), join(T, 'uygulama'), { recursive: true, filter: (s) => !s.includes('node_modules') && !s.endsWith('package-lock.json') });
symlinkSync(join(KOK, 'uygulama', 'node_modules'), join(T, 'uygulama', 'node_modules'), 'dir');
symlinkSync(join(KOK, 'panel'), join(T, 'panel'), 'dir');
writeFileSync(join(T, '.gitignore'), 'durum.json\nmetrikler.jsonl\n.mdk-log/\nnode_modules/\n');

// Sahte mdk-adim: canlı durum yazar, serbest bırakılınca story'yi bitmiş işaretleyip 0 ile çıkar.
writeFileSync(join(T, 'mdk-adim.mjs'), `import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const no = Number(process.argv[2]);
const kok = process.cwd();
writeFileSync(join(kok, 'durum.json'), JSON.stringify({ adim: no, model: 'sahte-model', deneme: 1, durum: 'calisiyor', aciklama: 'Dosyalar okunuyor', ts: Date.now() }));
writeFileSync(join(kok, '.basladi-' + no), '1');
while (!existsSync(join(kok, '.birak-' + no))) await new Promise((r) => setTimeout(r, 20));
const plan = readFileSync(join(kok, 'PLAN.md'), 'utf8').replace(new RegExp('^- \\\\[ \\\\] ' + no + '\\\\.', 'gm'), '- [x] ' + no + '.');
writeFileSync(join(kok, 'PLAN.md'), plan);
writeFileSync(join(kok, 'durum.json'), JSON.stringify({ adim: no, model: 'sahte-model', deneme: 1, durum: 'gecti', aciklama: 'bitti', ts: Date.now() }));
process.exit(0);
`);

const SAHTE_CLAUDE = join(T, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
commit(T, 'ilk');

const PORT = 9600 + Math.floor(Math.random() * 300);
const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(T, '.electron-veri')}`], {
  cwd: join(T, 'uygulama'),
  env: { ...process.env, MDK_PROJE: T, MDK_CLAUDE: SAHTE_CLAUDE },
  stdio: 'ignore',
});

async function sayfaBul() {
  for (let i = 0; i < 100; i++) {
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
  ws.onclose = () => { for (const [, coz] of bek) { coz({}); } bek.clear(); };
  await gonder('Runtime.enable'); await gonder('Log.enable');
  const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const bekle = async (ifade, ad) => {
    for (let i = 0; i < 100; i++) {
      if (await degerlendir(ifade)) return;
      await uyu(250);
    }
    throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 600)) + ' · hatalar: ' + JSON.stringify(hatalar));
  };

  await bekle(`!!document.querySelector('[data-epic="7"]')`, 'Epic satırı');
  await degerlendir(`document.querySelector('[data-epic="7"]').click()`);
  await bekle(`document.body.innerText.includes('Koşan story')`, 'Epic ayrıntısı');

  // Senaryo 1: onaylı bitmemiş story'de Koştur, üstte Epic'i koştur
  await bekle(`!!document.querySelector('[data-kostur="5"]') && !!document.querySelector('[data-epic-kostur]')`, 'Koştur düğmeleri');

  // Senaryo 6: onaysız story'de Koştur yok
  assert.equal(await degerlendir(`!!document.querySelector('[data-kostur="6"]')`), false, 'onaysız story Koştur göstermez');

  // Senaryo 2: Koştur → canlı satır
  await degerlendir(`document.querySelector('[data-kostur="5"]').click()`);
  await bekle(`(() => { const c = document.querySelector('.kosu-canli'); return !!c && c.innerText.includes('sahte-model'); })()`, 'canlı satır');
  const canli = String(await degerlendir(`document.querySelector('.kosu-canli')?.innerText || ''`));
  assert.match(canli, /koşuyor/i, 'canlı satırda koşuyor');
  assert.match(canli, /deneme 1\/2/, 'canlı satırda deneme 1/2');
  assert.ok(canli.includes('Dosyalar okunuyor'), 'canlı satırda aşama: ' + canli);

  // Senaryo 3: story biter → ekran kendiliğinden yenilenir, sonuç ve maliyet görünür
  writeFileSync(join(T, '.birak-5'), '1');
  await bekle(`document.body.innerText.includes('geçti') && document.body.innerText.includes('50 bin token')`, 'sonuç ve token');
  const govde = String(await degerlendir('document.body.innerText'));
  assert.ok(govde.includes('geçti'), 'sonuç iletisi görünür');
  assert.match(govde, /50 bin token/, 'story token görünür');
  assert.match(govde, /0[.,]50?/, 'story maliyeti görünür');

  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol hatası olmamalı');
  ws.close();
} finally {
  // Sahte işçi serbest bırakılmadan kapatılırsa süreç sızmasın
  try { if (existsSync(join(T, '.basladi-5')) && !existsSync(join(T, '.birak-5'))) writeFileSync(join(T, '.birak-5'), '1'); } catch {}
  c.kill();
  await uyu(400);
}

console.log('uygulama-kosu-ekran ok');
