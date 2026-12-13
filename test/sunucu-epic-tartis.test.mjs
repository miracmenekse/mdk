// Kapı (adım 369): panel sunucusu Epic tartışmasını başlatır, canlı tartışmayı okur ve onayı karara çevirir.
// Senaryolar: 1 tartışma başlatma (202 + arka plan betiği), 2 tek persona (400), 3 süren tartışma (409),
// 4 Tartışma alanı olmayan Epic (GET tartisma.json), 5 onay (karar kaydı + betik), 6 tartışmasız Epic (betik yok),
// 7 karar alt süreci başarısız ({tamam:false,hata}).
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { baslat } from '../panel/sunucu.mjs';
import { commit, depo, uyu } from './yardim.mjs';

const PERSONALAR = [
  { ad: 'A', optimize: 'değer', korluk: 'kör1', soru: 'soru1' },
  { ad: 'B', optimize: 'teknik', korluk: 'kör2', soru: 'soru2' },
  { ad: 'C', optimize: 'risk', korluk: 'kör3', soru: 'soru3' },
];

const planMetni = (no, durum, ek = []) =>
  ['## Epic ' + no + ' — Deneme', '- Durum: ' + durum, ...ek].join('\n') + '\n';

function hazirla(D, dosyalar) {
  const R = depo(
    { 'persona/takim.json': JSON.stringify({ personalar: PERSONALAR }), ...dosyalar },
    { R: join(D, 'repo') },
  );
  commit(R, 'ilk');
  return R;
}

function iste(port, { method = 'POST', yol = '/api/karar', govde, tip = 'application/json' } = {}) {
  return new Promise((coz, ret) => {
    const veri = govde === undefined ? null : JSON.stringify(govde);
    const basliklar = {};
    if (tip) basliklar['content-type'] = tip;
    if (veri !== null) basliklar['content-length'] = Buffer.byteLength(veri);
    const r = request({ host: '127.0.0.1', port, path: yol, method, headers: basliklar }, (y) => {
      let t = '';
      y.on('data', (p) => (t += p));
      y.on('end', () => coz({ durum: y.statusCode, govde: t }));
    });
    r.on('error', ret);
    if (veri !== null) r.write(veri);
    r.end();
  });
}

function cagrilar(D) {
  const yol = join(D, 'epic-cagri.log');
  if (!existsSync(yol)) return [];
  return readFileSync(yol, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

async function bekle(kosul, neden, ms = 4000) {
  const son = Date.now() + ms;
  while (!kosul()) {
    if (Date.now() > son) throw new Error(neden);
    await uyu(50);
  }
}

// Arka planda başladığını görmek için bitir dosyasını bekle; böylece sunucu beklerse yanıt gecikir.
function bekleyenBetik(D) {
  const yol = join(D, 'sahte-epic.mjs');
  writeFileSync(yol, `import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
appendFileSync(join(process.env.STUB_DIR, 'epic-cagri.log'), JSON.stringify(process.argv.slice(2)) + '\\n');
const bitir = join(process.env.STUB_DIR, 'bitir');
const bas = Date.now();
while (!existsSync(bitir) && Date.now() - bas < 10000) await new Promise((r) => setTimeout(r, 40));
`);
  return yol;
}

function hizliBetik(D, kod = '0') {
  const yol = join(D, 'sahte-epic.mjs');
  writeFileSync(yol, `import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
appendFileSync(join(process.env.STUB_DIR, 'epic-cagri.log'), JSON.stringify(process.argv.slice(2)) + '\\n');
process.exit(${kod});
`);
  return yol;
}

// Senaryo 1: geçerli gövde → 202 ve betik arka planda `tartis 7 --agirlik "A=2,B=1,C=0"` ile başlar.
{
  const D = mkdtempSync(join(tmpdir(), 'epic-tartis-api-1-'));
  const R = hazirla(D, { 'PLAN.md': planMetni('7', 'analiz') });
  process.env.STUB_DIR = D;
  process.env.MDK_EPIC_BETIK = bekleyenBetik(D);
  const s = await baslat(R, 0);
  try {
    const bas = Date.now();
    let y;
    try {
      y = await Promise.race([
        iste(s.port, { yol: '/api/epic-tartis', govde: { epic: '7', agirlik: { A: 2, B: 1, C: 0 } } }),
        uyu(4000).then(() => {
          throw new Error('Senaryo 1: 202 yanıtı 4 sn içinde gelmedi');
        }),
      ]);
    } finally {
      writeFileSync(join(D, 'bitir'), '1');
    }
    const gecen = Date.now() - bas;
    assert.equal(y.durum, 202, 'Senaryo 1: POST /api/epic-tartis 202 dönmeli');
    assert.ok(gecen < 3000, `Senaryo 1: yanıt betiği beklemeden gelmeli, geçen ${gecen} ms`);
    await bekle(() => cagrilar(D).length > 0, 'Senaryo 1: mdk-epic betiği arka planda başlamadı');
    assert.deepEqual(
      cagrilar(D)[0],
      ['tartis', '7', '--agirlik', 'A=2,B=1,C=0'],
      'Senaryo 1: betiğe tartis/agirlik argümanları geçmeli',
    );
  } finally {
    await s.kapat();
  }
}

// Senaryo 2: ×0 dışında tek persona → 400.
{
  const D = mkdtempSync(join(tmpdir(), 'epic-tartis-api-2-'));
  const R = hazirla(D, { 'PLAN.md': planMetni('7', 'analiz') });
  process.env.STUB_DIR = D;
  process.env.MDK_EPIC_BETIK = hizliBetik(D);
  const s = await baslat(R, 0);
  try {
    const y = await iste(s.port, {
      yol: '/api/epic-tartis',
      govde: { epic: '7', agirlik: { A: 1, B: 0, C: 0 } },
    });
    assert.equal(y.durum, 400, 'Senaryo 2: ×0 dışında tek persona ile 400 dönmeli');
    assert.equal(typeof JSON.parse(y.govde).hata, 'string', 'Senaryo 2: yanıt {hata} içermeli');
  } finally {
    await s.kapat();
  }
}

// Senaryo 3: epic/<no>/tartisma.json durumu suruyor → 409.
{
  const D = mkdtempSync(join(tmpdir(), 'epic-tartis-api-3-'));
  const R = hazirla(D, {
    'PLAN.md': planMetni('7', 'analiz'),
    'epic/7/tartisma.json': JSON.stringify({ durum: 'suruyor' }) + '\n',
  });
  process.env.STUB_DIR = D;
  process.env.MDK_EPIC_BETIK = hizliBetik(D);
  const s = await baslat(R, 0);
  try {
    const y = await iste(s.port, {
      yol: '/api/epic-tartis',
      govde: { epic: '7', agirlik: { A: 2, B: 1, C: 0 } },
    });
    assert.equal(y.durum, 409, 'Senaryo 3: süren tartışma için 409 dönmeli');
    assert.equal(typeof JSON.parse(y.govde).hata, 'string', 'Senaryo 3: yanıt {hata} içermeli');
  } finally {
    await s.kapat();
  }
}

// Senaryo 4: PLAN'da Tartışma alanı yok ama dosya var → GET /api/epic tartisma alanı dosya içeriğidir.
{
  const D = mkdtempSync(join(tmpdir(), 'epic-tartis-api-4-'));
  const tartisma = { durum: 'bitti', cozum: { metin: 'canlı okuma' }, personalar: [{ ad: 'A', carpan: 2 }] };
  const R = hazirla(D, {
    'PLAN.md': planMetni('7', 'tasarim'),
    'epic/7/tartisma.json': JSON.stringify(tartisma, null, 2) + '\n',
  });
  process.env.STUB_DIR = D;
  process.env.MDK_EPIC_BETIK = hizliBetik(D);
  const s = await baslat(R, 0);
  try {
    const y = await iste(s.port, { method: 'GET', yol: '/api/epic?no=7', tip: null });
    assert.equal(y.durum, 200, 'Senaryo 4: GET /api/epic 200 dönmeli');
    const j = JSON.parse(y.govde);
    assert.deepEqual(j.tartisma, tartisma, 'Senaryo 4: tartisma alanı epic/7/tartisma.json içeriği olmalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 5: tartışma bitti ve Onay yok → karar kaydı yazılır, betik `karar 7 onay` ile çağrılır.
{
  const D = mkdtempSync(join(tmpdir(), 'epic-tartis-api-5-'));
  const R = hazirla(D, {
    'PLAN.md': planMetni('7', 'tasarim', ['- Tartışma: epic/7']),
    'epic/7/is.md': '# iş\n',
    'epic/7/tartisma.json': JSON.stringify({ durum: 'bitti' }) + '\n',
  });
  process.env.STUB_DIR = D;
  process.env.MDK_EPIC_BETIK = hizliBetik(D);
  const s = await baslat(R, 0);
  try {
    const y = await iste(s.port, { yol: '/api/karar', govde: { epic: '7', tur: 'onay' } });
    assert.equal(y.durum, 200, 'Senaryo 5: onay kabul edilmeli');
    assert.equal(JSON.parse(y.govde).tamam, true, 'Senaryo 5: yanıt tamam:true olmalı');
    await bekle(
      () => cagrilar(D).some((a) => a[0] === 'karar' && a[1] === '7' && a[2] === 'onay'),
      'Senaryo 5: mdk-epic betiği `karar 7 onay` ile çağrılmadı',
    );
    const kayitlar = readFileSync(join(R, 'etki', 'kararlar.jsonl'), 'utf8')
      .trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
    assert.ok(
      kayitlar.some((k) => k.epic === '7' && k.tur === 'onay'),
      'Senaryo 5: etki/kararlar.jsonl içine karar kaydı yazılmalı',
    );
  } finally {
    await s.kapat();
  }
}

// Senaryo 6: tartışması olmayan Epic → onayda mdk-epic betiği çağrılmaz.
{
  const D = mkdtempSync(join(tmpdir(), 'epic-tartis-api-6-'));
  const R = hazirla(D, {
    'PLAN.md': planMetni('7', 'tasarim'),
    'epic/7/is.md': '# iş\n',
  });
  process.env.STUB_DIR = D;
  process.env.MDK_EPIC_BETIK = hizliBetik(D);
  const s = await baslat(R, 0);
  try {
    const y = await iste(s.port, { yol: '/api/karar', govde: { epic: '7', tur: 'onay' } });
    assert.equal(y.durum, 200, 'Senaryo 6: tartışmasız onay mevcut davranışla kabul edilmeli');
    await uyu(200);
    assert.equal(cagrilar(D).length, 0, 'Senaryo 6: tartışması olmayan Epic için mdk-epic çağrılmamalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 7: karar alt süreci çıkış 1 verir → yanıt {tamam:false, hata} içerir.
{
  const D = mkdtempSync(join(tmpdir(), 'epic-tartis-api-7-'));
  const R = hazirla(D, {
    'PLAN.md': planMetni('7', 'tasarim', ['- Tartışma: epic/7']),
    'epic/7/is.md': '# iş\n',
    'epic/7/tartisma.json': JSON.stringify({ durum: 'bitti' }) + '\n',
  });
  process.env.STUB_DIR = D;
  process.env.MDK_EPIC_BETIK = hizliBetik(D, '1');
  const s = await baslat(R, 0);
  try {
    const y = await iste(s.port, { yol: '/api/karar', govde: { epic: '7', tur: 'onay' } });
    const j = JSON.parse(y.govde);
    assert.equal(j.tamam, false, 'Senaryo 7: alt süreç başarısızsa tamam:false dönmeli');
    assert.ok(typeof j.hata === 'string' && j.hata !== '', 'Senaryo 7: yanıt hata alanı içermeli');
    assert.ok(
      cagrilar(D).some((a) => a[0] === 'karar' && a[1] === '7' && a[2] === 'onay'),
      'Senaryo 7: karar için mdk-epic betiği çağrılmalı',
    );
  } finally {
    await s.kapat();
  }
}

console.log('sunucu-epic-tartis.test ok');
