// Kapı: PLAN adım 343 — otonom döngü: onaylanan plan kendiliğinden koşar.
// kosuYoneticisi({ otomatik: () => bool, izle: (yol, cb) => kapat }): olay günlüğündeki yeni plan_onaylandi olayında
// ayar açıksa Epic'in story'leri kendiliğinden sıraya alınır. Kota (6) → bekler ve açılışta sürer; eskale (2) → yalnız o
// Epic durur. Ayar uygulama/ayar.mjs'te `otomatikKosu` adıyla tutulur.
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { KOK, gecici, join, mkdirSync, oku, uyu, writeFileSync } from './yardim.mjs';
import { appendFileSync } from 'node:fs';
import { kosuYoneticisi } from '../uygulama/kosu.mjs';
import { ayarOku, ayarYaz } from '../uygulama/ayar.mjs';

const PLAN = `Görev kod: a/x

## Epic 1 — Bir
- Durum: gelistirme

- [ ] 1. A
  - Kapı: \`node -e "0"\`
- [ ] 2. B
  - Kapı: \`node -e "0"\`

## Epic 2 — İki
- Durum: gelistirme

- [ ] 3. C
  - Kapı: \`node -e "0"\`
- [ ] 4. D
  - Kapı: \`node -e "0"\`
`;
let seq = 0;
const olayYaz = (kok, no, storyler) => appendFileSync(join(kok, '.mdk', 'olaylar.jsonl'), JSON.stringify({ seq: ++seq, ts: new Date().toISOString(), tur: 'plan_onaylandi', varlik: 'epic', veri: { no, storyler }, aktor: 'kod', anahtar: `p${seq}` }) + '\n');

function kur({ otomatik = () => true } = {}) {
  const kok = gecici('otonom-');
  writeFileSync(join(kok, 'PLAN.md'), PLAN);
  mkdirSync(join(kok, '.mdk'), { recursive: true });
  writeFileSync(join(kok, '.mdk', 'olaylar.jsonl'), '');
  const cocuklar = [];
  const spawn = (komut, args) => {
    const c = new EventEmitter();
    c.stdout = new EventEmitter(); c.stderr = new EventEmitter(); c.stdin = { end() {} }; c.pid = 0; c.kill = () => {};
    c.no = Number(args[1]);
    cocuklar.push(c);
    return c;
  };
  const zaman = [];
  const zamanlayici = (fn, ms) => { zaman.push({ fn, ms }); return zaman.length; };
  let tetik = null;
  const izle = (yol, cb) => { tetik = cb; return () => {}; };
  return { kok, cocuklar, zaman, tetikle: () => tetik?.(), olusur: (ek = {}) => kosuYoneticisi({ tavan: () => 1, kok, mdkKok: KOK, spawn, zamanlayici, otomatik, izle, uzlas: async () => {}, ...ek }) };
}
const baslayanlar = (P) => P.cocuklar.map((c) => c.no);
const bitir = async (c, kod) => { c.emit('close', kod); await uyu(20); };

// Senaryo 1: Otomatik koşu açık, plan onaylandı → "Koştur"a basılmadan story'ler sıraya alınır; eski onaylar yok sayılır.
{
  const P = kur();
  olayYaz(P.kok, 2, [3, 4]); // yönetici açılmadan önceki onay: kendiliğinden başlamamalı
  const y = P.olusur();
  await uyu(30);
  P.tetikle(); await uyu(30);
  assert.deepEqual(baslayanlar(P), [], 'Senaryo 1: açılıştan önceki onay koşu başlatmamalı');
  olayYaz(P.kok, 1, [1, 2]);
  P.tetikle(); await uyu(30);
  assert.deepEqual(baslayanlar(P), [1], 'Senaryo 1: onaylanan Epic\'in ilk story\'si kendiliğinden başlamalı');
  assert.deepEqual(y.durum().sira, [2], 'Senaryo 1: kalan story sırada');
  P.tetikle(); await uyu(30);
  assert.deepEqual(y.durum().sira, [2], 'Senaryo 1: aynı onay ikinci kez sıraya eklenmemeli');
  await bitir(P.cocuklar[0], 0);
  assert.deepEqual(baslayanlar(P), [1, 2], 'Senaryo 1: sıradaki story kendiliğinden');
  await bitir(P.cocuklar[1], 0);
}

// Senaryo 2: kota doldu (çıkış 6) → yeni koşu başlamaz, açılış saatinde kendiliğinden devam eder.
{
  const P = kur();
  P.olusur();
  olayYaz(P.kok, 1, [1, 2]);
  P.tetikle(); await uyu(30);
  await bitir(P.cocuklar[0], 6);
  assert.deepEqual(baslayanlar(P), [1], 'Senaryo 2: kota dolunca yeni koşu başlamamalı');
  const bekleme = P.zaman.at(-1);
  assert.ok(bekleme && bekleme.ms > 0, 'Senaryo 2: açılış için zamanlayıcı kurulmalı');
  bekleme.fn(); await uyu(30);
  assert.deepEqual(baslayanlar(P), [1, 1], 'Senaryo 2: açılışta aynı story kendiliğinden yeniden başlamalı');
  await bitir(P.cocuklar[1], 0);
  await bitir(P.cocuklar[2], 0);
}

// Senaryo 3: story eskale oldu (çıkış 2) → o Epic durur, diğer Epic sürer.
{
  const P = kur();
  P.olusur();
  olayYaz(P.kok, 1, [1, 2]);
  olayYaz(P.kok, 2, [3, 4]);
  P.tetikle(); await uyu(30);
  assert.deepEqual(baslayanlar(P), [1], 'Senaryo 3: ilk story başladı');
  await bitir(P.cocuklar[0], 2);
  assert.deepEqual(baslayanlar(P), [1, 3], 'Senaryo 3: Epic 1\'in 2\'si atlanmalı, Epic 2\'nin 3\'ü başlamalı');
  await bitir(P.cocuklar[1], 0);
  assert.deepEqual(baslayanlar(P), [1, 3, 4], 'Senaryo 3: Epic 2 sürmeli');
  await bitir(P.cocuklar[2], 0);
}

// Senaryo 4: ayar kapalı → plan onaylanır, hiçbir şey kendiliğinden başlamaz.
{
  const P = kur({ otomatik: () => false });
  P.olusur();
  olayYaz(P.kok, 1, [1, 2]);
  P.tetikle(); await uyu(30);
  assert.deepEqual(baslayanlar(P), [], 'Senaryo 4: ayar kapalıyken koşu başlamamalı');
}

// Ayar: otomatikKosu kalıcıdır ve proje yazılırken korunur (varsayılan kapalı).
{
  const T = gecici('otonom-ayar-'), f = join(T, 'ayar.json');
  assert.equal(ayarOku(f).otomatikKosu, false, 'ayar: varsayılan kapalı');
  ayarYaz(f, { otomatikKosu: true });
  ayarYaz(f, { proje: '/x' });
  const { proje, otomatikKosu } = ayarOku(f);
  assert.deepEqual({ proje, otomatikKosu }, { proje: '/x', otomatikKosu: true }, 'ayar: proje yazımı otomatikKosu\'yu korumalı');
  assert.match(oku(f), /"otomatikKosu": true/, 'ayar: dosyada otomatikKosu');
}

console.log('uygulama-otonom ok');
process.exit(0);
