// Kapı: story 348 — plan görünümü Epic ekranına bağlanır, canlı yenilenir; epikler hatası düzelir.
// Sahte DOM ile ekraniKur (Electron gerekmez) + gerçek panel sunucusuyla SSE.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { ekraniKur, ilkIstem } = await import('../uygulama/ekran/ekran.mjs');
const { epicVerisi } = await import('../uygulama/ekran/epic.mjs');
const { baslat } = await import('../panel/sunucu.mjs');

const YAPI = {
  baglam: 'Kullanıcı planı göremiyor',
  hazirCozum: 'Plannotator incelendi',
  senaryolar: ['Verilen taslak var, olunca Epic açılır, beklenen kartlar görünür'],
  storyler: [{ no: 900, baslik: 'Taslak kartı', kabul: [{ verilen: 'taslak var', olunca: 'Epic açılır', beklenen: 'kartlar görünür' }], ne: '`a.mjs`', kapi: '`node a.test.mjs`' }],
  uyarilar: [],
};

function sahte({ kategori, epicYaniti }) {
  const durum = { ad: 'mdk', plan: { ayarlar: {}, kategoriler: [kategori] }, gecmis: [], epikler: [], depo: { var: false }, claude: { var: false } };
  const el = (id) => ({ id, innerHTML: '', textContent: '', dinleyiciler: {}, addEventListener(t, f) { (this.dinleyiciler[t] ||= []).push(f); } });
  const elemanlar = { sol: el('sol'), orta: el('orta'), sag: el('sag'), durum: el('durum') };
  const belge = { getElementById: (id) => elemanlar[id] ?? null, addEventListener() {}, title: '' };
  const yanit = { epic: epicYaniti };
  const mdk = {
    api: async (yol) => {
      if (yol === '/api/durum') return structuredClone(durum);
      if (yol.startsWith('/api/maliyet')) return { ay: '2026-12', abonelikler: [] };
      if (yol === '/api/orca') return { hazir: false };
      if (yol.startsWith('/api/epic-is')) return { no: kategori.no, is: '# iş', oturum: true };
      if (yol.startsWith('/api/epic?')) return structuredClone(yanit.epic);
      return { tamam: true };
    },
    olay: (cb) => { mdk._olay = cb; return () => {}; },
  };
  return { belge, elemanlar, mdk, yanit };
}
const duz = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// Senaryo 1: Claude plan yazıp ExitPlanMode çağırdı (plan-taslak.md var, onay yok) → sağ bölmede kartlar ve "terminalde onayla" çağrısı
{
  const s = sahte({
    kategori: { no: '73', ad: 'Epic 73 — Plan görünümü', durum: 'analiz', adimlar: [] },
    epicYaniti: { no: '73', tartisma: null, plan: null, is: '# iş', taslak: { yapi: YAPI }, onayli: null },
  });
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('73');
  const sag = s.elemanlar.sag.innerHTML;
  assert.match(sag, /class="pg-serit"/, 'Senaryo 1: aşama şeridi sağ bölmede');
  assert.match(sag, /pg-senaryo/, 'Senaryo 1: senaryo kartı çizilir');
  assert.match(duz(sag), /Taslak kartı/, 'Senaryo 1: taslaktaki story görünür');
  assert.match(duz(sag), /node a\.test\.mjs/, 'Senaryo 1: kapı komutu teknik ayrıntıda');
  assert.match(duz(sag), /Plan hazır/, 'Senaryo 1: "Plan hazır" çağrısı');
  assert.match(duz(sag), /terminalde onayla/, 'Senaryo 1: onayın terminalde verileceği söylenir');
  assert.match(sag, /<li class="bekliyor"><span>Onay<\/span>/, 'Senaryo 1: Onay aşaması bekliyor');

  // Senaryo 1 (canlı): taslak sonradan değişir, olay gelir → sayfa yenilenmeden yeni story görünür
  s.yanit.epic.taslak.yapi.storyler[0].baslik = 'Güncel taslak başlığı';
  await s.mdk._olay({});
  await new Promise((r) => setTimeout(r, 50));
  assert.match(duz(s.elemanlar.sag.innerHTML), /Güncel taslak başlığı/, 'Senaryo 1: canlı olayda kartlar yenilenir');
}

// Senaryo 2: plan onaylandı (plan.md var, story'ler PLAN.md'de) → Onay tamam, Koşu etkin, "Onaylanan plan" katlanır bölümü
{
  const s = sahte({
    kategori: { no: '73', ad: 'Epic 73 — Plan görünümü', durum: 'gelistirme', adimlar: [{ no: 900, baslik: 'Taslak kartı', bitti: false, kabul: ['Verilen a, olunca b, beklenen c'], kabulOnay: true }] },
    epicYaniti: { no: '73', tartisma: null, plan: '# plan', is: '# iş', taslak: { yapi: YAPI }, onayli: { yapi: YAPI } },
  });
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('73');
  const sag = s.elemanlar.sag.innerHTML;
  assert.match(sag, /<li class="tamam"><span>Onay<\/span>/, 'Senaryo 2: Onay aşaması tamam');
  assert.match(sag, /<li class="tamam"><span>Koşu<\/span>/, 'Senaryo 2: Koşu aşaması etkin');
  assert.match(sag, /<wa-details[^>]*summary="Onaylanan plan"/, 'Senaryo 2: onaylanan plan katlanır bölümde');
  assert.doesNotMatch(duz(sag), /terminalde onayla/, 'Senaryo 2: onaydan sonra "terminalde onayla" çağrısı yok');
}

// Senaryo 3: Epic kararı /api/durum'un epikler alanından okunur
{
  const durum = { plan: { kategoriler: [{ no: '73', ad: 'E', durum: 'analiz', adimlar: [] }] }, epikler: [{ no: '73', karar: { tur: 'onay' }, alindi: true }] };
  const v = epicVerisi(durum, '73');
  assert.deepEqual(v?.karar, { tur: 'onay' }, 'Senaryo 3: karar epikler alanından gelir');
}

// Senaryo 4: Epic'te tartışma var → balonlar Tartışma aşamasında görünür
{
  const tartisma = { durum: 'bitti', personalar: [{ ad: 'Ayşe' }, { ad: 'Mert' }], turlar: [{ tur: 1, ad: 'Tur 1', mesajlar: [{ persona: 'Ayşe', metin: 'Şerit üstte olsun' }, { persona: 'Mert', metin: 'Kartlar katlansın' }] }] };
  const s = sahte({
    kategori: { no: '73', ad: 'Epic 73 — Plan görünümü', durum: 'analiz', adimlar: [] },
    epicYaniti: { no: '73', tartisma, plan: null, is: '# iş', taslak: { yapi: YAPI }, onayli: null },
  });
  const e = await ekraniKur({ belge: s.belge, mdk: s.mdk });
  await e.epicSec('73');
  const sag = s.elemanlar.sag.innerHTML;
  assert.match(sag, /persona-balon/, 'Senaryo 4: tartışma balon olarak çizilir');
  assert.match(duz(sag), /Şerit üstte olsun/, 'Senaryo 4: balon metni görünür');
  assert.match(sag, /<li class="tamam"><span>Tartışma<\/span>/, 'Senaryo 4: Tartışma aşaması tamam');
}

// Senaryo 5: yeni Epic'in planlayıcı istemi sabit başlıklar ister
{
  const istem = ilkIstem('73', 'Epic 73 — Plan görünümü');
  for (const b of ['## Bağlam', '## Senaryolar', "## Story'ler", '## Hazır çözüm', '## Sadelik öngörüsü']) {
    assert.ok(istem.includes(b), `Senaryo 5: istem "${b}" başlığını ister`);
  }
}

// Senaryo 1 (sunucu): epic/<no>/plan-taslak.md yazılınca panel sunucusu SSE olayı yollar (uygulama canlı yenilenir)
{
  const d = mkdtempSync(join(tmpdir(), 'plan-bagla-'));
  writeFileSync(join(d, 'PLAN.md'), 'Yürütücü: opencode\n\n## Epic 73 — X\n');
  mkdirSync(join(d, 'epic', '73'), { recursive: true });
  const s = await baslat(d, 0);
  try {
    const ev = await fetch(`http://127.0.0.1:${s.port}/olay`);
    const rd = ev.body.getReader();
    const dec = new TextDecoder();
    let olaylar = 0;
    (async () => { try { while (true) { const { value, done } = await rd.read(); if (done) break; olaylar += (dec.decode(value).match(/^data: /gm) || []).length; } } catch {} })();
    const olayBekle = async (onceki, neden) => {
      const son = Date.now() + 5000;
      while (olaylar <= onceki) {
        if (Date.now() > son) throw new Error(neden);
        await new Promise((z) => setTimeout(z, 50));
      }
    };
    await olayBekle(0, 'ilk SSE olayı gelmedi');
    const o = olaylar;
    writeFileSync(join(d, 'epic', '73', 'plan-taslak.md'), '## Bağlam\nx\n');
    await olayBekle(o, 'Senaryo 1: epic/73/plan-taslak.md yazılınca SSE olayı gelmedi');
    await rd.cancel().catch(() => {});
  } finally {
    await s.kapat();
  }
}

console.log('uygulama-epic-plan-bagla ok');
