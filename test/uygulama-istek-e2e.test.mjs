// Kapı: story 250 — Pano istek kutusu canlı güncellemelerde silinmez, gönderim sonucu görünür kalır
// Electron ikilisi yoksa atlanır (çıkış 0, "atlandı" basar). Pencere electronAc() ile görünmez açılır.
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { electronAc, ELECTRON, KOK, depo, commit, uyu } from './yardim.mjs';

if (!ELECTRON) {
  console.log('uygulama-istek-e2e atlandı (Electron ikilisi yok)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');

// Story 253'ten beri gönderim Claude oturumu açar: gerçek Claude çağrılmasın diye sessiz sahte verilir.
const SAHTE = join(R, '.sahte-sorgu.mjs');
writeFileSync(SAHTE, "export function query() { const it = (async function* () { await new Promise(() => {}); })(); it.setPermissionMode = async () => {}; it.interrupt = async () => {}; return it; }\n");

const kullanici = join(R, '.electron-veri');
// Gerçek Claude asla açılmasın: terminal (story 258) sahte claude'u çalıştırır
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
const e = await electronAc({ proje: R, kullanici, env: { MDK_CLAUDE: SAHTE_CLAUDE, MDK_OTURUM_SAHTE: SAHTE } });


try {
  const { gonder, degerlendir, hatalar } = e;
  const bekle = async (ifade, ad) => { for (let i = 0; i < 60; i++) { if (await degerlendir(ifade)) return; await uyu(250); } throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 400)) + ' · hatalar: ' + JSON.stringify(hatalar)); };

  const sayi = () => (readFileSync(join(R, 'PLAN.md'), 'utf8').match(/^## Epic /gm) || []).length;
  const dokun = (i) => writeFileSync(join(R, 'PLAN.md'), readFileSync(join(R, 'PLAN.md'), 'utf8') + `\n<!-- dokunma ${i} -->\n`);
  await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'istek kutusu');

  // Senaryo 1: kutuya yazılırken canlı güncelleme gelir → yazılan metin ve odak kaybolmaz
  await degerlendir(`(() => { const i = document.getElementById('istek-metin'); i.focus(); i.value = 'Pencereden gelen deneme işi'; })()`);
  dokun(1); await uyu(2500); dokun(2); await uyu(2500);
  assert.equal(await degerlendir(`document.getElementById('istek-metin')?.value`), 'Pencereden gelen deneme işi', 'güncellemeden sonra metin duruyor');
  assert.equal(await degerlendir(`document.activeElement?.id`), 'istek-metin', 'odak kutuda kalır');

  // Senaryo 2: "Plan modunda başlat"a basılır → iş yapılacaklara eklenip Epic'e çevrilir, sonuç görünür kalır
  const once = sayi();
  await degerlendir(`document.querySelector('#istek [type=submit]').click()`);
  // Story 253'ten beri başarıda uygulama yeni Epic'e geçer (sonuç = seçili yeni Epic) ve güncellemeden sonra orada kalır
  await bekle(`!!document.querySelector('.epic-sec.secili') && document.querySelector('.epic-sec.secili').innerText.includes('Pencereden gelen deneme işi')`, 'yeni Epic seçili');
  assert.equal(sayi(), once + 1, "PLAN'a yeni Epic eklendi");
  dokun(3); await uyu(2500);
  assert.ok(await degerlendir(`(document.querySelector('.epic-sec.secili')?.innerText || '').includes('Pencereden gelen deneme işi')`), 'güncellemeden sonra yeni Epic seçili kalır');
  await degerlendir(`document.querySelector('[data-ekran="pano"]').click()`);
  await bekle(`!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`, 'Pano');
  assert.equal(await degerlendir(`document.getElementById('istek-metin')?.value`), '', 'başarıdan sonra kutu boşalır');

  // Senaryo 3: kutu boşken basılır → gönderilmez, uyarı görünür ve güncellemede kaybolmaz
  const once2 = sayi();
  await degerlendir(`document.querySelector('#istek [type=submit]').click()`);
  await bekle(`(document.getElementById('istek-durum')?.textContent || '').includes('boş')`, 'boş uyarısı');
  dokun(4); await uyu(2500);
  assert.match(await degerlendir(`document.getElementById('istek-durum')?.textContent || ''`), /boş/, 'uyarı güncellemeden sonra duruyor');
  assert.equal(sayi(), once2, 'boş istek Epic açmaz');

  // Senaryo 4: gönderim sürerken düğme tekrar basılamaz ("Gönderiliyor…"), çift Epic açılmaz
  const once3 = sayi();
  await degerlendir(`(() => { document.getElementById('istek-metin').value = 'Çift tıklama denemesi'; const b = document.querySelector('#istek [type=submit]'); b.click(); b.click(); })()`);
  await bekle(`(document.querySelector('.epic-sec.secili')?.innerText || '').includes('Çift tıklama denemesi')`, 'ikinci sonuç');
  await uyu(1500);
  assert.equal(sayi(), once3 + 1, 'çift tıklama tek Epic açar');
  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol hatası olmamalı');
} finally {
  await e.kapat();
}

console.log('uygulama-istek-e2e ok');
