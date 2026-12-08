// Kapı (story 291): Pano ekleri, Enter/Shift+Enter ve sürükle-bırak gerçek uygulamada (ekran.mjs) çalışır.
// Gerçek Electron + geçici depo + sahte claude/sorgu; uygulama-istek-e2e kalıbı. Planlayıcı yazdı (kapı modelleri kota/süre).
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ELECTRON, electronAc, KOK, depo, commit, uyu } from './yardim.mjs';

if (!ELECTRON) {
  console.log('uygulama-pano-ek-e2e atlandı (Electron ikilisi yok)');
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
const kullanici = join(R, '.electron-veri');
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
const e = await electronAc({ proje: R, kullanici, env: { MDK_CLAUDE: SAHTE_CLAUDE, MDK_OTURUM_SAHTE: SAHTE } });

const YAP = join(R, 'yapilacaklar.json');
const liste = () => { try { return JSON.parse(readFileSync(YAP, 'utf8')); } catch { return []; } };
const ham = () => { try { return readFileSync(YAP, 'utf8'); } catch { return ''; } };


// Pano'daki forma bir dosya bırakır (gerçek DataTransfer + DragEvent)
const birak = (ad, icerik) => `(() => {
  const dt = new DataTransfer();
  dt.items.add(new File([${JSON.stringify(icerik)}], ${JSON.stringify(ad)}, { type: 'image/png' }));
  const f = document.getElementById('istek');
  f.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
  f.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  return true;
})()`;
const enter = (shift) => `(() => { const k = document.getElementById('istek-metin'); k.focus(); k.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', shiftKey: ${shift}, bubbles: true, cancelable: true, composed: true })); return true; })()`;
const ciplerMetni = `(document.getElementById('istek-ekler')?.innerText || '')`;

try {
  const { gonder, degerlendir, hatalar } = e;
  const bekle = async (ifade, ad, kez = 60) => { for (let i = 0; i < kez; i++) { if (await degerlendir(ifade)) return; await uyu(250); } throw new Error('beklenen olmadı: ' + ad + ' · ekran: ' + JSON.stringify(String(await degerlendir('document.body.innerText')).slice(0, 400)) + ' · hatalar: ' + JSON.stringify(hatalar)); };
  const panoHazir = `!!document.getElementById('istek-metin')?.matches(':defined') && !!document.querySelector('#pano-kartlar') && !!document.querySelector('#istek [type=submit]')?.matches(':defined')`;

  // Senaryo 1: veri yüklenmiş Pano'da çok satırlı kutu, ek alanı ve "Dosya ekle" düğmesi
  await bekle(panoHazir, 'Senaryo 1: Pano veriyle çizildi');
  await uyu(1000);
  assert.equal(await degerlendir(`document.getElementById('istek-metin')?.tagName`), 'WA-TEXTAREA', 'Senaryo 1: istek kutusu wa-textarea');
  assert.ok(await degerlendir(`!!document.getElementById('istek-ekler')`), 'Senaryo 1: #istek-ekler var');
  assert.ok(await degerlendir(`!!document.querySelector('#istek [data-dosya-ekle]')`), 'Senaryo 1: "Dosya ekle" düğmesi var');

  // Senaryo 2: Shift+Enter gönderim yapmaz
  const once = ham();
  await degerlendir(`(() => { document.getElementById('istek-metin').value = 'ilk satır\\nikinci satır'; return true; })()`);
  await degerlendir(enter(true));
  await uyu(2000);
  assert.equal(ham(), once, 'Senaryo 2: Shift+Enter yapılacaklara yazmaz');

  // Senaryo 4: bırakılan dosya çip olarak görünür
  await degerlendir(birak('a.png', 'abc'));
  await bekle(`${ciplerMetni}.includes('a.png')`, 'Senaryo 4: a.png çipi');

  // Senaryo 5: × ile ek kalkar
  await degerlendir(`document.querySelector('#istek-ekler [data-ek-sil]').click()`);
  await bekle(`!${ciplerMetni}.includes('a.png')`, 'Senaryo 5: çip kalktı');

  // Senaryo 3 + 6: Enter gönderir; metnin tamamı ve ek kaydedilir; başarıdan sonra kutu ve çipler boşalır
  await degerlendir(birak('a.png', 'abc'));
  await bekle(`${ciplerMetni}.includes('a.png')`, 'Senaryo 6: a.png yeniden eklendi');
  const onceSayi = liste().length;
  await degerlendir(enter(false));
  for (let i = 0; i < 80 && liste().length === onceSayi; i++) await uyu(250);
  const son = liste().at(-1);
  assert.equal(liste().length, onceSayi + 1, 'Senaryo 3: Enter iş ekler');
  const tumMetin = `${son.baslik}\n${son.not}`;
  assert.ok(tumMetin.includes('ilk satır') && tumMetin.includes('ikinci satır'), 'Senaryo 3: iki satır da yapılacaklarda');
  const ekYolu = join(R, 'yapilacak-ek', String(son.id), 'a.png');
  for (let i = 0; i < 40 && !existsSync(ekYolu); i++) await uyu(250);
  assert.equal(readFileSync(ekYolu, 'utf8'), 'abc', 'Senaryo 6: ek bayt bayt aynı yazıldı');
  await bekle(`!!document.querySelector('.epic-sec.secili')`, 'Senaryo 6: yeni Epic açıldı');
  await degerlendir(`document.querySelector('[data-ekran="pano"]').click()`);
  await bekle(panoHazir, 'Senaryo 6: Pano geri açıldı');
  assert.equal(await degerlendir(`document.getElementById('istek-metin')?.value`), '', 'Senaryo 6: kutu boşaldı');
  assert.ok(!(await degerlendir(`${ciplerMetni}.includes('a.png')`)), 'Senaryo 6: çipler boşaldı');

  // Senaryo 7: gönderim hata verir → metin ve çipler yerinde kalır
  renameSync(YAP, `${YAP}.yedek`);
  mkdirSync(YAP);
  await degerlendir(`(() => { document.getElementById('istek-metin').value = 'hata denemesi'; return true; })()`);
  await degerlendir(birak('b.png', 'xyz'));
  await bekle(`${ciplerMetni}.includes('b.png')`, 'Senaryo 7: b.png çipi');
  await degerlendir(enter(false));
  await bekle(`(document.getElementById('istek-durum')?.innerText || '').trim().length > 0`, 'Senaryo 7: hata iletisi');
  await uyu(1000);
  assert.equal(await degerlendir(`document.getElementById('istek-metin')?.value`), 'hata denemesi', 'Senaryo 7: metin kaldı');
  assert.ok(await degerlendir(`${ciplerMetni}.includes('b.png')`), 'Senaryo 7: çip kaldı');

  assert.deepEqual(hatalar.filter(Boolean).filter((h) => !/yapilacaklar\.json|500|Internal Server Error/i.test(h)), [], 'konsol hatası olmamalı');
} finally {
  await e.kapat();
}

console.log('uygulama-pano-ek-e2e ok');
