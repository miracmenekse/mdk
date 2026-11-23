// Kapı (adım 227): Yapılacak işe persona ayarı (veri + sunucu): `personalar` alanı
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { yapilacakOku, yapilacakEkle } from '../panel/yapilacak.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { depo, commit } from './yardim.mjs';

// --- Bölüm 1: Saf işlev testleri (panel/yapilacak.mjs: yapilacakEkle) ---

// 1.1 Boş/tanımsız personalar ile çağrıldığında iş nesnesine personalar alanı yazılmaz
const l0 = [];
const eklenen1 = yapilacakEkle(l0, { baslik: 'İş 1', not: 'not 1' }, '2026-01-01T00:00:00.000Z');
assert.equal(eklenen1.length, 1);
assert.equal('personalar' in eklenen1[0], false, 'personalar boşsa nesnede personalar alanı yer almamalı');

const eklenenBosObj = yapilacakEkle(l0, { baslik: 'İş 2', not: '', personalar: {} }, '2026-01-01T00:00:00.000Z');
assert.equal('personalar' in eklenenBosObj[0], false, 'personalar: {} iken de alana yazılmamalı');

// 1.2 Geçerli personalar nesnesi verildiğinde aynen saklanır
const gecerliPersonalar = { 'Bilişsel Yük Bekçisi': 'agir', 'UI/UX Uzmanı': 'hayir' };
const eklenen2 = yapilacakEkle(l0, { baslik: 'İş 3', not: '', personalar: gecerliPersonalar }, '2026-01-01T00:00:00.000Z');
assert.deepEqual(eklenen2[0].personalar, gecerliPersonalar, 'geçerli personalar kaydedilmeli');

// 1.3 Geçersiz değerler Error fırlatmalı ('agir' ve 'hayir' dışı)
assert.throws(() => {
  yapilacakEkle(l0, { baslik: 'İş 4', personalar: { 'Bilişsel Yük Bekçisi': 'orta' } });
}, Error, 'geçersiz değer ("orta") hata fırlatmalı');

assert.throws(() => {
  yapilacakEkle(l0, { baslik: 'İş 5', personalar: { 'Bilişsel Yük Bekçisi': 123 } });
}, Error, 'sayısal değer hata fırlatmalı');

// 1.4 Geçersiz ad Error fırlatmalı
assert.throws(() => {
  yapilacakEkle(l0, { baslik: 'İş 6', personalar: { '': 'agir' } });
}, Error, 'boş string persona adı hata fırlatmalı');

// 1.5 personalar nesne değilse Error fırlatmalı
assert.throws(() => {
  yapilacakEkle(l0, { baslik: 'İş 7', personalar: 'agir' });
}, Error, 'string personalar parametresi hata fırlatmalı');

assert.throws(() => {
  yapilacakEkle(l0, { baslik: 'İş 8', personalar: ['agir'] });
}, Error, 'dizi personalar parametresi hata fırlatmalı');


// --- Bölüm 2: Sunucu API testleri (panel/sunucu.mjs: POST /api/yapilacak islem: ekle) ---

const takimVerisi = {
  personalar: [
    { ad: 'Bilişsel Yük Bekçisi', optimize: 'o1', korluk: 'k1', soru: 's1' },
    { ad: 'Geliştirme Yöneticisi', optimize: 'o2', korluk: 'k2', soru: 's2' },
    { ad: 'Ürün Yöneticisi', optimize: 'o3', korluk: 'k3', soru: 's3' },
    { ad: 'UI/UX Uzmanı', optimize: 'o4', korluk: 'k4', soru: 's4' },
  ],
};

const R = depo({
  'PLAN.md': '# MDK\n',
  'persona/takim.json': JSON.stringify(takimVerisi, null, 2),
});
commit(R, 'takim');

const s = await baslat(R, 0);
const kok = `http://127.0.0.1:${s.port}`;

const post = (govde) =>
  fetch(`${kok}/api/yapilacak`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(govde),
  });

try {
  // 2.1 Başarılı ekleme: geçerli personalar seçimi ile iş ekleme
  const rBasarili = await post({
    islem: 'ekle',
    baslik: 'Persona ayarlı yeni iş',
    not: 'not detayı',
    personalar: {
      'Bilişsel Yük Bekçisi': 'agir',
      'UI/UX Uzmanı': 'hayir',
    },
  });
  assert.equal(rBasarili.status, 200, 'geçerli ekleme 200 dönmeli');
  const jBasarili = await rBasarili.json();
  assert.equal(jBasarili.tamam, true);

  // yapilacaklar.json'da saklandığını doğrula
  const liste = yapilacakOku(R);
  assert.equal(liste.length, 1);
  assert.deepEqual(liste[0].personalar, {
    'Bilişsel Yük Bekçisi': 'agir',
    'UI/UX Uzmanı': 'hayir',
  }, 'ayar işle birlikte yapilacaklar.json\'da saklanmalı');

  // 2.2 Başarılı ekleme: personalar verilmediğinde (seçilmeyen persona normal kalır, alan yazılmaz)
  const rNorm = await post({
    islem: 'ekle',
    baslik: 'Standart yeni iş',
  });
  assert.equal(rNorm.status, 200);
  const liste2 = yapilacakOku(R);
  assert.equal(liste2.length, 2);
  assert.equal('personalar' in liste2[1], false, 'personalar seçilmediğinde alan yazılmamalı');

  // 2.3 Hata: takımda olmayan persona adı reddedilir (400)
  const rOlmayan = await post({
    islem: 'ekle',
    baslik: 'Geçersiz persona adlı iş',
    personalar: {
      'Hayali Persona': 'agir',
    },
  });
  assert.equal(rOlmayan.status, 400, 'takımda olmayan persona adı 400 dönmeli');

  // 2.4 Hata: geçersiz seçim reddedilir (400)
  const rGecersizSecim = await post({
    islem: 'ekle',
    baslik: 'Geçersiz seçimli iş',
    personalar: {
      'Bilişsel Yük Bekçisi': 'normal',
    },
  });
  assert.equal(rGecersizSecim.status, 400, 'geçersiz seçim 400 dönmeli');

  // 2.5 Hata: ikiden az persona kalacaksa (3 persona "hayir" - 1 çalışan kalır) -> 400 ve 'en az 2 persona çalışmalı'
  const rBirKaldi = await post({
    islem: 'ekle',
    baslik: 'Çok fazla hayır işi',
    personalar: {
      'Bilişsel Yük Bekçisi': 'hayir',
      'Geliştirme Yöneticisi': 'hayir',
      'Ürün Yöneticisi': 'hayir',
    },
  });
  assert.equal(rBirKaldi.status, 400, 'ikiden az persona kalacaksa 400 dönmeli');
  const jBirKaldi = await rBirKaldi.json();
  assert.match(jBirKaldi.hata || '', /en az 2 persona çalışmalı/i, 'hata iletisi en az 2 persona çalışmalı olmalı');

  // 2.6 Hata: hepsi "hayir" seçildiğinde de (0 çalışan kalır) -> 400 ve 'en az 2 persona çalışmalı'
  const rHepsiHayir = await post({
    islem: 'ekle',
    baslik: 'Tümü hayır işi',
    personalar: {
      'Bilişsel Yük Bekçisi': 'hayir',
      'Geliştirme Yöneticisi': 'hayir',
      'Ürün Yöneticisi': 'hayir',
      'UI/UX Uzmanı': 'hayir',
    },
  });
  assert.equal(rHepsiHayir.status, 400, 'hepsi hayir iken 400 dönmeli');
  const jHepsiHayir = await rHepsiHayir.json();
  assert.match(jHepsiHayir.hata || '', /en az 2 persona çalışmalı/i, 'hata iletisi en az 2 persona çalışmalı olmalı');

  // 2.7 Sınır durum: tam 2 persona kaldığında (2 persona "hayir" - 2 çalışan kalır) -> 200 dönmeli
  const rIkiKaldi = await post({
    islem: 'ekle',
    baslik: 'İki çalışan persona işi',
    personalar: {
      'Bilişsel Yük Bekçisi': 'hayir',
      'Geliştirme Yöneticisi': 'hayir',
    },
  });
  assert.equal(rIkiKaldi.status, 200, 'tam 2 persona kalacaksa izin verilmeli');
} finally {
  await s.kapat();
}

console.log('yapilacak-persona-ayar.test ok');
