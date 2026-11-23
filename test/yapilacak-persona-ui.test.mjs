// Kapı (adım 230): Yeni iş formunun altında persona seçici ve satırda özet rozeti
// Kullanım: node test/yapilacak-persona-ui.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { yapilacaklarHtml } from '../panel/ciz.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { depo, commit } from './yardim.mjs';

// --- Bölüm 1: Çizim işlevi (panel/ciz.mjs: yapilacaklarHtml) ---

const takimPersonalar = [
  { ad: 'Bilişsel Yük Bekçisi' },
  { ad: 'UI/UX Uzmanı' },
  { ad: 'Mimar' },
];

// 1.1 "Yeni iş" formunun hemen altında persona buton grubu (.yap-persona, data-persona, data-durum)
const hForm = yapilacaklarHtml([], false, takimPersonalar);
assert.ok(hForm.includes('id="yapilacak-form"'), 'form yer almalı');
assert.ok(hForm.includes('yap-persona'), 'persona seçici düğmeleri (.yap-persona) bulunmalı');

for (const p of takimPersonalar) {
  assert.ok(
    hForm.includes(`data-persona="${p.ad}"`),
    `her persona için data-persona="${p.ad}" içeren düğme bulunmalı`
  );
  assert.match(
    hForm,
    new RegExp(`<button[^>]*class="[^"]*yap-persona[^"]*"[^>]*data-persona="${p.ad}"[^>]*data-durum="normal"`),
    `${p.ad} düğmesi başlangıçta data-durum="normal" olmalı`
  );
  assert.ok(hForm.includes(p.ad), `düğme içeriğinde persona adı (${p.ad}) yer almalı`);
}

// 1.2 İzleyici kipinde form ve persona düğmeleri olmamalı
const hIzleyici = yapilacaklarHtml([], true, takimPersonalar);
assert.ok(!hIzleyici.includes('yap-persona'), 'izleyici kipinde persona seçici düğmeleri olmamalı');
assert.ok(!hIzleyici.includes('id="yapilacak-form"'), 'izleyici kipinde form olmamalı');

// 1.3 Personalar boş veya tanımsızken geriye dönük uyumluluk
const hBos = yapilacaklarHtml([], false, []);
assert.ok(!hBos.includes('yap-persona'), 'boş persona listesinde düğme çıkmamalı');
const hTanim = yapilacaklarHtml([]);
assert.ok(!hTanim.includes('yap-persona'), 'personalar parametresi verilmediğinde hata vermemeli');

// 1.4 İş satırında özet rozeti (satırda özet rozeti; ör. "×3: Mimar · hariç: PM")
const ornekIsler = [
  {
    id: 1,
    baslik: 'Karma ayarlı iş',
    durum: 'bekliyor',
    personalar: { 'Mimar': 'agir', 'UI/UX Uzmanı': 'hayir' },
  },
  {
    id: 2,
    baslik: 'Yalnız ağırlıklı iş',
    durum: 'bekliyor',
    personalar: { 'Bilişsel Yük Bekçisi': 'agir' },
  },
  {
    id: 3,
    baslik: 'Yalnız hariç iş',
    durum: 'bekliyor',
    personalar: { 'UI/UX Uzmanı': 'hayir' },
  },
  {
    id: 4,
    baslik: 'Ayarsız iş',
    durum: 'bekliyor',
  },
];

const hListe = yapilacaklarHtml(ornekIsler, false, takimPersonalar);

// İş 1 satırı: hem ×3 hem hariç özeti
const satir1 = hListe.match(/<li data-id="1"[\s\S]*?<\/li>/)?.[0] || '';
assert.ok(satir1, '1. iş satırı bulunmalı');
assert.ok(satir1.includes('rozet') || satir1.includes('ozet'), 'özet rozeti bulunmalı');
assert.match(satir1, /×3[:\s]+Mimar/, 'satırda "×3: Mimar" ağırlık özeti yer almalı');
assert.match(satir1, /hariç[:\s]+UI\/UX Uzmanı/, 'satırda "hariç: UI/UX Uzmanı" özeti yer almalı');

// İş 2 satırı: yalnız ağırlıklı
const satir2 = hListe.match(/<li data-id="2"[\s\S]*?<\/li>/)?.[0] || '';
assert.match(satir2, /×3[:\s]+Bilişsel Yük Bekçisi/, '2. iş satırında ağırlıklı persona özeti olmalı');
assert.ok(!satir2.includes('hariç'), '2. iş satırında hariç özeti olmamalı');

// İş 3 satırı: yalnız hariç
const satir3 = hListe.match(/<li data-id="3"[\s\S]*?<\/li>/)?.[0] || '';
assert.match(satir3, /hariç[:\s]+UI\/UX Uzmanı/, '3. iş satırında hariç persona özeti olmalı');
assert.ok(!satir3.includes('×3'), '3. iş satırında ×3 özeti olmamalı');

// İş 4 satırı: ayarsız işte özet rozeti olmamalı
const satir4 = hListe.match(/<li data-id="4"[\s\S]*?<\/li>/)?.[0] || '';
assert.ok(!satir4.includes('×3') && !satir4.includes('hariç:'), 'ayarsız işte persona rozeti olmamalı');


// --- Bölüm 2: panel/index.html CSS ve Şablon Kuralları ---

const indexHtml = readFileSync(join(process.cwd(), 'panel', 'index.html'), 'utf8');

// 2.1 .yap-persona stil tanımları ve durum renkleri (:634-638)
assert.ok(indexHtml.includes('.yap-persona'), 'index.html içinde .yap-persona stil tanımı olmalı');
assert.match(
  indexHtml,
  /\.yap-persona[^{}]*agir|\[data-durum=["']?agir["']?\]/,
  'ağırlıklı durum (agir) için stil veya renk kuralı bulunmalı'
);
assert.match(
  indexHtml,
  /\.yap-persona[^{}]*hayir|\[data-durum=["']?hayir["']?\]/,
  'hariç durumu (hayir) için stil veya renk kuralı bulunmalı'
);


// --- Bölüm 3: panel/index.html Etkileşim ve Dinleyici Mantığı ---

// 3.1 Çizim çağrılarına persona verisi aktarımı (:1538, :1656)
assert.match(
  indexHtml,
  /yapilacaklarHtml\([^)]*persona/i,
  'index.html içinde yapilacaklarHtml çağrısına persona verisi aktarılmalı'
);

// 3.2 Tıklamayla durum döndürme (normal → agir (×3) → hayir → normal)
assert.ok(
  indexHtml.includes('.yap-persona'),
  'index.html tıklama dinleyicisinde .yap-persona yakalanmalı'
);
assert.match(
  indexHtml,
  /data-durum|dataset\.durum/,
  'index.html içinde düğme data-durum niteliği yönetilmeli'
);
assert.match(
  indexHtml,
  /['"]agir['"][\s\S]*?['"]hayir['"]|['"]hayir['"][\s\S]*?['"]agir['"]/,
  'durum döngüsünde agir ve hayir geçişleri bulunmalı'
);

// 3.3 Form gönderiminde personalar gövdesine ekleme (:1672-1678)
assert.match(
  indexHtml,
  /yapilacakIstek\([\s\S]*?personalar/,
  'ekle işleminde yapilacakIstek gövdesine personalar eklenmeli'
);

// 3.4 Hepsi hariç yapıldığında ekleme engeli ve sebebi gösterme
assert.match(
  indexHtml,
  /hayir[\s\S]*?(hata|engel|sebep|en az|hepsi|return)/i,
  'hepsi hariç yapıldığında form gönderimi engellenmeli ve sebep gösterilmeli'
);


// --- Bölüm 4: Uçtan Uca Sunucu ve API Entegrasyonu ---

const repo = depo({
  'PLAN.md': '# MDK Plan\n',
  'persona/takim.json': JSON.stringify({
    personalar: [
      { ad: 'Bilişsel Yük Bekçisi', optimize: 'o1', korluk: 'k1', soru: 's1' },
      { ad: 'UI/UX Uzmanı', optimize: 'o2', korluk: 'k2', soru: 's2' },
      { ad: 'Mimar', optimize: 'o3', korluk: 'k3', soru: 's3' },
    ],
  }),
});
commit(repo, 'hazirlik');

const s = await baslat(repo, 0);
const kok = `http://127.0.0.1:${s.port}`;

try {
  // 4.1 Ana sayfa HTML sunumu
  const rSayfa = await fetch(`${kok}/`);
  assert.equal(rSayfa.status, 200, 'ana sayfa 200 dönmeli');
  const sayfaMetin = await rSayfa.text();
  assert.ok(sayfaMetin.includes('id="yapilacaklar"'), 'yapilacaklar bölümü bulunmalı');

  // 4.2 Sunucuya persona ayarlı iş ekleme ve dönen listede özeti doğrulama
  const rEkle = await fetch(`${kok}/api/yapilacak`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      islem: 'ekle',
      baslik: 'API üzerinden persona ayarlı iş',
      not: 'not',
      personalar: { 'Mimar': 'agir', 'UI/UX Uzmanı': 'hayir' },
    }),
  });
  assert.equal(rEkle.status, 200, 'ekleme 200 dönmeli');
  const jEkle = await rEkle.json();
  assert.equal(jEkle.tamam, true);
  assert.equal(jEkle.liste.length, 1);
  assert.deepEqual(jEkle.liste[0].personalar, { 'Mimar': 'agir', 'UI/UX Uzmanı': 'hayir' });

  // Çizim ile satır rozetinin sunucu çıktısıyla uyumlu çalıştığını doğrula
  const cizilen = yapilacaklarHtml(jEkle.liste, false, takimPersonalar);
  assert.match(cizilen, /×3[:\s]+Mimar/, 'sunucudan dönen işte ×3: Mimar özeti çizilmeli');
  assert.match(cizilen, /hariç[:\s]+UI\/UX Uzmanı/, 'sunucudan dönen işte hariç: UI/UX Uzmanı özeti çizilmeli');

  // 4.3 Sınır durum: Hepsi hariç yapıldığında sunucu katmanında da engellenmeli (400)
  const rHepsiHaric = await fetch(`${kok}/api/yapilacak`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      islem: 'ekle',
      baslik: 'Tümü hariç iş',
      personalar: {
        'Bilişsel Yük Bekçisi': 'hayir',
        'UI/UX Uzmanı': 'hayir',
        'Mimar': 'hayir',
      },
    }),
  });
  assert.equal(rHepsiHaric.status, 400, 'hepsi hariç seçildiğinde 400 dönmeli');
  const jHaric = await rHepsiHaric.json();
  assert.match(jHaric.hata, /en az 2 persona/i, 'sebep mesajı dönmeli');
} finally {
  await s.kapat();
}

console.log('yapilacak-persona-ui.test ok');
