# Persona turu

Alan: proje-gelistirme

Soru:
MDK panelinin üstünde özet kartları var: Depo (bekleyen commit), Akış (biten adım), Modeller (etkin model), Araştırma (not sayısı), Persona (takım üyesi). Kullanıcının panelden vereceği kararlar (etki taslağı onayı, Figma sonrası adım onayı) şu an yalnızca Akış sekmesinde, ilgili adımın detay çekmecesindeki Etki kartında görünüyor; kullanıcı karar bekleyen bir şey olduğunu fark etmeyebilir.

Öneri: özet kartlarına "Onay" kartı eklemek: değer = kararı bekleyen adım sayısı (etki taslağı olup onaylanmamış ve bitmemiş adımlar), alt metin "karar bekliyor", sayı > 0 ise kırmızı rozet; tıklanınca Akış sekmesi açılır.

Soru: Bu kart eklenmeli mi, yoksa farklı bir yol mu (ör. Akış kartına rozet, sayfa başında şerit) daha iyi? Kartın ne göstermesi gerektiğine ve neyin yanlış gidebileceğine dair görüşünü ver.

- Minimalist ürün tasarımcısı · opencode/inkling-2-small-free · gecerli · 134536 token
- Dikkati dağınık kullanıcı · opencode/mimo-v2.6-flash-free · gecerli · 17034 token
- Bakımı yapacak geliştirici · opencode/inkling-2-small-free · gecerli · 279362 token

## Minimalist ürün tasarımcısı

Seçenek A — Akış kartına rozet + alt metin değişimi: Yeni kart eklenmez; "Akış" sekme-kartının rozeti karar bekleyen adım sayısı olur (0'da gizli), beklerken alt metin "karar bekliyor"ya dönüşür, tıklanınca Akış açılır. Hiyerarşi sabit kalır, şerit 5 kartta şişmez, öğrenilecek yeni öğe yok. Tık sayısı: 2 (kart → adım → çekmecedeki Etki kartı). Kullanıcıya değer: tek bakışta karar beklendiği görülür, boşta hiçbir şey değişmez. Risk: rozet artık iki anlam taşır (sorunlu adım / karar) ve neye onay verildiği ayrıntısı kesilir; gerekli ayrıntı drawer'a itilir — "gerekli ayrıntıyı kesme" körlüğüm bu seçenekte de geçerli.

Seçenek B — Koşullu karar şeridi: Kalıcı öğe yok; yalnız bekleyen karar varken sayfa başında tek satır ("2 adım karar bekliyor →"), tıklayınca bekleyen ilk adımın çekmecesini doğrudan açar. 0'da hiç çizilmez, 6. kart asla doğmaz. Tık sayısı: 1. Kullanıcıya değer: karar anında en yüksek görünürlük, boşta sıfır gürültü. Risk: şerit yalnız sayı + link gösterir; Figma farkı, not gibi bağlam kesilir ve kullanıcı içeriği görmeden şeride güvenip onaylayabilir — yine gerekli ayrıntıyı kesen körlüğüm.

## Dikkati dağınık kullanıcı

Seçenek A — Onay kartı: Özet satırına beşinci kart koy: sayı, altında "karar bekliyor", >0 ise kırmızı rozet, boşken "bekleyen yok"; kart yalnız sayıyı değil bekleyen ilk adımdan bir kısa etiketi de göstersin, tıklayınca Akış + ilgili Etki çekmecesi açılsın. Doğru sayı için "onaylanmamış ve bitmemiş + etki taslağı olan" adım sayılır; "Figma:" satırı olmayan adımlar sayılmaz. Tık/adım sayısı: 2. Kullanıcıya değer: 10 saniyede "benden karar bekleniyor" der, adımı aramaz. Risk: Uzmanın hız körlüğü — sayaç panel dışından gelen ya da gecikmeli kararla eski kalır, uzman yanlış sayıyı doğru sayıp onay verir.

Seçenek B — Şerit + sekme noktası: Karar varken başlığın altında yalnız o an çıkan tek satırlık kırmızı şerit: "Adım 12 etki taslağı bekliyor → Aç", tık doğrudan çekmeceyi açar, ayrıca Akış sekmesine kalıcı nokta; özet satırına kart eklenmez. Tık/adım sayısı: 1. Kullanıcıya değer: Ne olduğunu ve ne yapacağını tek bakışta, tek tıkta bilir. Risk: Uzmanın ayrıntı körlüğü — şerit ilk kararı gösterir, bekleyen ikinci kararı toplu görmek için Akış'a girmek gerekir.

## Bakımı yapacak geliştirici

Seçenek A — Ayrı Onay kartı: `etki` kayıtlarında `!bitti && !onay` zaten sayılabilir; `figma` yalnız düğme metnini değiştirir. Kart, Akış’ın sorun rozetiyle “dikkat” ile “karar bekliyor”u karıştırmadığı için anlaşılırdır; ancak beş kartlık sekme satırına semantik sekme olmayan altıncı düğme ekler, dar ekranda taşma/sıralama/erişilebilirlik testi gerekir. Tık/adım sayısı: 2 (kart → Akış → ilgili adım). Kullanıcıya değer: karar bekleyen iş kolay görülür. Risk: kullanıcı değerini korumasına rağmen maliyeti artırır, yine de tek tıkta karara götürmez.

Seçenek B — Koşullu tek satır şerit: Sayı > 0’da sayfanın üstüne “N adım karar bekliyor” göster; tık ilk bekleyen adımı Akış’ta/detay çekmecesinde açar, 0’da hiç çizme. Akış rozetine göre daha az anlam çakışması, ayrı Onay sekmesine göre daha ucuz ve ve bakım maliyeti düşük. Tık/adım sayısı: 1. Kullanıcıya değer: kararı beklemek gerektiğini ve hedefini aynı anda gösterir. Risk: kullanıcı değerini maliyete kurban edip yalnız bildirim yapıp doğrudan ilgili adımı açmamak; bu hâlde değer kaybolur.
