// Kapı: story 245 — masaüstü uygulamasının Pano ekranı (saf işlevler; DOM ve Electron gerekmez)
// uygulama/ekran/pano.mjs içe aktarılınca DOM'a dokunmamalı; DOM bağlama ayrı bir işlevde olmalı.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK } from './yardim.mjs';

const { panoVerisi, panoHtml, istekGonder } = await import('../uygulama/ekran/pano.mjs');

const story = (no, o = {}) => ({ no, baslik: `İş ${no}`, bitti: false, kabul: ['Verilen a, olunca b, beklenen c', 'Verilen d, olunca e, beklenen f'], kabulOnay: false, ...o });
const kat = (no, ad, durum, adimlar) => ({ no: String(no), ad: `Epic ${no} — ${ad}`, durum, adimlar });
const commitOf = (no, gun, mesaj) => ({ no, denemeler: [], commit: { sha: 'a' + no, mesaj, tarih: `2026-12-0${gun}T10:00:00+03:00` } });
const DURUM = {
  plan: { ayarlar: {}, kategoriler: [
    kat(60, 'Maliyet defteri', 'gelistirme', [story(239, { bitti: true, kabulOnay: true }), story(240, { bitti: true, kabulOnay: true })]),
    kat(61, 'Masaüstü uygulaması', 'gelistirme', [story(244), story(245, { kabul: ['Verilen x, olunca y, beklenen z'] })]),
  ] },
  epikler: [],
  simdi: { adim: 240, baslik: 'İş 240', model: 'claude/haiku', durum: 'gecti', ts: 1796479628081 },
  gecmis: [commitOf(236, 1, 'adım 236: A'), commitOf(237, 2, 'adım 237: B'), commitOf(238, 3, 'adım 238: C'), commitOf(239, 4, 'adım 239: D'), commitOf(240, 5, 'adım 240: E')],
  claude: { var: true, modeller: [] },
};

// Senaryo 1: onay bekleyen Epic → kartta Epic, story ve senaryo sayısı
{
  const v = panoVerisi(DURUM);
  assert.equal(v.onayBekleyen.length, 1, JSON.stringify(v.onayBekleyen));
  const e = v.onayBekleyen[0];
  assert.equal(String(e.no), '61');
  assert.equal(e.story, 2, 'onay bekleyen story sayısı');
  assert.equal(e.senaryo, 3, 'onay bekleyen senaryo sayısı (2 + 1)');
  const h = panoHtml(v);
  assert.match(h, /Ne geliştirmek istiyorsun\?/);
  assert.match(h, /Epic 61/);
  assert.match(h, /2 story/);
  assert.match(h, /3 senaryo/);
}

// Senaryo 2: onay bekleyen yok → "Onay bekleyen yok"
{
  const d = structuredClone(DURUM);
  for (const s of d.plan.kategoriler[1].adimlar) s.kabulOnay = true;
  const v = panoVerisi(d);
  assert.equal(v.onayBekleyen.length, 0);
  assert.match(panoHtml(v), /Onay bekleyen yok/);
  // boş/eksik durum düşürmez
  assert.doesNotThrow(() => panoHtml(panoVerisi({})));
}

// Senaryo 3: istek gönderilir → yapılacaklara eklenir, Epic'e çevrilir; boş istek gönderilmez
{
  const cagrilar = [];
  const api = async (yol, govde) => {
    cagrilar.push([yol, govde]);
    if (yol === '/api/yapilacak') return { tamam: true, liste: [{ id: 3, baslik: 'eski' }, { id: 7, baslik: govde.baslik }] };
    if (yol === '/api/yapilacak-epic') return { tamam: true, epic: 62 };
    throw new Error('beklenmeyen yol ' + yol);
  };
  const r = await istekGonder('Panelden verdiğim onaylar aynı oturuma gitsin', api);
  assert.deepEqual(cagrilar[0], ['/api/yapilacak', { islem: 'ekle', baslik: 'Panelden verdiğim onaylar aynı oturuma gitsin' }]);
  assert.deepEqual(cagrilar[1], ['/api/yapilacak-epic', { id: 7 }], 'yeni işin kimliğiyle Epic\'e çevrilir');
  assert.equal(r.tamam, true);
  cagrilar.length = 0;
  const bos = await istekGonder('   ', api);
  assert.equal(cagrilar.length, 0, 'boş istek gönderilmez');
  assert.equal(bos.tamam, false);
  assert.ok(bos.hata, 'boş istekte hata metni döner');
}

// Senaryo 4: son olaylar → en yeni dört olay, tarihiyle, yeniden eskiye
{
  const v = panoVerisi(DURUM);
  assert.equal(v.olaylar.length, 4);
  assert.deepEqual(v.olaylar.map((o) => o.mesaj), ['adım 240: E', 'adım 239: D', 'adım 238: C', 'adım 237: B']);
  assert.ok(v.olaylar.every((o) => o.tarih), 'her olayın tarihi var');
  const h = panoHtml(v);
  assert.ok(h.indexOf('adım 240: E') < h.indexOf('adım 237: B'), 'yeni olay önce');
  assert.ok(!h.includes('adım 236: A'), 'beşinci olay gösterilmez');
}

// HTML kaçışı ve stil dosyası
{
  const d = structuredClone(DURUM);
  d.plan.kategoriler[1].ad = 'Epic 61 — <script>x</script>';
  assert.ok(!panoHtml(panoVerisi(d)).includes('<script>x'), 'metin kaçışlanır');
  const css = join(KOK, 'uygulama', 'ekran', 'stil.css');
  assert.ok(existsSync(css), 'stil.css var');
  assert.match(readFileSync(css, 'utf8'), /#1e1e1e/i, 'Figma zemin rengi');
}

console.log('uygulama-pano ok');
