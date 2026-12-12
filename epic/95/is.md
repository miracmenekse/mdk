ayarOku paralelTavan alanını görünmez (sayılamaz) alan olarak döndürüyor; düz nesneye çevrilsin.

Epic 94 / story 374'ün 2. denemesinde model, eski `uygulama-otonom` testindeki tam `deepEqual(ayarOku…)` sınamasını geçmek için `uygulama/ayar.mjs`'e `ayarSonuc` yardımcısını ekledi: `paralelTavan` `Object.defineProperty` ile sayılamaz alan. Sonuç: `ayarOku()` sonucu yayıldığında (`{...ayar}`) ya da JSON'a çevrildiğinde `paralelTavan` kayboluyor. Test artık alan bazında karşılaştırıyor (`110e8a5`), hileye gerek yok.

İstenen: `ayarSonuc` kaldırılır, `ayarOku` düz nesne `{ proje, otomatikKosu, paralelTavan }` döner; davranış (geçersiz → 5, yazımda korunur) aynı kalır.
