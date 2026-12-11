# Persona turu

Alan: proje-gelistirme

Soru:
Ürün: tek kullanıcılı yerel bir web paneli; bir BA/PM, yapay zekâ modellerinin plan adımlarını yapıp yapmadığını izliyor. Her adım satırında şu an planda yazan yürütücü görünüyor (ör. "opencode"). Oysa gerçekte iş çoğu zaman başka biri tarafından bitiriliyor: örneğin bir adımda ücretsiz model 6 kez kapıyı geçemedi, sonra ücretli yedek ajan (kodcu) bitirdi; bir başkasında 3 başarısız denemeden sonra yedek bitirdi.
Karar: adım satırı neyi göstersin ve başarısız denemeler (sayısı, hangi modeller) nerede görünsün?
Kısıtlar: satır tek bakışta okunmalı; veri tek bir JSONL dosyasında (adım, yürütücü, model, deneme, geçti, süre, token); satırın altında açılır bir ayrıntı bölümü zaten var.

- Dikkati dağınık kullanıcı · opencode-go/gpt-6-luna · gecerli · 9051 token
- Bakımı yapacak geliştirici · opencode-go/gpt-6-luna · gecerli · 8879 token
- Denetçi / güvenlik · opencode-go/gpt-6-luna · gecerli · 9232 token

## Dikkati dağınık kullanıcı

Seçenek A — Sonucu öne çıkar: Satırda adımı gerçekten bitiren ajan ve “6 başarısız denemeden sonra tamamlandı” gibi kısa bir özet gösterilir. Plandaki yürütücü yerine gerçek tamamlayan görünür. Denemelerin model ve sonuç ayrıntıları açılır bölümde kalır. Tık/adım sayısı: 1. Kullanıcıya değer: İlk bakışta işi kimin bitirdiğini ve sorun yaşanıp yaşanmadığını anlar. Risk: Uzman kullanıcının model ve deneme ayrıntısı ihtiyacı açılır bölüme gömülür.

Seçenek B — Sorunu sadeleştir: Satırda “Yedek ajan tamamladı” rozeti ve başarısız deneme sayısı gösterilir; ajan adı ayrıntı bölümünde kalır. Denemelerde kullanılan modeller ve sonuçları açılır bölümde listelenir. Hiç başarısız deneme yoksa rozet gösterilmez. Tık/adım sayısı: 1. Kullanıcıya değer: Dikkati dağınık kullanıcıya yalnızca dikkat gerektiren durumu belirgin biçimde gösterir. Risk: Uzman kullanıcı gerçek tamamlayanın adını satırda hemen göremez.

## Bakımı yapacak geliştirici

Seçenek A — Son başarılı yürütücü: Satırda adımı bitiren son başarılı denemenin yürütücüsü ve başarısız deneme sayısı gösterilir. Bu özet JSONL kayıtlarından türetilir; model bazında başarısızlıklar mevcut açılır ayrıntıda listelenir. Böylece yeni veri yapısı veya kayıt mantığı eklemeden doğru sonuç gösterilir. Tık/adım sayısı: 1 (başarısız modelleri görmek için). Kullanıcıya değer: Adımı gerçekte kimin bitirdiğini ve kaç denemenin başarısız olduğunu tek bakışta görür. Risk: Kullanıcı değerini maliyet ve basitliğe kurban edip deneme nedenlerini satırda göstermemek, arızaları fark etmeyi zorlaştırabilir.

## Denetçi / güvenlik

Seçenek A — Fiilî tamamlayanı göster: Satırda planlanan yürütücü → işi bitiren yürütücü ve başarısız deneme sayısı görünsün. Açılır ayrıntıda her denemeyi model, geçti/kaldı, süre ve token bilgileriyle sıralı göster; JSONL kayıtlarını eklemeli tut. Böylece sonuç tek bakışta, denetim izi ayrıntıda kalır. Tık/adım sayısı: 1 (ayrıntıyı açmak için). Kullanıcıya değer: Planlananla fiilî yürütücüyü ve başarısızlık sayısını hemen ayırt eder. Risk: Ayrıntılı kayıt ve görünür deneme sayısı, akışa gereksiz denetim sürtünmesi ekleyebilir.
