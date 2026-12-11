# Persona turu

Alan: proje-gelistirme

Soru:
Ürün: tek kullanıcılı yerel bir web paneli; bir BA/PM, yapay zekâ modellerinin plan adımlarını yapıp yapmadığını izliyor. Her adım satırında şu an planda yazan yürütücü görünüyor (ör. "opencode"). Oysa gerçekte iş çoğu zaman başka biri tarafından bitiriliyor: örneğin bir adımda ücretsiz model 6 kez kapıyı geçemedi, sonra ücretli yedek ajan (kodcu) bitirdi; bir başkasında 3 başarısız denemeden sonra yedek bitirdi.
Karar: adım satırı neyi göstersin ve başarısız denemeler (sayısı, hangi modeller) nerede görünsün?
Kısıtlar: satır tek bakışta okunmalı; veri tek bir JSONL dosyasında (adım, yürütücü, model, deneme, geçti, süre, token); satırın altında açılır bir ayrıntı bölümü zaten var.

- Dikkati dağınık kullanıcı · opencode/glm-5.3-flash-free · sure · 0 token
- Bakımı yapacak geliştirici · opencode/beam-free · gecerli · 17699 token
- Denetçi / güvenlik · opencode/beam-free · gecerli · 17657 token

## Bakımı yapacak geliştirici

Seçenek A — Sadece son yürütücü, denemeler ayrıntıda: Satırda yalnız son bitiren (ör. kodcu) görünür; ayrıntı bölümünde JSONL'den sayı ve modeller toplanır. Tık/adım sayısı: 1. Kullanıcıya değer: satır tek kelime kalır, mevcut ayrıntı yeniden kullanılır. Risk: başarısız modeller satırda görünmez, BA/PM her satırı açmak zorunda kalır; maliyet için tanı değeri feda edilir.

Seçenek B — Kompakt "yedek" etiketi: Plan yürütücüsü ile son bitiren farklıysa satırda "kodcu (yedek)" yazılır, deneme sayısı ayrıntıda. Tık/adım sayısı: 1. Kullanıcıya değer: yedek kullanıldığı tek bakışta belli olur. Risk: hangi modellerin kaç kez başarısız olduğu gizlenir; ucuz ama tanı için yetersiz.

## Denetçi / güvenlik

Seçenek A — Gerçek bitiren görünür: adım satırında son başarılı yürütücü/model ve deneme sayısı ("3. deneme") göster; tüm başarısız denemeler yalnız açılır ayrıntıda listelensin. Tık/adım sayısı: 1. Kullanıcıya değer: kimin bitirdiğini tek bakışta görür. Risk: satırda ek alan sürtünme ve okuma yükü ekler.

Seçenek B — Plan yürütücüsü korunur: satırda planda yazan yürütücü kalır, gerçekleşen yürütücü ve denemeler yalnız açılır ayrıntıda gösterilir; satırda yalnız durum ve süre. Tık/adım sayısı: 2. Kullanıcıya değer: plan ile gerçek ayrımı izler. Risk: satır yanıltıcı kalabilir ve denetim izi için ek tık gerekir.
