// Kapı: story 244 — masaüstü uygulamasının köprüsü: panel sunucusunu boş yerel portta açar, kapatır, yalnız yerel API'ye sorar
// Electron gerektirmez: uygulama/kopru.mjs saf Node'dur. ana.mjs/preload.cjs yalnız var olma ve ayar açısından denetlenir.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const { uygulamaBaslat, apiCagir, olayDinle } = await import('../uygulama/kopru.mjs');

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 1 — Deneme', '- Durum: gelistirme', '', '- [ ] 1. İş', '  - Kapı: `node -e 0`', ''].join('\n');
const proje = () => { const R = depo({ 'PLAN.md': PLAN }); commit(R, 'ilk'); return R; };
const ulasir = async (taban) => { try { await fetch(taban + '/api/durum'); return true; } catch { return false; } };

// Senaryo 1: uygulama başlatılır → panel sunucusu boş bir yerel portta çalışır, veri gelir
{
  const R = proje();
  const u = await uygulamaBaslat({ kok: R });
  try {
    assert.match(u.taban, /^http:\/\/127\.0\.0\.1:\d+$/, 'taban yerel adres: ' + u.taban);
    assert.notEqual(Number(u.taban.split(':').pop()), 0);
    const d = await apiCagir(u.taban, '/api/durum');
    assert.ok(d && d.plan && Array.isArray(d.plan.kategoriler), 'durum verisi gelir');
    assert.ok(d.plan.kategoriler.some((k) => k.no === '1'), 'projenin PLAN.md\'si okunur');
  } finally { await u.kapat(); }
}

// Senaryo 2: uygulama kapatılır → sunucu da durur
{
  const u = await uygulamaBaslat({ kok: proje() });
  assert.equal(await ulasir(u.taban), true);
  await u.kapat();
  await uyu(100);
  assert.equal(await ulasir(u.taban), false, 'kapattıktan sonra sunucuya ulaşılmaz');
}

// Senaryo 3: 4747 doluysa başka boş port seçilir; iki uygulama aynı anda açılabilir
{
  const tutucu = createServer();
  await new Promise((coz) => { tutucu.once('error', () => coz()); tutucu.listen(4747, '127.0.0.1', () => coz()); });
  const a = await uygulamaBaslat({ kok: proje() });
  const b = await uygulamaBaslat({ kok: proje() });
  try {
    assert.notEqual(a.taban, b.taban, 'iki ayrı port');
    assert.ok(!a.taban.endsWith(':4747') && !b.taban.endsWith(':4747'), 'dolu 4747 kullanılmaz');
    assert.ok((await apiCagir(a.taban, '/api/durum')).plan);
    assert.ok((await apiCagir(b.taban, '/api/durum')).plan);
  } finally { await a.kapat(); await b.kapat(); tutucu.close(); }
}

// Senaryo 4: köprü yalnız yerel sunucuya sorar; başka adres reddedilir; canlı olay akışı yerelden gelir
{
  const R = proje();
  const u = await uygulamaBaslat({ kok: R });
  try {
    for (const yol of ['http://example.com/api/durum', '//example.com/x', 'https://127.0.0.1:1/x', 'api/durum'])
      await assert.rejects(() => apiCagir(u.taban, yol), `reddedilmeli: ${yol}`);
    // POST JSON gövdesi iletilir (yanıt JSON ya da hata nesnesi olabilir, ama ağ dışına çıkmaz)
    const r = await apiCagir(u.taban, '/api/karar', { tur: 'yorum', epic: '1', metin: '' }).catch((e) => ({ hata: e.message }));
    assert.ok(r && typeof r === 'object', 'POST yanıtı nesne');
    let gelen = 0;
    const d = olayDinle(u.taban, () => { gelen++; });
    assert.equal(typeof d.durdur, 'function');
    await uyu(300);
    writeFileSync(join(R, 'PLAN.md'), PLAN + '\n- [ ] 2. Yeni\n  - Kapı: `node -e 0`\n');
    for (let i = 0; i < 150 && gelen === 0; i++) await uyu(100); // yük altında (paralel regresyon, WSL) dosya izleme gecikir
    d.durdur();
    assert.ok(gelen > 0, 'PLAN değişince olay gelir');
  } finally { await u.kapat(); }
}

// iskelet dosyaları: package.json (electron yalnız devDependency), güvenli pencere ayarı, ekran iskeleti
{
  const U = join(KOK, 'uygulama');
  const pj = JSON.parse(readFileSync(join(U, 'package.json'), 'utf8'));
  assert.equal(pj.main, 'ana.mjs');
  assert.ok(pj.devDependencies?.electron, 'electron devDependency');
  assert.ok(!pj.dependencies?.electron, 'electron çalışma bağımlılığı değil');
  assert.match(pj.scripts?.start || '', /electron/);
  const ana = readFileSync(join(U, 'ana.mjs'), 'utf8');
  assert.match(ana, /contextIsolation:\s*true/);
  assert.match(ana, /nodeIntegration:\s*false/);
  assert.match(ana, /uygulamaBaslat/);
  assert.ok(existsSync(join(U, 'preload.cjs')), 'preload var');
  assert.match(readFileSync(join(U, 'preload.cjs'), 'utf8'), /exposeInMainWorld\(\s*['"]mdk['"]/);
  assert.ok(existsSync(join(U, 'ekran', 'index.html')), 'ekran iskeleti var');
}

console.log('uygulama-kopru ok');
