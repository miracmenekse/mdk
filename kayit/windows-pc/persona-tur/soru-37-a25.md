Bağlam: Ücretsiz bir yapay zekâ modeli plan adımlarını yapar; adım, "kapı" denen kabuk komutları 0 ile çıkarsa bitmiş sayılır ve otomatik commit edilir. Kimse kodu elle okumayabilir.
Karar: aşağıdaki kapı, işi yapmadan (boş, taslak ya da yanlış dosyayla) geçilebilir mi, ya da doğru işi haksız yere reddedebilir mi? Kapıyı nasıl güçlendirirsin?
Seçenekleri "kapı güçlendirme önerisi" olarak yaz; "Tık/adım sayısı" yerine kapıya eklenecek satır sayısını yaz. İlk cümlede "boş/taslak dosyayla geçer mi: evet/hayır" de.

Adım: "Personaları güncelle". İstenen: personalar.md'ye sabit bir "Çıktı biçimi" bölümü (her personanın yanıt kalıbı) ve "diğer personaların önermeyeceği en az bir seçenek" şartı eklenmesi; ayrıca beceri dosyası ve proje belgelerinin güncellenmesi.
Kapı: grep -q 'Çıktı biçimi' personalar.md && grep -q 'önermeyeceği' personalar.md
