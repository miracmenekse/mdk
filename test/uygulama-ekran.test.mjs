// Kapı: story 249 — ekranların pencereye bağlanması (sahte DOM ile; Electron gerekmez)
// uygulama/ekran/ekran.mjs: ekraniKur({ belge, mdk }) → { epicSec, panoyaDon, yenile }. İçe aktarımda DOM'a dokunmaz.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK } from './yardim.mjs';

const { ekraniKur } = await import('../uygulama/ekran/ekran.mjs');

const story = (no, o = {}) => ({ no, baslik: `İş ${no}`, bitti: false, kabul: ['Verilen a, olunca b, beklenen c'], kabulOnay: false, ...o });
const DURUM = {
  ad: 'mdk',
  plan: { ayarlar: {}, kategoriler: [
    { no: '60', ad: 'Epic 60 — Maliyet defteri', durum: 'gelistirme', adimlar: [story(239, { bitti: true, kabulOnay: true })] },
    { no: '61', ad: 'Epic 61 — Masaüstü', durum: 'gelistirme', adimlar: [story(249, { baslik: 'Ekranları bağla' })] },
  ] },
  gecmis: [{ no: 239, denemeler: [], commit: { sha: 'a', mesaj: 'adım 239: D', tarih: '2026-12-05T10:00:00+03:00' } }],
  depo: { var: true, surum: 'mdk/adim-248', yayimlanmamis: [] },
  claude: { var: true, modeller: [] },
};
const MALIYET = { ay: '2026-12', abonelikler: [{ ad: 'Claude Pro', ucret: 20, paraBirimi: 'USD', pay: 0.5, payNot: null, kotaYuzde: null }] };

function sahte() {
  const el = (id) => ({ id, innerHTML: '', textContent: '', dinleyiciler: {}, addEventListener(t, f) { (this.dinleyiciler[t] ||= []).push(f); } });
  const elemanlar = { sol: el('sol'), orta: el('orta'), sag: el('sag'), durum: el('durum') };
  const belge = { getElementById: (id) => elemanlar[id] ?? null, addEventListener() {}, title: '' };
  const cagrilar = [];
  let olayCb = null;
  const mdk = {
    api: async (yol, govde) => {
      cagrilar.push(yol);
      if (yol === '/api/durum') return structuredClone(DURUM);
      if (yol.startsWith('/api/maliyet')) return MALIYET;
      if (yol === '/api/orca') return { hazir: true };
      if (yol.startsWith('/api/epic-is')) return { no: '61', is: '# Masaüstü işi' };
      return { tamam: true };
    },
    olay: (cb) => { olayCb = cb; return () => { olayCb = null; }; },
  };
  return { belge, elemanlar, mdk, cagrilar, olay: () => olayCb };
}

// Senaryo 1: uygulama açılır → ilk ekran Pano, gerçek veriyle
{
  const s = sahte();
  await ekraniKur({ belge: s.belge, mdk: s.mdk });
  assert.match(s.elemanlar.orta.innerHTML, /Ne geliştirmek istiyorsun\?/, 'ortada Pano');
  assert.match(s.elemanlar.orta.innerHTML, /Onay bekleyen/, 'Pano kartları');
  assert.match(s.elemanlar.orta.innerHTML, /adım 239: D/, 'son olaylar gerçek veriden');
  assert.ok(s.cagrilar.includes('/api/durum'));
}

// Senaryo 2: soldaki listeden Epic seçilir → ayrıntı (story, senaryo, onay düğmesi); Pano'ya dönülür
{
  const s = sahte();
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  assert.match(s.elemanlar.sol.innerHTML, /Epic 61/, 'solda Epic listesi');
  assert.match(s.elemanlar.sol.innerHTML, /data-epic="61"/, 'Epic satırı tıklanabilir (data-epic)');
  await e.epicSec('61');
  const ekran = s.elemanlar.orta.innerHTML + s.elemanlar.sag.innerHTML;
  assert.match(ekran, /Ekranları bağla/, 'story görünür');
  assert.match(ekran, /Verilen a, olunca b, beklenen c/, 'senaryo görünür');
  assert.match(ekran, /Kabul onayla/, 'onay düğmesi');
  assert.match(ekran, /Masaüstü işi/, 'iş dosyası ortada');
  await e.panoyaDon();
  assert.match(s.elemanlar.orta.innerHTML, /Ne geliştirmek istiyorsun\?/);
}

// Senaryo 3: durum çubuğu → abonelik payı ve Orca durumu
{
  const s = sahte();
  await ekraniKur({ belge: s.belge, mdk: s.mdk });
  const d = s.elemanlar.durum.innerHTML || s.elemanlar.durum.textContent;
  assert.match(d, /Claude Pro/);
  assert.match(d, /0,50 \$ \/ 20 \$/);
  assert.match(d, /Orca bağlı/);
}

// Senaryo 4: canlı olay gelir → açık ekran kendiliğinden yenilenir
{
  const s = sahte();
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('61');
  const once = s.cagrilar.filter((y) => y === '/api/durum').length;
  assert.equal(typeof s.olay(), 'function', 'canlı olaylara abone olunur');
  DURUM.plan.kategoriler[1].adimlar[0].baslik = 'Yeni başlık';
  await s.olay()({});
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(s.cagrilar.filter((y) => y === '/api/durum').length > once, 'olayda veri yeniden istenir');
  assert.match(s.elemanlar.orta.innerHTML + s.elemanlar.sag.innerHTML, /Yeni başlık/, 'açık Epic ekranı yenilenir');
}

// Senaryo 1 (devam): pencere Figma düzeniyle dolar → index.html stil.css'i ve ekran.mjs'i modül olarak yükler, eski iskelet stili kalkar
{
  const html = readFileSync(join(KOK, 'uygulama', 'ekran', 'index.html'), 'utf8');
  assert.match(html, /<link[^>]+href="stil\.css"/, 'stil.css yüklenir');
  assert.match(html, /<script[^>]+type="module"[^>]+src="ekran\.mjs"/, 'ekran.mjs modül olarak');
  assert.ok(!/#14161a/i.test(html), 'eski iskelet rengi kalmadı (renkler stil.css\'te)');
  assert.match(readFileSync(join(KOK, 'uygulama', 'ekran', 'stil.css'), 'utf8'), /#d97757/i, 'vurgu rengi');
}

console.log('uygulama-ekran ok');
