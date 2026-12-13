// Kapı (adım 370): Epic belgesinde kapalı tartışma turları ve sade sentez görünümü.
// Kullanım: node test/tartisma-gorunum.test.mjs
import assert from 'node:assert/strict';
import { tartismaHtml } from '../uygulama/ekran/plan-gorunum.mjs';
import { epicKararHtml, tartismaOzetHtml } from '../uygulama/ekran/epic.mjs';

const coz = (s) => String(s ?? '')
  .replace(/&quot;|&#34;/g, '"')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');
const duz = (h) => coz(String(h ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

const detaylar = (h) => [...String(h).matchAll(/<wa-details\b([^>]*)>([\s\S]*?)<\/wa-details>/gi)]
  .map((m) => ({ nitelik: m[1], ic: m[2] }));
const ozetMetni = (nitelik) => coz(/summary="([^"]*)"/i.exec(nitelik)?.[1] ?? '');

const siniflilar = (h, sinif) => {
  const re = new RegExp(`<([a-zA-Z][\\w-]*)\\b[^>]*class="[^"]*\\b${sinif}\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi');
  return [...String(h).matchAll(re)].map((m) => ({ tam: m[0], ic: m[2] }));
};

const listeler = (h) => [...String(h).matchAll(/<(ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
  .map((m) => ({ tam: m[0], ic: m[2] }));
const liler = (ic) => [...String(ic).matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => duz(m[1]));

// Senaryo 1: üç turlu bitmiş tartışma → her tur kapalı wa-details içinde, özette tur adı ve mesaj sayısı, persona-balon korunur
{
  const turlar = [
    {
      tur: 1,
      ad: 'Değerlendirme',
      mesajlar: [
        { persona: 'Ürün', metin: 'Birinci tur ürün görüşü' },
        { persona: 'Mühendis', metin: 'Birinci tur mühendis görüşü' },
      ],
    },
    {
      tur: 2,
      ad: 'Tartışma',
      mesajlar: [{ persona: 'Ürün', metin: 'İkinci tur ürün görüşü' }],
    },
    {
      tur: 3,
      ad: 'Uzlaşı',
      mesajlar: [
        { persona: 'Mühendis', metin: 'Üçüncü tur mühendis görüşü' },
        { persona: 'Ürün', metin: 'Üçüncü tur ürün görüşü' },
      ],
    },
  ];
  const h = tartismaHtml({ durum: 'bitti', personalar: [{ ad: 'Ürün' }, { ad: 'Mühendis' }], turlar });
  const ds = detaylar(h);
  assert.equal(ds.length, turlar.length, 'Senaryo 1: üç tur da ayrı wa-details içinde olmalı\n' + h);
  for (const tur of turlar) {
    const d = ds.find((x) => ozetMetni(x.nitelik).includes(tur.ad));
    assert.ok(d, 'Senaryo 1: ' + tur.ad + ' turu wa-details içinde olmalı\n' + h);
    assert.ok(!/\bopen\b/i.test(d.nitelik), 'Senaryo 1: ' + tur.ad + ' wa-details açık (open) olmamalı');
    const s = ozetMetni(d.nitelik);
    assert.ok(s.includes(tur.ad), 'Senaryo 1: ' + tur.ad + ' özetinde tur adı olmalı: ' + s);
    assert.ok(s.includes(tur.mesajlar.length + ' mesaj'), 'Senaryo 1: ' + tur.ad + ' özetinde mesaj sayısı olmalı: ' + s);
    assert.match(d.ic, /persona-balon/, 'Senaryo 1: ' + tur.ad + ' içinde persona-balon sınıfı korunmalı');
    for (const m of tur.mesajlar) {
      assert.ok(duz(d.ic).includes(m.metin), 'Senaryo 1: ' + tur.ad + ' içinde mesaj görünmeli: ' + m.metin);
    }
  }
}

// Senaryo 2: Sentez + Kritik cümleler + Tahmini story listesi → ayrı liste, .kritik-cumle öğeleri ve yalnız 2 story maddesi
{
  const sentez = ['Sentez maddesi bir', 'Sentez maddesi iki', 'Sentez maddesi üç'];
  const kritik = [
    ['Ürün', 'Kritik cümle ürün'],
    ['Mühendis', 'Kritik cümle mühendis'],
  ];
  const storyler = ['Tahmini story bir', 'Tahmini story iki'];
  const metin = [
    '## Sentez',
    ...sentez.map((s) => '- ' + s),
    '',
    '## Kritik cümleler',
    ...kritik.map(([ad, c]) => '- ' + ad + ': "' + c + '"'),
    '',
    '## Tahmini story listesi',
    ...storyler.map((s) => '- ' + s),
  ].join('\n');
  const tartisma = {
    durum: 'bitti',
    personalar: [{ ad: 'Ürün' }, { ad: 'Mühendis' }],
    turlar: [{ tur: 1, ad: 'Değerlendirme', mesajlar: [{ persona: 'Ürün', metin: 'tur metni' }] }],
    cozum: { model: 'm', metin },
  };
  const h = epicKararHtml({ no: '1', ad: 'Epic', durum: 'analiz' }, tartisma);
  assert.equal(typeof h, 'string', 'Senaryo 2: epicKararHtml HTML metni döndürmeli');

  const sentezListe = listeler(h).find((l) => sentez.every((s) => duz(l.ic).includes(s)));
  assert.ok(sentezListe, 'Senaryo 2: sentez maddeleri ayrı listede olmalı\n' + h);
  assert.ok(!duz(sentezListe.ic).includes(storyler[0]), 'Senaryo 2: sentez listesi story maddelerini içermemeli');

  const kritikler = siniflilar(h, 'kritik-cumle').map((x) => duz(x.ic));
  assert.equal(kritikler.length, kritik.length, 'Senaryo 2: iki kritik cümle .kritik-cumle öğesinde olmalı\n' + h);
  for (const [ad, c] of kritik) {
    assert.ok(
      kritikler.some((x) => x.includes(ad) && x.includes(c)),
      'Senaryo 2: ' + ad + ' kritik cümlesi persona adıyla .kritik-cumle içinde olmalı\n' + h,
    );
  }

  const bas = h.search(/Tahmini story listesi/);
  assert.ok(bas >= 0, 'Senaryo 2: "Tahmini story listesi" başlığı olmalı\n' + h);
  const storyListe = listeler(h.slice(bas))[0];
  assert.ok(storyListe, 'Senaryo 2: story listesi olmalı\n' + h);
  const storyLiler = liler(storyListe.ic);
  assert.equal(storyLiler.length, 2, 'Senaryo 2: "Tahmini story listesi" altında yalnız 2 madde olmalı\n' + h);
  for (const s of storyler) {
    assert.ok(storyLiler.some((x) => x.includes(s)), 'Senaryo 2: story maddesi listede olmalı: ' + s);
  }
  assert.ok(!storyLiler.some((x) => sentez.some((s) => x.includes(s))), 'Senaryo 2: sentez maddeleri story listesine düşmemeli');
  assert.ok(!storyLiler.some((x) => kritik.some(([, c]) => x.includes(c))), 'Senaryo 2: kritik cümleler story listesine düşmemeli');
}

// Senaryo 3: eski biçimli çözüm (## Çözüm + ## Tahmini story listesi) → özet ve story listesi bugünkü gibi çıkar
{
  const metin = [
    '## Çözüm',
    'Eski biçim özet satırı.',
    '',
    '## Tahmini story listesi',
    '- Eski story bir',
    '- Eski story iki',
  ].join('\n');
  const h = epicKararHtml({ no: '2', ad: 'Epic', durum: 'analiz' }, { durum: 'bitti', cozum: { model: 'm', metin } });
  const metinDuz = duz(h);
  assert.ok(metinDuz.includes('Eski biçim özet satırı.'), 'Senaryo 3: eski çözüm özeti bugünkü gibi görünmeli\n' + h);
  assert.match(h, /class="[^"]*\btartisma-ozet\b[^"]*"/, 'Senaryo 3: tartisma-ozet sınıfı korunmalı');
  assert.ok(metinDuz.includes('Tartışma özeti'), 'Senaryo 3: "Tartışma özeti" başlığı korunmalı');
  const bas = h.search(/Tahmini story listesi/);
  assert.ok(bas >= 0, 'Senaryo 3: "Tahmini story listesi" başlığı olmalı\n' + h);
  const storyListe = listeler(h.slice(bas))[0];
  assert.ok(storyListe, 'Senaryo 3: story listesi olmalı\n' + h);
  const storyLiler = liler(storyListe.ic);
  assert.equal(storyLiler.length, 2, 'Senaryo 3: eski biçimde iki story maddesi olmalı\n' + h);
  assert.ok(storyLiler.some((x) => x.includes('Eski story bir')), 'Senaryo 3: ilk story görünmeli');
  assert.ok(storyLiler.some((x) => x.includes('Eski story iki')), 'Senaryo 3: ikinci story görünmeli');
}

// Senaryo 4: durumu suruyor ve 2 tur → .tartisma-suruyor "Tur 2 sürüyor" der, özete persona mesajları dökülmez
{
  const mesajlar = ['Süren tartışma persona mesajı bir', 'Süren tartışma persona mesajı iki'];
  const tartisma = {
    durum: 'suruyor',
    personalar: [{ ad: 'Ürün' }, { ad: 'Mühendis' }],
    turlar: [
      { tur: 1, ad: 'Değerlendirme', mesajlar: [{ persona: 'Ürün', metin: mesajlar[0] }] },
      { tur: 2, ad: 'Tartışma', mesajlar: [{ persona: 'Mühendis', metin: mesajlar[1] }] },
    ],
  };
  const h = tartismaHtml(tartisma);
  assert.ok(h !== '', 'Senaryo 4: süren tartışma çizilmeli\n' + h);
  const gosterge = siniflilar(h, 'tartisma-suruyor')[0];
  assert.ok(gosterge, 'Senaryo 4: .tartisma-suruyor göstergesi olmalı\n' + h);
  assert.ok(duz(gosterge.ic).includes('Tur 2 sürüyor'), 'Senaryo 4: göstergede "Tur 2 sürüyor" yazmalı\n' + h);

  const ozet = tartismaOzetHtml(tartisma);
  for (const m of mesajlar) {
    assert.ok(!duz(ozet).includes(m), 'Senaryo 4: özet bölümüne persona mesajı dökülmemeli: ' + m);
  }
}

// Senaryo 5: durumu yetersiz → tartışma çizilir ve "Tartışma tamamlanamadı" uyarısı görünür
{
  const tartisma = {
    durum: 'yetersiz',
    personalar: [{ ad: 'Ürün' }],
    turlar: [{ tur: 1, ad: 'Değerlendirme', mesajlar: [{ persona: 'Ürün', metin: 'Yetersiz tur mesajı' }] }],
  };
  const h = tartismaHtml(tartisma);
  assert.ok(duz(h).includes('Tartışma tamamlanamadı'), 'Senaryo 5: "Tartışma tamamlanamadı" uyarısı olmalı\n' + h);
}

// Senaryo 6: personalar carpan ve yuzde taşır → her persona için "×N · %NN" ağırlık şeridi
{
  const personalar = [
    { ad: 'Ürün', carpan: 2, yuzde: 67 },
    { ad: 'Mühendis', carpan: 1, yuzde: 33 },
  ];
  const h = tartismaHtml({
    durum: 'bitti',
    personalar,
    turlar: [{ tur: 1, ad: 'Değerlendirme', mesajlar: [{ persona: 'Ürün', metin: 'Ağırlık turu' }] }],
  });
  for (const p of personalar) {
    assert.ok(
      duz(h).includes(`×${p.carpan} · %${p.yuzde}`),
      `Senaryo 6: ${p.ad} için "×N · %NN" ağırlık şeridi olmalı\n${h}`,
    );
  }
}

console.log('tartisma-gorunum.test ok');
