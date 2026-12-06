# arayüzü tamamiyle https://github.com/shoelace-style/webawesome bu componentleri kullanarak yapacağız, akıcı bir UI-kullanıcı deneyimi olacak.

Kaynak: yapılacaklar #16 (panelden). İlk açılışta Epic 66 numarasını aldı; o numara başka bir oturumda "Uygulama ekranında üç küçük kusur" Epic'ine geçtiği için bu iş ayrı Epic olarak yeniden açıldı.

## Hazır çözüm
- **Aranan:** masaüstü uygulamasının bütün denetimlerini (düğme, giriş, metin alanı, açılır liste, katlanır bölüm, rozet, kart, iskelet, uyarı) hazır, temalı ve erişilebilir bileşenlerle değiştirmek; açık/koyu tema ve yumuşak geçişler.
- **Bulunan:**
  - Web Awesome 3.15.0 (`@awesome.me/webawesome`, MIT, Shoelace'in devamı). `dist-cdn/` kendi başına `file://` altında çalışır. Yükleyici (`webawesome.loader.js`) sayfadaki `wa-*` öğelerini görünce bileşenleri kendiliğinden yükler. `wa-dark`/`wa-light` sınıfları ve `--wa-*` jetonları temayı verir.
  - Geçiş için Chromium'un yerleşik View Transitions API'si yeterli, ek kütüphane gerekmez.
  - Titremesiz yenileme için morphdom gibi bir kütüphane yerine 10 satırlık "aynıysa yazma" yardımcısı yeter, çünkü bölmeler zaten saf HTML üreticilerinden geliyor.
- **Neden tek başına yetmez:**
  - Ekranların HTML üreticileri ve testleri yerel etiketlere bağlı. Bileşenler hazır, ama işaretlemenin taşınması, değerlerin okunması (`wa-input.value`), yükleme durumları ve test seçicilerinin gevşetilmesi bize özgü.
  - Varsayılan simge kütüphanesi CDN'e çıktığı için yalnız `system` simgeleri kullanılır.
