// Kapı (adım 350): Epic belgesi — bölüm sırası, satır içi kroki, senaryo kartı ve tek tartışma.
// Saf HTML dizesi testi; modüller içe aktarılır, ağa çıkılmaz.
import assert from 'node:assert/strict';
import { epicKararHtml, epicSagHtml, epicVerisi } from '../uygulama/ekran/epic.mjs';

const duz = (h) => String(h ?? '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim();

// section[data-bolum]'ları belge sırasıyla çıkarır; iç içe section'ları da sayar.
function bolumler(html) {
  const s = String(html ?? '');
  const re = /<section\b([^>]*)>/gi;
  const sonuc = [];
  let m;
  while ((m = re.exec(s))) {
    const ad = /\bdata-bolum=["']([^"']+)["']/i.exec(m[1])?.[1];
    if (!ad) continue;
    const icBas = re.lastIndex;
    const icRe = /<section\b[^>]*>|<\/section\s*>/gi;
    icRe.lastIndex = icBas;
    let derinlik = 1;
    let son = s.length;
    let im;
    while ((im = icRe.exec(s))) {
      if (im[0][1] === '/') {
        derinlik--;
        if (derinlik === 0) {
          son = im.index;
          break;
        }
      } else {
        derinlik++;
      }
    }
    sonuc.push({ ad, html: s.slice(icBas, son) });
    re.lastIndex = son;
  }
  return sonuc;
}

const bolum = (html, ad) => bolumler(html).find((b) => b.ad === ad) ?? null;

const SENARYO = 'Aktör: X | Adımlar: Y | Beklenen: Z';
const ETKI = 'etki/x.html';
const FIGMA = 'https://www.figma.com/design/abc123/Proje?node-id=1-2';

const IS = [
  'Bu iş dosyasının ilk paragrafı.',
  '',
  'İkinci paragraf özete girmez.',
  '',
  '## Sadelik öngörüsü',
  'Sadelik öngörüsü: orta · kullanıcıya yeni 2 · kod ~100 satır',
].join('\n');

const YAPI = {
  baglam: 'Plan bağlamı',
  hazirCozum: 'Hazır çözüm A',
  senaryolar: ['Verilen a, olunca b, beklenen c'],
  storyler: [{
    no: 901,
    baslik: 'Plan story',
    kabul: [{ verilen: 'a', olunca: 'b', beklenen: 'c' }],
    ne: 'plan adımı',
    kapi: 'node plan.test.mjs',
  }],
  uyarilar: [],
};

const TARTISMA = {
  personalar: [{ ad: 'Ayşe' }, { ad: 'Mert' }],
  turlar: [
    { tur: 1, ad: 'Birinci Tur', mesajlar: [{ persona: 'Ayşe', metin: 'Birinci tur mesajı.' }] },
    { tur: 2, ad: 'İkinci Tur', mesajlar: [{ persona: 'Mert', metin: 'İkinci tur mesajı.' }] },
  ],
  cozum: {
    metin: [
      '## Çözüm',
      'Tartışma çözüm özeti satırı.',
      '',
      '## Tahmini story listesi',
      '- Tahmini story A',
    ].join('\n'),
  },
};

const AYRINTI = {
  no: '900',
  ad: 'Epic 900 — Belge',
  durum: 'gelistirme',
  adimlar: [{
    no: 901,
    baslik: 'Belge story',
    bitti: false,
    senaryolar: ['Verilen a, olunca b, beklenen c'],
    onayli: false,
  }],
  etki: ETKI,
  figma: FIGMA,
  senaryo: SENARYO,
};

const PLAN = {
  taslak: null,
  onayli: { yapi: YAPI },
  tartisma: TARTISMA,
  etki: ETKI,
  figma: FIGMA,
  senaryo: SENARYO,
};

const DET = { kod: 60, insan: 20, yz: 20, bulgu: 1 };
const EPIK = { no: '900', ad: AYRINTI.ad, durum: AYRINTI.durum, etki: ETKI, figma: FIGMA, senaryo: SENARYO };
const KARAR = '<div class="epic-karar-kutu" data-karar-isaret="1"><h3>Tartışma özeti</h3><p>Karar kutusu özeti.</p></div>';

const ciz = ({ ayrinti = AYRINTI, karar = KARAR, is = IS, plan = PLAN, det = DET, epik = EPIK } = {}) =>
  epicSagHtml(ayrinti, false, null, null, karar, is, plan, det, epik);

// Senaryo 1: Epic ayrıntısı verilince başlığın altında nav.belge-gosterge ve yedi bölüm sırasıyla çizilir; içeriksiz bölüm yoktur.
{
  const h = ciz();
  const nav = h.indexOf('belge-gosterge');
  const baslik = h.search(/<h2[^>]*>Epic 900 — Belge<\/h2>/);
  assert.ok(nav >= 0, 'Senaryo 1: nav.belge-gosterge çizilir');
  assert.ok(baslik >= 0, 'Senaryo 1: Epic başlığı çizilir');
  assert.ok(nav > baslik, 'Senaryo 1: bölüm göstergesi başlığın altında');

  assert.deepEqual(
    bolumler(h).map((b) => b.ad),
    ['ozet', 'cozum', 'senaryo', 'etki', 'storyler', 'tartisma', 'karar'],
    'Senaryo 1: data-bolum sırası ozet, cozum, senaryo, etki, storyler, tartisma, karar',
  );

  const ozet = bolum(h, 'ozet');
  assert.ok(ozet, 'Senaryo 1: ozet bölümü çizilir');
  assert.ok(duz(ozet.html).includes('Bu iş dosyasının ilk paragrafı.'), 'Senaryo 1: ozet iş dosyasının ilk paragrafını taşır');
  assert.ok(!duz(ozet.html).includes('İkinci paragraf özete girmez.'), 'Senaryo 1: ozet sonraki paragrafı taşımaz');

  const cozum = bolum(h, 'cozum');
  assert.ok(cozum, 'Senaryo 1: cozum bölümü çizilir');
  const cozumMetni = duz(cozum.html);
  assert.ok(cozumMetni.includes('Plan bağlamı'), 'Senaryo 1: cozum plan kartlarını taşır');
  assert.ok(cozumMetni.includes('Sadelik öngörüsü: orta'), 'Senaryo 1: cozum sadelik satırını taşır');
  assert.ok(/kod %60/.test(cozumMetni), 'Senaryo 1: cozum deterministiklik satırını taşır');
  assert.ok(cozumMetni.includes('Tartışma çözüm özeti satırı.'), 'Senaryo 1: cozum tartışma çözüm özetini taşır');

  const storyler = bolum(h, 'storyler');
  assert.ok(storyler, 'Senaryo 1: storyler bölümü çizilir');
  assert.ok(duz(storyler.html).includes('Belge story'), 'Senaryo 1: storyler story kartını taşır');

  const tartisma = bolum(h, 'tartisma');
  assert.ok(tartisma, 'Senaryo 1: tartisma bölümü çizilir');
  assert.ok(duz(tartisma.html).includes('Birinci Tur'), 'Senaryo 1: tartisma tur başlığını taşır');

  const karar = bolum(h, 'karar');
  assert.ok(karar, 'Senaryo 1: karar bölümü çizilir');
  assert.ok(karar.html.includes('data-karar-isaret="1"'), 'Senaryo 1: karar kutusu karar bölümünde');
}

// Senaryo 2: etki verilince etki bölümünde satır içi önce/sonra iframe'leri, "Büyüt" düğmesi ve Figma bağlantısı bulunur.
{
  const h = ciz();
  const etki = bolum(h, 'etki');
  assert.ok(etki, 'Senaryo 2: etki bölümü çizilir');

  const cerceveler = [...etki.html.matchAll(/<iframe\b[^>]*>/gi)].map((m) => m[0]);
  assert.equal(cerceveler.length, 2, 'Senaryo 2: etki bölümünde satır içi tam iki iframe');
  const srcler = cerceveler.map((t) => /\bsrc=["']([^"']+)["']/i.exec(t)?.[1] ?? '');
  assert.ok(srcler.some((s) => /goster=once/.test(s)), 'Senaryo 2: bir iframe goster=once taşır');
  assert.ok(srcler.some((s) => /goster=sonra/.test(s)), 'Senaryo 2: bir iframe goster=sonra taşır');

  assert.match(h, /\bdata-etki=["']etki\/x\.html["']/i, 'Senaryo 2: mevcut data-etki düğmesi kalır');
  const dugmeler = [...h.matchAll(/<[^>]*\bdata-etki\b[^>]*>/gi)].map((m) => m.index);
  assert.ok(dugmeler.length > 0, 'Senaryo 2: data-etki düğmesi bulunur');
  assert.ok(dugmeler.some((i) => /büyüt/i.test(h.slice(i, i + 300))), 'Senaryo 2: data-etki düğmesi "Büyüt" olarak kalır');

  assert.match(h, /<a\b[^>]*\bhref=["']https:\/\/www\.figma\.com\/design\/abc123\/Proje\?node-id=1-2["']/i, 'Senaryo 2: Figma bağlantısı adresi taşır');
  assert.ok(duz(h).includes("Figma'da aç"), 'Senaryo 2: figma varsa "Figma\'da aç" bağlantısı görünür');
}

// Senaryo 3: senaryo verilince Aktör / Adımlar / Beklenen Sonuç kartı çizilir; epicVerisi senaryo alanını taşır.
{
  const h = ciz();
  const senaryo = bolum(h, 'senaryo');
  assert.ok(senaryo, 'Senaryo 3: senaryo bölümü çizilir');
  const metin = duz(senaryo.html);
  assert.ok(metin.includes('Aktör'), 'Senaryo 3: kartta Aktör alanı var');
  assert.ok(metin.includes('Adımlar'), 'Senaryo 3: kartta Adımlar alanı var');
  assert.ok(metin.includes('Beklenen Sonuç'), 'Senaryo 3: kartta Beklenen Sonuç alanı var');
  assert.ok(metin.includes('X') && metin.includes('Y') && metin.includes('Z'), 'Senaryo 3: kart alan değerlerini taşır');

  const durum = {
    plan: { kategoriler: [{ no: '900', ad: 'Epic 900', durum: 'gelistirme', senaryo: SENARYO, adimlar: [] }] },
    epikler: [{ no: '900', senaryo: SENARYO }],
  };
  const veri = epicVerisi(durum, '900', { senaryo: SENARYO, plan: { senaryo: SENARYO } });
  assert.ok(veri, 'Senaryo 3: epicVerisi veri döndürür');
  assert.equal(veri.senaryo, SENARYO, 'Senaryo 3: epicVerisi senaryo alanını doğru taşır');
}

// Senaryo 4: iki turlu tartışmada her tur başlığı belgede tam bir kez geçer; epicKararHtml turları çizmez.
{
  const h = ciz();
  assert.equal(h.split('Birinci Tur').length - 1, 1, 'Senaryo 4: birinci tur başlığı belgede tam bir kez');
  assert.equal(h.split('İkinci Tur').length - 1, 1, 'Senaryo 4: ikinci tur başlığı belgede tam bir kez');

  const k = epicKararHtml(EPIK, TARTISMA);
  assert.ok(!k.includes('Birinci Tur') && !k.includes('İkinci Tur'), 'Senaryo 4: epicKararHtml tur başlıklarını çizmez');
  assert.doesNotMatch(k, /\btartisma-turlar\b/, 'Senaryo 4: epicKararHtml tartışma turları katmanını çizmez');
  assert.doesNotMatch(k, /\bdata-katla=["']tartisma["']/, 'Senaryo 4: epicKararHtml tartışma katlanırını çizmez');
}

// Senaryo 5: tartışma turları çıksa da özet, tahmini story'ler, etki/Figma düğmeleri ve aksiyonlar kalır.
{
  const analiz = { ...EPIK, durum: 'analiz', statu: 'analiz' };
  const k = epicKararHtml(analiz, TARTISMA);
  const metin = duz(k);
  assert.ok(metin.includes('Tartışma çözüm özeti satırı.'), 'Senaryo 5: tartışma özeti kalır');
  assert.ok(metin.includes('Tahmini story A'), 'Senaryo 5: tahmini story listesi kalır');
  assert.match(k, /\bdata-etki=["']etki\/x\.html["']/i, 'Senaryo 5: etki düğmesi kalır');
  assert.ok(metin.includes('Etki krokisi'), 'Senaryo 5: etki düğmesi metni kalır');
  assert.ok(metin.includes("Figma'da aç"), 'Senaryo 5: Figma bağlantısı kalır');
  assert.match(k, /\bdata-epic-karar=["']onay["']/i, 'Senaryo 5: Onayla aksiyonu kalır');
  assert.match(k, /\bdata-epic-karar=["']figma["']/i, "Senaryo 5: Figma'da çiz aksiyonu kalır");
  assert.match(k, /\bdata-epic-karar=["']red["']/i, 'Senaryo 5: Reddet aksiyonu kalır');
}

// Senaryo 1 (sınır): etki, senaryo ve tartışma yokken bu bölümler çizilmez; iş dosyası da yoksa ozet çizilmez.
{
  const bosAyrinti = { no: '900', ad: 'Epic 900 — Belge', durum: 'gelistirme', adimlar: [] };
  const h = ciz({ ayrinti: bosAyrinti, karar: '', is: null, plan: null, det: null, epik: null });
  const adlar = bolumler(h).map((b) => b.ad);
  assert.ok(!adlar.includes('etki'), 'Senaryo 1: etki yokken etki bölümü çizilmez');
  assert.ok(!adlar.includes('senaryo'), 'Senaryo 1: senaryo yokken senaryo bölümü çizilmez');
  assert.ok(!adlar.includes('tartisma'), 'Senaryo 1: tartışma yokken tartisma bölümü çizilmez');
  assert.ok(!adlar.includes('ozet'), 'Senaryo 1: iş dosyası yokken ozet bölümü çizilmez');
}

console.log('uygulama-epic-belge.test ok');
