// Kapı: story 393 — uygulama koşuyu PATH'teki gerçek node ile başlatır.
// Kullanım: node test/uygulama-node-yolu.test.mjs
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { chmodSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { PassThrough } from 'node:stream';
import { KOK, WIN, gecici } from './yardim.mjs';
import { kosuYoneticisi } from '../uygulama/kosu.mjs';

const { nodeBul } = await import('../uygulama/kopru.mjs');

const NODE_ADI = WIN ? 'node.exe' : 'node';

const bekle = (kosul, ms = 8000, ad = 'koşul') => new Promise((coz, red) => {
  const bas = Date.now();
  const t = setInterval(() => {
    try {
      if (kosul()) { clearInterval(t); coz(); }
      else if (Date.now() - bas > ms) { clearInterval(t); red(new Error(`zaman aşımı: ${ad}`)); }
    } catch (hata) {
      clearInterval(t);
      red(hata);
    }
  }, 15);
});

function sahteNodeDizini({ calistirilabilir = true } = {}) {
  const dizin = gecici('node-yolu-');
  const yol = join(dizin, NODE_ADI);
  writeFileSync(yol, '');
  if (!WIN) chmodSync(yol, calistirilabilir ? 0o755 : 0o644);
  return { dizin, yol };
}

function projeKur(no) {
  const kok = gecici('node-yolu-proje-');
  writeFileSync(join(kok, 'PLAN.md'), [
    'Yürütücü: opencode',
    'Kabul onayı: zorunlu',
    '',
    '## Epic 1 — Deneme',
    '- Durum: gelistirme',
    '',
    `- [ ] ${no}. Story ${no}`,
    '  - Kabul: Verilen a, olunca b, beklenen c',
    '  - Kabul onayı: evet',
    '  - Kapı: `node -e 0`',
    '',
  ].join('\n'));
  writeFileSync(join(kok, 'sahte-adim.mjs'), '');
  return kok;
}

function sahteSpawnKur() {
  const cagrilar = [];
  const spawn = (komut, args, secenekler) => {
    cagrilar.push({ komut, args: [...(args || [])], secenekler: secenekler || {} });
    const cocuk = new EventEmitter();
    cocuk.stdin = new PassThrough();
    cocuk.stdout = new PassThrough();
    cocuk.stderr = new PassThrough();
    cocuk.kill = () => { queueMicrotask(() => cocuk.emit('close', 0)); };
    setImmediate(() => {
      cocuk.stdout.end();
      cocuk.stderr.end();
      setTimeout(() => cocuk.emit('close', 0), 10);
    });
    return cocuk;
  };
  return { spawn, cagrilar };
}

// Senaryo 1: PATH'inde çalıştırılabilir node dosyası olan dizin verilince nodeBul(env) o dosyanın tam yolunu döner
{
  assert.equal(typeof nodeBul, 'function', 'Senaryo 1: nodeBul kopru.mjs dışa açık bir işlev olmalı');
  const ilk = sahteNodeDizini();
  const ikinci = sahteNodeDizini();
  const bulunan = nodeBul({ PATH: [ilk.dizin, ikinci.dizin].join(delimiter) });
  assert.equal(bulunan, ilk.yol, 'Senaryo 1: PATHteki ilk çalıştırılabilir node dosyasının tam yolu dönmeli');
  const tek = nodeBul({ PATH: ikinci.dizin });
  assert.equal(tek, ikinci.yol, 'Senaryo 1: verilen dizindeki node dosyasının tam yolu dönmeli');
}

// Senaryo 2: PATH'inde node olmayan ya da yalnız çalıştırılamaz node dosyası olan ortamda nodeBul(env) null döner
{
  assert.equal(typeof nodeBul, 'function', 'Senaryo 2: nodeBul kopru.mjs dışa açık bir işlev olmalı');
  const bos = gecici('node-yolu-bos-');
  assert.equal(nodeBul({ PATH: bos }), null, 'Senaryo 2: node bulunmayan PATHte null dönmeli');
  assert.equal(nodeBul({ PATH: '' }), null, 'Senaryo 2: boş PATHte null dönmeli');
  if (!WIN) {
    const calistirilamaz = sahteNodeDizini({ calistirilabilir: false });
    assert.equal(nodeBul({ PATH: calistirilamaz.dizin }), null, 'Senaryo 2: çalıştırılamaz node dosyası olan PATHte null dönmeli');
  }
}

// Senaryo 3: PATH'inde sahte çalıştırılabilir node olan koşu yöneticisi story'yi o node ile başlatır
{
  const proje = projeKur(31);
  const { dizin, yol } = sahteNodeDizini();
  const { spawn, cagrilar } = sahteSpawnKur();
  const eskiPath = process.env.PATH;
  process.env.PATH = dizin;
  try {
    const y = kosuYoneticisi({
      tavan: () => 1,
      kok: proje,
      mdkKok: KOK,
      adimBetigi: join(proje, 'sahte-adim.mjs'),
      isciBetigi: join(proje, 'sahte-adim.mjs'),
      spawn,
      uzlas: async () => {},
    });
    y.kostur([31]);
    await bekle(() => y.durum().calisan === null && y.durum().son?.[31], 8000, 'story 31 bitişi');
    assert.ok(cagrilar.length >= 1, 'Senaryo 3: story için spawn çağrılmalı');
    assert.equal(cagrilar[0].komut, yol, 'Senaryo 3: spawn ilk argümanı PATHteki node dosyasının tam yolu olmalı');
    assert.equal(cagrilar[0].secenekler.env?.ELECTRON_RUN_AS_NODE, '1', 'Senaryo 3: ortamda ELECTRON_RUN_AS_NODE 1 olmalı');
  } finally {
    process.env.PATH = eskiPath;
  }
}

// Senaryo 4: PATH'inde node olmayan koşu yöneticisi process.execPath ile başlar ve çıktıya uyarı satırı düşer
{
  const proje = projeKur(41);
  const bos = gecici('node-yolu-bos-');
  const { spawn, cagrilar } = sahteSpawnKur();
  const eskiPath = process.env.PATH;
  // Standart dizinlerde gerçek node olabileceği için yolGenislet'in ekleme yapmadığı Windows kolu taklit edilir
  const platformTanim = Object.getOwnPropertyDescriptor(process, 'platform');
  process.env.PATH = bos;
  if (!WIN) Object.defineProperty(process, 'platform', { value: 'win32', configurable: true, enumerable: true });
  try {
    const y = kosuYoneticisi({
      tavan: () => 1,
      kok: proje,
      mdkKok: KOK,
      adimBetigi: join(proje, 'sahte-adim.mjs'),
      isciBetigi: join(proje, 'sahte-adim.mjs'),
      spawn,
      uzlas: async () => {},
    });
    y.kostur([41]);
    await bekle(() => y.durum().calisan === null && y.durum().son?.[41], 8000, 'story 41 bitişi');
    assert.ok(cagrilar.length >= 1, 'Senaryo 4: story için spawn çağrılmalı');
    assert.equal(cagrilar[0].komut, process.execPath, 'Senaryo 4: node bulunamadığında spawn process.execPath ile çağrılmalı');
    const durum = y.durum();
    const satirlar = [
      ...(Array.isArray(durum.cikti) ? durum.cikti : []),
      ...(Array.isArray(durum.son?.[41]?.cikti) ? durum.son[41].cikti : []),
    ].map(String);
    assert.ok(satirlar.some((s) => s.includes('node bulunamadı')), 'Senaryo 4: story çıktısında "node bulunamadı" geçen bir satır olmalı');
  } finally {
    if (!WIN) Object.defineProperty(process, 'platform', platformTanim);
    process.env.PATH = eskiPath;
  }
}

console.log('uygulama-node-yolu ok');
process.exit(0);
