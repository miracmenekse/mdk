# Epic 95 — ayarOku düz nesne

## Bağlam
Story 374'ün 2. denemesinde model eski bir testi geçmek için `uygulama/ayar.mjs`'e `ayarSonuc` yardımcısını ekledi: `paralelTavan` `Object.defineProperty` ile sayılamaz alan. Ayar yayıldığında ya da JSON'a çevrildiğinde alan kayboluyor. Test artık alan bazında karşılaştırıyor (`110e8a5`); hile gereksiz. Davranış aynı kalır, yalnız dönüş düz nesne olur.

## Senaryolar
1. Verilen ayar dosyasında paralel tavan 3, olunca ayar okunup JSON'a çevrilir, beklenen çıktıda paralel tavan 3 görünür.
2. Verilen ayar dosyası yok, olunca okunan ayar yayılarak kopyalanır, beklenen kopyada paralel tavan 5, proje boş ve otomatik koşu kapalı.

## Story'ler

- [ ] 376. ayarOku düz nesne döner: paralelTavan görünür alan
  - Kabul: Verilen ayar dosyasında paralel tavan 3, olunca ayar okunup JSON'a çevrilir, beklenen çıktıda paralel tavan 3 görünür; Verilen ayar dosyası yok, olunca okunan ayar yayılarak kopyalanır, beklenen kopyada paralel tavan 5, proje boş ve otomatik koşu kapalı.
  - Ne: `uygulama/ayar.mjs:7-32`: `ayarSonuc` yardımcısı ve yorumu silinir; `ayarOku` iki dalda da düz nesne `{ proje, otomatikKosu, paralelTavan }` döner (`tavanDeger` kalır). `ayarYaz` değişmez. Var olan `test/paralel-tavan-ayar.test.mjs` ve `test/uygulama-otonom.test.mjs` yeşil kalmalı.
  - Kapı: `node test/ayar-duz-nesne.test.mjs`

## Hazır çözüm
```js
return { proje: typeof veri?.proje === 'string' && veri.proje ? veri.proje : null, otomatikKosu: veri?.otomatikKosu === true, paralelTavan: tavanDeger(veri?.paralelTavan) };
// catch: return { proje: null, otomatikKosu: false, paralelTavan: 5 };
```

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
- Kod: dosya 1, satır ~10, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: gereksiz `Object.defineProperty` yardımcısı silinir.
