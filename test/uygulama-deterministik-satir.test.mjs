// Kapı: PLAN adım 345 — Epic ekranında deterministiklik satırı: YZ payı ve bekçi bulguları tek bakışta.
// deterministikSatiriHtml(ozet) (uygulama/ekran/epic.mjs): ozet { kod, insan, yz (yüzde), bulgu } → "kod %N · insan %M · YZ %K"
// + bulgu varsa uyarı rozeti; ozet null → ''. epicSagHtml sadelik satırının altına çizer. /api/epic yanıtı `deterministik`
// alanını Epic'in olaylarından (aktör payı) ve mdk-bekci denetle'den (bulgu sayısı) verir; günlük yoksa null.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KOK, commit, depo, join, writeFileSync } from './yardim.mjs';
import { deterministikSatiriHtml, epicSagHtml } from '../uygulama/ekran/epic.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { olayEkle } from '../mdk-olay.mjs';
import { ilklendir } from '../mdk-motor.mjs';

const IS = '# iş\n\n## Sadelik öngörüsü\nSadelik öngörüsü: düşük · ekran 0\n';
const AYRINTI = { no: '9', ad: 'Epic dokuz', durum: 'gelistirme', adimlar: [] };

// Senaryo 1: Epic'in olayları var → sağ bölmede sadelik satırının altında "kod %N · insan %M · YZ %K".
{
  const h = deterministikSatiriHtml({ kod: 80, insan: 10, yz: 10, bulgu: 0 });
  assert.match(h, /class="deterministik"/, 'Senaryo 1: sınıf');
  assert.match(h, /kod %80 · insan %10 · YZ %10/, 'Senaryo 1: metin');
  assert.doesNotMatch(h, /wa-badge/, 'Senaryo 1: bulgu yoksa rozet yok');
  const sag = epicSagHtml(AYRINTI, false, null, null, '', IS, null, { kod: 80, insan: 10, yz: 10, bulgu: 0 });
  const i = sag.indexOf('class="sadelik"'), j = sag.indexOf('class="deterministik"');
  assert.ok(i >= 0 && j > i, 'Senaryo 1: deterministik satırı sadelik satırının altında');
}

// Senaryo 2: bekçi bulgusu var → satırda uyarı rozeti ve bulgu sayısı.
{
  const h = deterministikSatiriHtml({ kod: 50, insan: 0, yz: 50, bulgu: 3 });
  assert.match(h, /<wa-badge variant="warning">[^<]*3 bulgu[^<]*<\/wa-badge>/, 'Senaryo 2: uyarı rozeti ve sayı');
  assert.equal(deterministikSatiriHtml({ kod: 1, insan: 0, yz: 0, bulgu: 0, }).includes('<script'), false);
  assert.doesNotMatch(deterministikSatiriHtml({ kod: '<b>', insan: 0, yz: 0, bulgu: '<i>' }), /<b>|<i>/, 'Senaryo 2: kaçış');
}

// Senaryo 3: olay günlüğü yok → satır hiç çizilmez; sunucu yanıtı da null verir. Günlük varsa sunucu özeti hesaplar.
{
  assert.equal(deterministikSatiriHtml(null), '', 'Senaryo 3: ozet null → boş');
  assert.doesNotMatch(epicSagHtml(AYRINTI, false, null, null, '', IS, null, null), /deterministik/, 'Senaryo 3: sağ bölmede satır yok');

  const PLAN = '## Epic 9 — Epic dokuz\n- Durum: gelistirme\n\n- [ ] 1. Bir\n  - Kapı: `node -e "0"`\n\n## Epic 8 — Başka\n- Durum: gelistirme\n\n- [ ] 2. İki\n  - Kapı: `node -e "0"`\n';
  const R = depo({ 'PLAN.md': PLAN, 'epic/9/is.md': IS });
  commit(R, 'ilk');
  const srv = await baslat(R, 0);
  const al = async () => (await (await fetch(`http://127.0.0.1:${srv.port}/api/epic?no=9`)).json()).deterministik;
  try {
    assert.equal(await al(), null, 'Senaryo 3: günlük yokken deterministik null');
    await ilklendir(R);
    const ekle = (tur, veri, aktor) => olayEkle(R, { tur, varlik: tur.startsWith('story') ? 'story' : 'epic', veri, aktor, anahtar: `${tur}:${Math.random()}` });
    await ekle('story_basladi', { no: 1 }, 'kod');
    await ekle('story_gecti', { no: 1 }, 'kod');
    await ekle('figma_eklendi', { no: 9 }, 'insan');
    await ekle('plan_gonderildi', { no: 9, ozet: 'x' }, 'yz');
    await ekle('story_basladi', { no: 2 }, 'yz'); // başka Epic: sayılmaz
    const d = await al();
    assert.deepEqual({ kod: d?.kod, insan: d?.insan, yz: d?.yz }, { kod: 50, insan: 25, yz: 25 }, 'Senaryo 3: yalnız Epic 9 olayları (göç hariç): ' + JSON.stringify(d));
    assert.equal(typeof d.bulgu, 'number', 'Senaryo 3: bekçi bulgu sayısı');
    writeFileSync(join(R, 'PLAN.md'), PLAN + '\n'); // commit edilmemiş PLAN → bekçi bulgusu
    assert.ok((await al()).bulgu >= 1, 'Senaryo 3: bekçi bulgusu sayılmalı');
  } finally { srv.kapat ? srv.kapat() : srv.close?.(); }
}

// Senaryo 4: açık ve koyu temada okunur: .deterministik yalnız iki temada da tanımlı jetonları kullanır.
{
  const css = readFileSync(join(KOK, 'uygulama/ekran/stil.css'), 'utf8');
  const kural = css.match(/\.deterministik\s*\{([^}]*)\}/);
  assert.ok(kural, 'Senaryo 4: .deterministik kuralı');
  assert.doesNotMatch(kural[1], /#[0-9a-f]{3,6}\b|rgb\(/i, 'Senaryo 4: sabit renk yok, yalnız jeton');
  const koyu = css.match(/:root, \.wa-dark \{([^}]*)\}/)[1], acik = css.match(/\.wa-light \{([^}]*)\}/)[1];
  for (const [, ad] of kural[1].matchAll(/var\((--[\w-]+)\)/g)) {
    assert.ok(koyu.includes(`${ad}:`) && acik.includes(`${ad}:`), `Senaryo 4: ${ad} iki temada da tanımlı olmalı`);
  }
}

console.log('uygulama-deterministik-satir ok');
process.exit(0);
