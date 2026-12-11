# Persona turu

Alan: proje-gelistirme

Soru:
Panelde 'Şu an' kartında adımın bittiği saat gösteriliyor. Kart, adım geçtikten sonra da 'Şu an' başlığıyla kalıyor. Bu başlık değişmeli mi? En fazla 3 seçenek ver.

- Dikkati dağınık kullanıcı · opencode/deepseek-v4.1-flash-free · gecerli · 0 token

## Dikkati dağınık kullanıcı

Seçenek A — Tek eylem kuralı: Adım bitince "Şu an" kartı tamamen kaybolur, yerine yalnız sıradaki adımı ve tek "Başlat" düğmesini gösteren kart gelir; başlık hiçbir zaman geçmişi anlatmaz. Tık/adım sayısı: 0 (okuma) + 1 (Başlat). Kullanıcıya değer: 10 saniyelik bakışta "ne oldu, sırada ne var" tek seferde anlaşılır, boş durumda ne yapacağını düşünmez. Risk: uzman kullanıcı biten adımın saatini ve ayrıntısını görmek ister, bu tasarım onu gizleyip hızını düşürür.

Seçenek B — Başlığı "Son adım" yap: Kart kalır, sadece başlık "Şu an" yerine "Son adım" olur ve altında bitiş saati "14:32'de bitti" diye düz cümleyle yazılır. Tık/adım sayısı: 0. Kullanıcıya değer: Başlık yalan söylemez, geçen adımın ne zaman bittiği bir bakışta okunur. Risk: uzmanın beklediği ayrıntı ve geçmiş liste erişimi bu kartta yok, başka yere bakması gerekir.
