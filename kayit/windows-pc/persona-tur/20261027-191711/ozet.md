# Persona turu

Alan: proje-gelistirme

Soru:
Bağlam: Ücretsiz bir yapay zekâ modeli plan adımlarını yapar; adım, "kapı" denen kabuk komutları 0 ile çıkarsa bitmiş sayılır ve otomatik commit edilir. Kimse kodu elle okumayabilir.
Karar: aşağıdaki kapı, işi yapmadan (boş, taslak ya da yanlış dosyayla) geçilebilir mi, ya da doğru işi haksız yere reddedebilir mi? Kapıyı nasıl güçlendirirsin?
Seçenekleri "kapı güçlendirme önerisi" olarak yaz; "Tık/adım sayısı" yerine kapıya eklenecek satır sayısını yaz. İlk cümlede "boş/taslak dosyayla geçer mi: evet/hayır" de.

Adım: "Personaları güncelle". İstenen: personalar.md'ye sabit bir "Çıktı biçimi" bölümü (her personanın yanıt kalıbı) ve "diğer personaların önermeyeceği en az bir seçenek" şartı eklenmesi; ayrıca beceri dosyası ve proje belgelerinin güncellenmesi.
Kapı: grep -q 'Çıktı biçimi' personalar.md && grep -q 'önermeyeceği' personalar.md

- Kapıyı kandıran yürütücü · opencode/beam-free · gecerli · 141180 token

## Kapıyı kandıran yürütücü

Seçenek A — Temel güçlendirme: boş/taslak dosyayla geçer mi: hayır. Mevcut iki grep'e dosya dolu kontrolü, kesin başlık satırları, beceri ve proje belgelerinde `personalar` geçişi ve `node persona-denetle.mjs` sıfır çıkışı eklenir. Kapıya eklenecek satır sayısı: 4. Kullanıcıya değer: boş ve yapı bozuk güncellemeyi yakalar. Risk: başlık ifadesi biraz farklı yazılmış meşru güncellemeyi reddedebilir.
Seçenek B — Tam kanıt: boş/taslak dosyayla geçer mi: hayır. Çıktı şablonunun tam satırı, ayırt edicilik cümlesi, beceri dosyasındaki ve proje belgelerindeki aynı ifadeler ve denetleyici sıfır çıkışı tek zincirde zorunlu kılınır. Kapıya eklenecek satır sayısı: 7. Kullanıcıya değer: tüm istenen artefaktların gerçekten güncellenmesini kanıtlar. Risk: ifade eşleşmesine aşırı bağlanıp geçerli ama farklı Türkçe/Markdown biçimini haksız reddedebilir.
