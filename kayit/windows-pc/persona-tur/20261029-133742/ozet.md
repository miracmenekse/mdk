# Persona turu

Alan: proje-gelistirme

Soru:
Ürün: tek kullanıcılı yerel bir web paneli; bir BA/PM, yapay zekâ modellerinin plan adımlarını yapıp yapmadığını izliyor. Her adım satırında şu an planda yazan yürütücü görünüyor (ör. "opencode"). Oysa gerçekte iş çoğu zaman başka biri tarafından bitiriliyor: örneğin bir adımda ücretsiz model 6 kez kapıyı geçemedi, sonra ücretli yedek ajan (kodcu) bitirdi; bir başkasında 3 başarısız denemeden sonra yedek bitirdi.
Karar: adım satırı neyi göstersin ve başarısız denemeler (sayısı, hangi modeller) nerede görünsün?
Kısıtlar: satır tek bakışta okunmalı; veri tek bir JSONL dosyasında (adım, yürütücü, model, deneme, geçti, süre, token); satırın altında açılır bir ayrıntı bölümü zaten var.

- Dikkati dağınık kullanıcı · opencode-go/gpt-6-luna · gecersiz · 0 token
- Bakımı yapacak geliştirici · opencode-go/gpt-6-luna · gecersiz · 0 token
- Denetçi / güvenlik · opencode-go/gpt-6-luna · gecersiz · 0 token
