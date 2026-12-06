// Kapı: story 267 — Personalar ekranı (uygulama/ekran/persona.mjs).
// Saf HTML: personaOrta. Gerçek pencere (geçici proje klasöründe): menü → Personalar → sil, ekle, geri bildirim.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';
import { personaOrta, personaBagla } from '../uygulama/ekran/persona.mjs';

const TAKIM = {
  proje: 'deneme',
  personalar: [
    { ad: 'Ayşe Bekçi', optimize: 'bilişsel yükü azaltmak', korluk: 'hızı kısabilir', soru: 'kaç karar?' },
    { ad: 'Berk Yönetici', optimize: 'günlük akış', korluk: 'yeni kullanıcıyı unutur', soru: 'kaç tık?' },
  ],
};
const duz = (h) => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

// Senaryo 1: Personalar seçilince takım kartlarla görünür.
{
  assert.equal(typeof personaBagla, 'function', 'personaBagla dışa aktarılır');
  const h = personaOrta(TAKIM);
  assert.equal((h.match(/class="[^"]*\bpersona-kart\b/g) || []).length, 2, 'her persona bir kart');
  assert.ok(duz(h).includes('Ayşe Bekçi') && duz(h).includes('Berk Yönetici'), 'adlar görünür');
  assert.ok(duz(h).includes('bilişsel yükü azaltmak'), 'optimize alanı görünür');
  assert.match(h, /data-persona-sil="0"/, 'her kartta sil düğmesi');
  assert.match(h, /data-persona-sil="1"/);
  assert.match(h, /<form[^>]*data-persona-yorum="0"/, 'her kartta geri bildirim formu');
  assert.match(h, /<form[^>]*id="persona-ekle"/, 'ekleme formu');
  for (const ad of ['ad', 'optimize', 'korluk', 'soru']) assert.match(h, new RegExp(`name="${ad}"`), `ekleme formunda ${ad} alanı`);
  assert.ok(duz(personaOrta({ personalar: [] })).includes('henüz persona yok'), 'boş takım iletisi');
  assert.ok(duz(personaOrta(null)).includes('henüz persona yok'), 'takım yoksa boş ileti');
  const ad = personaOrta({ personalar: [{ ad: '<b>x</b>', optimize: 'y' }] });
  assert.ok(!ad.includes('<b>x</b>'), 'metin kaçışlanır');
  const kaynak = readFileSync(join(KOK, 'uygulama', 'ekran', 'persona.mjs'), 'utf8');
  assert.ok(!/from\s+['"][^'"]*panel\//.test(kaynak), 'panel/ altından içe aktarım yok');
}

// Senaryo 2 ve 3: gerçek pencerede sil, ekle, geri bildirim; takım dosyası güncellenir, ekran yenilenir.
const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-persona gerçek pencere bölümü atlandı (Electron ikilisi yok ya da macOS değil)');
} else {
  const PLAN = ['Görev kod: m/a', '', '## Epic 7 — Deneme', '- Durum: gelistirme', '', '- [ ] 1. Deneme', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
  const R = depo({ 'PLAN.md': PLAN, 'persona/takim.json': JSON.stringify(TAKIM, null, 2) + '\n' });
  commit(R, 'ilk');
  const takim = () => JSON.parse(readFileSync(join(R, 'persona', 'takim.json'), 'utf8'));

  const PORT = 9400 + Math.floor(Math.random() * 400);
  const SAHTE_CLAUDE = join(R, '.sahte-claude');
  writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
  chmodSync(SAHTE_CLAUDE, 0o755);
  mkdirSync(join(R, '.claude-projeler'), { recursive: true });
  const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(R, '.electron-veri')}`], {
    cwd: join(KOK, 'uygulama'),
    env: { ...process.env, MDK_PROJE: R, MDK_CLAUDE: SAHTE_CLAUDE, CLAUDE_PROJECTS: join(R, '.claude-projeler') },
    stdio: 'ignore',
  });
  const sayfaBul = async () => {
    for (let i = 0; i < 80; i++) {
      try {
        const s = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page');
        if (s) return s;
      } catch {}
      await uyu(250);
    }
    throw new Error('pencere açılmadı');
  };
  const dosyaBekle = async (kosul, ad) => {
    for (let i = 0; i < 80; i++) { try { if (kosul(takim())) return; } catch {} await uyu(250); }
    throw new Error('takım dosyası güncellenmedi: ' + ad + ' · ' + readFileSync(join(R, 'persona', 'takim.json'), 'utf8'));
  };

  try {
    const ws = new WebSocket((await sayfaBul()).webSocketDebuggerUrl);
    let id = 0;
    const bek = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); } };
    await new Promise((coz) => (ws.onopen = coz));
    const gonder = (method, params = {}) => new Promise((coz) => {
      const i = ++id; bek.set(i, coz); ws.send(JSON.stringify({ id: i, method, params }));
      setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000);
    });
    await gonder('Runtime.enable');
    const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
    const bekle = async (ifade, ad) => {
      for (let i = 0; i < 80; i++) { if (await degerlendir(ifade)) return; await uyu(250); }
      throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 600)));
    };
    const orta = (metin) => `document.getElementById('orta').innerText.includes(${JSON.stringify(metin)})`;
    const formGonder = (secici, alanlar) => `(() => {
      const f = document.querySelector(${JSON.stringify(secici)});
      if (!f) return false;
      for (const [ad, deger] of Object.entries(${JSON.stringify(alanlar)})) {
        const el = f.querySelector('[name="' + ad + '"]');
        el.value = deger; el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      return true;
    })()`;

    // Senaryo 1 (pencere): menüden Personalar → kartlar görünür.
    await bekle(`!!document.querySelector('#sol [data-ekran="persona"]')`, 'menü');
    await degerlendir(`document.querySelector('#sol [data-ekran="persona"]').click()`);
    await bekle(`${orta('Ayşe Bekçi')} && ${orta('Berk Yönetici')}`, 'persona kartları');

    // Senaryo 2: persona silinir → takım dosyası güncellenir, ekran yenilenir.
    await degerlendir(`document.querySelector('#orta [data-persona-sil="1"]').click()`);
    await dosyaBekle((t) => t.personalar.length === 1 && t.personalar[0].ad === 'Ayşe Bekçi', 'silme');
    // Yeniden çizim sırasında orta bölme bir an boş kalabilir: kalan persona ve ekleme formu görünene kadar bekle.
    await bekle(`!${orta('Berk Yönetici')} && ${orta('Ayşe Bekçi')} && !!document.querySelector('#orta form#persona-ekle')`, 'silinen persona ekrandan kalkar');

    // Senaryo 2: persona eklenir → takım dosyası güncellenir, ekran yenilenir.
    assert.ok(await degerlendir(formGonder('#orta form#persona-ekle', { ad: 'Cem Ürün', optimize: 'ürün değeri', korluk: 'maliyet', soru: 'hangi sorun?' })), 'ekleme formu bulunur');
    await dosyaBekle((t) => t.personalar.some((p) => p.ad === 'Cem Ürün' && p.optimize === 'ürün değeri'), 'ekleme');
    await bekle(`${orta('Cem Ürün')} && !!document.querySelector('#orta form[data-persona-yorum="0"]')`, 'eklenen persona görünür');

    // Senaryo 3: geri bildirim gönderilir → kaydedilir (personanın yorumlar listesi) ve görünür.
    assert.ok(await degerlendir(formGonder('#orta form[data-persona-yorum="0"]', { metin: 'daha kısa sor' })), 'geri bildirim formu bulunur');
    await dosyaBekle((t) => (t.personalar[0].yorumlar || []).some((y) => (typeof y === 'string' ? y : y.metin) === 'daha kısa sor'), 'geri bildirim');
    await bekle(orta('daha kısa sor'), 'geri bildirim ekranda görünür');

    ws.close();
  } finally {
    c.kill();
    await uyu(300);
  }
  console.log('uygulama-persona gerçek pencere ok');
}
console.log('uygulama-persona ok');
