// Kapı: story 247 — masaüstü uygulamasının durum çubuğu: abonelik payı/kota, Orca, git
// Saf işlev uygulama/ekran/durum-cubugu.mjs; veri panel sunucusunda GET /api/maliyet ve GET /api/orca.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { depo, commit, gecici } from './yardim.mjs';
import { baslat } from '../panel/sunucu.mjs';

const { cubukVerisi } = await import('../uygulama/ekran/durum-cubugu.mjs');

const MALIYET = { ay: '2026-12', abonelikler: [
  { ad: 'Claude Pro', ucret: 20, paraBirimi: 'USD', token: 4081507, toplam: 89360575, pay: 0.9134916600525456, payNot: null, kotaYuzde: null },
  { ad: 'OpenCode Go', ucret: null, paraBirimi: 'USD', token: 762230, toplam: 49325972, pay: null, payNot: 'ücret girilmedi', kotaYuzde: 100 },
] };
const metin = (parcalar) => parcalar.map((p) => p.metin).join(' | ');

// Senaryo 1: bu ayın maliyet verisi → Claude Pro payı ve her aboneliğin durumu
{
  const p = cubukVerisi(MALIYET, { hazir: true }, { surum: 'mdk/adim-243', yayimlanmamis: [] });
  assert.ok(Array.isArray(p) && p.every((x) => typeof x.metin === 'string'), 'parça listesi');
  const m = metin(p);
  assert.match(m, /Claude Pro/);
  assert.match(m, /0,91 \$ \/ 20 \$/, 'pay iki basamak, Türkçe ondalık: ' + m);
  assert.match(m, /OpenCode Go/);
  assert.match(m, /%100/, 'kota yüzdesi biliniyorsa gösterilir');
}

// Senaryo 2: ücret girilmemiş abonelik → tutar uydurulmaz, "ücret girilmedi"
{
  const m = metin(cubukVerisi(MALIYET, { hazir: true }, null));
  const go = m.split(' | ').find((x) => x.includes('OpenCode Go'));
  assert.match(go, /ücret girilmedi/);
  assert.ok(!/\$/.test(go), 'Go için tutar yazılmaz: ' + go);
  // maliyet okunamadıysa çubuk düşmez
  assert.doesNotThrow(() => cubukVerisi({ hata: 'x' }, null, null));
  assert.match(metin(cubukVerisi({ hata: 'x' }, null, null)), /maliyet okunamadı/);
  assert.doesNotThrow(() => cubukVerisi(null, undefined, undefined));
}

// Senaryo 3: Orca kapalı → "Orca kapalı", uygulama çalışmaya devam eder (sunucu uçları)
{
  assert.match(metin(cubukVerisi(MALIYET, { hazir: false }, null)), /Orca kapalı/);
  assert.match(metin(cubukVerisi(MALIYET, { hazir: true }, null)), /Orca bağlı/);

  const T = gecici('mdk-cubuk-');
  const kapaliOrca = join(T, 'orca-kapali.mjs');
  writeFileSync(kapaliOrca, `console.log(JSON.stringify({ ok: false, error: { code: 'runtime_unavailable', message: 'kapalı' } }));`);
  const R = depo({ 'PLAN.md': 'Kurallar (tüm adımlar için):\n- x\n\n## Epic 1 — A\n- [ ] 1. İş\n  - Kapı: `node -e 0`\n' });
  commit(R, 'ilk');
  const eski = process.env.MDK_ORCA;
  process.env.MDK_ORCA = kapaliOrca;
  const s = await baslat(R, 0);
  const taban = `http://127.0.0.1:${s.port}`;
  try {
    const o = await (await fetch(taban + '/api/orca')).json();
    assert.equal(o.hazir, false, JSON.stringify(o));
    const r = await fetch(taban + '/api/maliyet?ay=2026-12');
    assert.equal(r.status, 200);
    const mj = await r.json();
    assert.ok(Array.isArray(mj.abonelikler) || typeof mj.hata === 'string', 'maliyet verisi ya da hata nesnesi: ' + JSON.stringify(mj).slice(0, 200));
    const kotu = await fetch(taban + '/api/maliyet?ay=' + encodeURIComponent('../x'));
    assert.equal(kotu.status, 400, 'geçersiz ay reddedilir');
    assert.equal((await fetch(taban + '/api/durum')).status, 200, 'sunucu çalışmaya devam eder');
  } finally {
    await s.kapat();
    if (eski === undefined) delete process.env.MDK_ORCA; else process.env.MDK_ORCA = eski;
  }
}

console.log('uygulama-durum-cubugu ok');
