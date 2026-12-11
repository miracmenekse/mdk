# Bakımı yapacak geliştirici

Model: opencode/inkling-2-small-free
Token: 279362
Durum: gecerli

Seçenek A — Ayrı Onay kartı: `etki` kayıtlarında `!bitti && !onay` zaten sayılabilir; `figma` yalnız düğme metnini değiştirir. Kart, Akış’ın sorun rozetiyle “dikkat” ile “karar bekliyor”u karıştırmadığı için anlaşılırdır; ancak beş kartlık sekme satırına semantik sekme olmayan altıncı düğme ekler, dar ekranda taşma/sıralama/erişilebilirlik testi gerekir. Tık/adım sayısı: 2 (kart → Akış → ilgili adım). Kullanıcıya değer: karar bekleyen iş kolay görülür. Risk: kullanıcı değerini korumasına rağmen maliyeti artırır, yine de tek tıkta karara götürmez.

Seçenek B — Koşullu tek satır şerit: Sayı > 0’da sayfanın üstüne “N adım karar bekliyor” göster; tık ilk bekleyen adımı Akış’ta/detay çekmecesinde açar, 0’da hiç çizme. Akış rozetine göre daha az anlam çakışması, ayrı Onay sekmesine göre daha ucuz ve ve bakım maliyeti düşük. Tık/adım sayısı: 1. Kullanıcıya değer: kararı beklemek gerektiğini ve hedefini aynı anda gösterir. Risk: kullanıcı değerini maliyete kurban edip yalnız bildirim yapıp doğrudan ilgili adımı açmamak; bu hâlde değer kaybolur.
