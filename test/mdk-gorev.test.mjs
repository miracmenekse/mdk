// Kapı: PLAN adım 335 — görev sözleşmesi: YZ çağrısı şemalı, bütçeli ve yedekli olur.
// gorevCalistir({ ad, girdi, sema, modeller, onarim, sure, kos, kok }): kos({ model, istem }) → ham metin (sahte model).
// Geçerli JSON → { ok: true, cikti, model }; .mdk-log/gorev.jsonl'a aktor "yz" kaydı. Geçersiz → en çok `onarim`
// onarım isteği (hata listesiyle), sonra sıradaki model; hepsi tükenir ya da süre dolarsa { ok: false, neden }.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gecici, join } from './yardim.mjs';
import { gorevCalistir, semaDenetle } from '../mdk-gorev.mjs';

const SEMA = {
  type: 'object',
  required: ['secim', 'gerekce'],
  properties: { secim: { type: 'string', enum: ['onay', 'red'] }, gerekce: { type: 'string' }, etiketler: { type: 'array', items: { type: 'string' } } },
};
const kayitlar = (kok) => readFileSync(join(kok, '.mdk-log', 'gorev.jsonl'), 'utf8').trim().split('\n').map((s) => JSON.parse(s));

// Şema doğrulayıcı: type, required, enum, properties, items
{
  assert.deepEqual(semaDenetle({ secim: 'onay', gerekce: 'x', etiketler: ['a'] }, SEMA), []);
  const h = semaDenetle({ secim: 'belki', etiketler: [1] }, SEMA);
  assert.ok(h.some((x) => /gerekce/.test(x)), 'eksik alan söylenmeli: ' + h.join(' | '));
  assert.ok(h.some((x) => /secim/.test(x)), 'enum dışı söylenmeli');
  assert.ok(h.some((x) => /etiketler/.test(x)), 'items türü söylenmeli');
}

// Senaryo 1: geçerli JSON döndüren model → çıktı şemadan geçer, "yz" aktörlü kayıt düşer.
{
  const kok = gecici('gorev-');
  const r = await gorevCalistir({ ad: 'yorum', girdi: 'tamam', sema: SEMA, modeller: ['m/a'], kok,
    kos: async () => 'Sonuç:\n```json\n{"secim":"onay","gerekce":"olumlu"}\n```' });
  assert.equal(r.ok, true, 'Senaryo 1: ok');
  assert.deepEqual(r.cikti, { secim: 'onay', gerekce: 'olumlu' }, 'Senaryo 1: çıktı');
  assert.equal(r.model, 'm/a', 'Senaryo 1: model');
  const k = kayitlar(kok);
  assert.equal(k.length, 1, 'Senaryo 1: tek kayıt');
  assert.equal(k[0].aktor, 'yz', 'Senaryo 1: aktör yz');
  assert.equal(k[0].ad, 'yorum', 'Senaryo 1: görev adı');
  assert.equal(k[0].ok, true, 'Senaryo 1: kayıtta ok');
}

// Senaryo 2: şemaya uymayan yanıt → hata listesiyle en çok 2 onarım isteği; onarılırsa geçer.
{
  const kok = gecici('gorev-');
  const istemler = [];
  const yanitlar = ['{"secim":"belki"}', 'bozuk json {', '{"secim":"red","gerekce":"olumsuz"}'];
  const r = await gorevCalistir({ ad: 'yorum', girdi: 'hayır', sema: SEMA, modeller: ['m/a'], kok,
    kos: async ({ model, istem }) => { istemler.push({ model, istem }); return yanitlar.shift(); } });
  assert.equal(r.ok, true, 'Senaryo 2: ikinci onarımda geçmeli');
  assert.equal(istemler.length, 3, 'Senaryo 2: 1 ilk + 2 onarım');
  assert.match(istemler[1].istem, /gerekce/, 'Senaryo 2: onarım istemi hata listesini (eksik alan) içermeli');
  assert.match(istemler[1].istem, /secim/, 'Senaryo 2: onarım istemi enum hatasını içermeli');
  assert.equal(kayitlar(kok).at(-1).onarim, 2, 'Senaryo 2: kayıtta onarım sayısı');
}

// Senaryo 3: onarımdan sonra da geçersiz → sıradaki modele geçilir.
{
  const kok = gecici('gorev-');
  const cagri = [];
  const r = await gorevCalistir({ ad: 'yorum', girdi: 'x', sema: SEMA, modeller: ['m/a', 'm/b'], onarim: 2, kok,
    kos: async ({ model }) => { cagri.push(model); return model === 'm/a' ? '{"secim":1}' : '{"secim":"onay","gerekce":"g"}'; } });
  assert.deepEqual(cagri, ['m/a', 'm/a', 'm/a', 'm/b'], 'Senaryo 3: a üç kez (1 + 2 onarım), sonra b');
  assert.equal(r.ok, true, 'Senaryo 3: b ile geçmeli');
  assert.equal(r.model, 'm/b', 'Senaryo 3: model b');
}

// Senaryo 4: tüm modeller tükenir ya da süre dolar → { ok: false, neden }, hiçbir durum değişmez.
{
  const kok = gecici('gorev-');
  const r = await gorevCalistir({ ad: 'yorum', girdi: 'x', sema: SEMA, modeller: ['m/a', 'm/b'], onarim: 1, kok,
    kos: async ({ model }) => { if (model === 'm/b') throw new Error('kota'); return 'yanıt yok'; } });
  assert.equal(r.ok, false, 'Senaryo 4: tükenince ok false');
  assert.ok(typeof r.neden === 'string' && r.neden, 'Senaryo 4: neden söylenmeli');
  assert.ok(!existsSync(join(kok, '.mdk')), 'Senaryo 4: olay günlüğü/durum yazılmamalı');
  assert.deepEqual(readdirSync(kok).sort(), ['.mdk-log'], 'Senaryo 4: kök yalnız günlük dizini içermeli');
  assert.equal(kayitlar(kok).at(-1).ok, false, 'Senaryo 4: başarısızlık da kayda düşer');

  const kok2 = gecici('gorev-');
  const t0 = Date.now();
  const r2 = await gorevCalistir({ ad: 'yorum', girdi: 'x', sema: SEMA, modeller: ['m/a', 'm/b'], sure: 0.3, kok: kok2,
    kos: () => new Promise(() => {}) });
  assert.equal(r2.ok, false, 'Senaryo 4 (süre): ok false');
  assert.match(r2.neden, /süre/, 'Senaryo 4 (süre): neden süre');
  assert.ok(Date.now() - t0 < 3000, 'Senaryo 4 (süre): bütçe aşılmamalı');
}

console.log('mdk-gorev ok');
process.exit(0);
