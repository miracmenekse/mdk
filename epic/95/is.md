ayarOku paralelTavan alanını görünmez (sayılamaz) alan olarak döndürüyor; düz nesneye çevrilsin.

Epic 94 / story 374'ün 2. denemesinde model, eski `uygulama-otonom` testindeki tam `deepEqual(ayarOku…)` sınamasını geçmek için `uygulama/ayar.mjs`'e `ayarSonuc` yardımcısını ekledi: `paralelTavan` `Object.defineProperty` ile sayılamaz alan. Sonuç: `ayarOku()` sonucu yayıldığında (`{...ayar}`) ya da JSON'a çevrildiğinde `paralelTavan` kayboluyor. Test artık alan bazında karşılaştırıyor (`110e8a5`), hileye gerek yok.

İstenen: `ayarSonuc` kaldırılır, `ayarOku` düz nesne `{ proje, otomatikKosu, paralelTavan }` döner; davranış (geçersiz → 5, yazımda korunur) aynı kalır.

## Hazır çözüm
```js
return { proje: typeof veri?.proje === 'string' && veri.proje ? veri.proje : null, otomatikKosu: veri?.otomatikKosu === true, paralelTavan: tavanDeger(veri?.paralelTavan) };
// catch: return { proje: null, otomatikKosu: false, paralelTavan: 5 };
```

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~10 satır, +0 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
- Kod: dosya 1, satır ~10, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: gereksiz `Object.defineProperty` yardımcısı silinir.

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 1→1, satır ~10→18, yeni dosya 0→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
