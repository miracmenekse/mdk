// Kapı: story 246 — masaüstü uygulamasının Epic ekranı: Epic listesi, ayrıntı (story + senaryo + onay durumu), kararlar
// Saf işlevler uygulama/ekran/epic.mjs'de (DOM'a içe aktarımda dokunmaz); iş dosyası için panel sunucusunda GET /api/epic-is.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { depo, commit } from './yardim.mjs';
import { baslat } from '../panel/sunucu.mjs';

const { epicListesi, epicAyrinti, epicHtml, kabulOnayla, kararGonder } = await import('../uygulama/ekran/epic.mjs');

const story = (no, o = {}) => ({ no, baslik: `İş ${no}`, bitti: false, kabul: ['Verilen a, olunca b, beklenen c', 'Verilen d, olunca e, beklenen f'], kabulOnay: false, ...o });
const DURUM = { plan: { ayarlar: {}, kategoriler: [
  { no: '60', ad: 'Epic 60 — Maliyet defteri', durum: 'gelistirme', adimlar: [story(239, { bitti: true, kabulOnay: true })] },
  { no: '61', ad: 'Epic 61 — Masaüstü', durum: 'gelistirme', adimlar: [story(244), story(245, { kabulOnay: true })] },
  { no: null, ad: 'Panel', durum: null, adimlar: [story(1, { bitti: true })] },
] } };

// Senaryo 1: Epic seçilir → durum adımları, story'ler, senaryolar ve onay durumu
{
  const l = epicListesi(DURUM);
  assert.deepEqual(l.map((e) => String(e.no)), ['61', '60'], 'yalnız numaralı Epic\'ler, yeniden eskiye');
  const e61 = l.find((e) => String(e.no) === '61');
  assert.equal(e61.onayBekliyor, true, 'onaysız story → onay bekliyor rozeti');
  assert.equal(l.find((e) => String(e.no) === '60').onayBekliyor, false);
  const a = epicAyrinti(DURUM, '61');
  assert.equal(a.durum, 'gelistirme');
  assert.deepEqual(a.adimlar.map((s) => s.no), [244, 245]);
  assert.deepEqual(a.adimlar[0].senaryolar, ['Verilen a, olunca b, beklenen c', 'Verilen d, olunca e, beklenen f']);
  assert.equal(a.adimlar[0].onayli, false);
  assert.equal(a.adimlar[1].onayli, true);
  const h = epicHtml(l, a);
  for (const t of ['Analiz', 'Geliştirme', 'Tamamlandı', '244', 'Verilen d, olunca e, beklenen f', 'Kabul onayla']) assert.ok(h.includes(t), 'HTML içerir: ' + t);
  assert.equal(epicAyrinti(DURUM, '999'), null, 'olmayan Epic → null');
  assert.ok(!epicHtml(epicListesi({ plan: { kategoriler: [{ no: '9', ad: '<b>x</b>', durum: 'analiz', adimlar: [] }] } }), null).includes('<b>x</b>'), 'kaçışlanır');
}

// Senaryo 2: "Kabul onayla" → story'ye onay yazılır (gerçek panel sunucusu ile)
const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 1 — Deneme', '- Durum: gelistirme', '',
  '- [ ] 1. İş', '  - Kabul: Verilen a, olunca b, beklenen c', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '1'), { recursive: true });
writeFileSync(join(R, 'epic', '1', 'is.md'), '# Deneme işi\n\n## Amaç\nX\n');
commit(R, 'ilk');
const s = await baslat(R, 0);
const taban = `http://127.0.0.1:${s.port}`;
const api = async (yol, govde) => {
  const r = await fetch(taban + yol, govde === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(govde) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.hata || `HTTP ${r.status}`);
  return j;
};
try {
  await kabulOnayla(1, api);
  assert.match(readFileSync(join(R, 'PLAN.md'), 'utf8'), /- Kabul onayı: evet/, 'PLAN\'a onay yazıldı');

  // Senaryo 3: Epic için yorum → karar olarak kaydedilir, onay sayılmaz
  const r = await kararGonder({ epic: '1', tur: 'yorum', metin: 'başlığı kısalt' }, api);
  assert.equal(r.tamam, true, JSON.stringify(r));
  const kayit = readFileSync(join(R, 'etki', 'kararlar.jsonl'), 'utf8').trim().split('\n').map(JSON.parse).at(-1);
  assert.equal(kayit.tur, 'yorum');
  assert.equal(kayit.epic, '1');
  assert.equal(kayit.metin, 'başlığı kısalt');
  assert.ok(!/^- Onay: evet/m.test(readFileSync(join(R, 'PLAN.md'), 'utf8')), 'yorum Epic onayı sayılmaz');

  // Senaryo 4: boş yorum gönderilmez, uyarı döner
  let cagri = 0;
  const say = async (...a) => { cagri++; return api(...a); };
  const bos = await kararGonder({ epic: '1', tur: 'yorum', metin: '   ' }, say);
  assert.equal(cagri, 0, 'boş yorumda sunucuya gidilmez');
  assert.equal(bos.tamam, false);
  assert.ok(bos.hata, 'uyarı metni');
  const bosRed = await kararGonder({ epic: '1', tur: 'red', metin: '' }, say);
  assert.equal(cagri, 0, 'boş red de gönderilmez');
  assert.equal(bosRed.tamam, false);

  // iş dosyası: GET /api/epic-is?no= yalnız epic/<no>/is.md, yol dışına çıkış yok
  const is = await api('/api/epic-is?no=1');
  assert.match(is.is, /# Deneme işi/);
  for (const no of ['../..', '1/../../PLAN', 'x', ''])
    await assert.rejects(() => api('/api/epic-is?no=' + encodeURIComponent(no)), 'geçersiz no reddedilir: ' + no);
  const yok = await api('/api/epic-is?no=7');
  assert.equal(yok.is, null, 'olmayan iş dosyası → null');
} finally { await s.kapat(); }

console.log('uygulama-epic ok');
