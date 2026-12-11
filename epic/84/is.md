# Story koşu bilgileri Epic ekranında görünsün

Kullanıcı bir story'yi "Koştur" ile başlattığında ne olduğunu Epic ekranından göremiyor. Örnek (Epic 77, story 354): koşu başladı, ön regresyonda iki test anlık kırmızı verdi (tek başına yeşil), koşu "regresyon_kirmizi" ile durdu; ekranda yalnız "Koştur" düğmesi kaldı, kullanıcı "yapıldığını görmüyorum" dedi. Bilgi yalnız `.mdk-log/durum/<no>.json`, `.mdk-log/isci-<no>.log` ve `.mdk-log/kosu/<no>.json` dosyalarında.

İstenen: her story kartında koşunun durumu ve geçmişi görünsün.
- Anlık aşama: sırada / ön regresyon / kapı yazılıyor / kod yazılıyor (model, deneme) / kapı koşuyor / birleştiriliyor; süre ve nabız.
- Sonuç ve nedeni okunur dille: geçti, başarısız (hangi kapı/test, son satırlar), ön koşul (ör. regresyon kırmızı: hangi testler), eskale, kota.
- Denemelerin geçmişi: model, süre, sonuç, token/maliyet; eskale ve kodcu devri.
- Sonraki adım önerisi: yeniden koştur, kodcu'ya devret, kapıyı düzelt.
- Tartışılacak: hangi ayrıntı kartta, hangisi açılır bölümde; anlık aşamalar için veri kaynağı (olay günlüğü mü, durum dosyası mı).

Kaynak: kullanıcı isteği (2026-12-11), tartışılacak.
