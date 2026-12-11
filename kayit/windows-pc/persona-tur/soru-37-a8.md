Bağlam: Ücretsiz bir yapay zekâ modeli plan adımlarını yapar; adım, "kapı" denen kabuk komutları 0 ile çıkarsa bitmiş sayılır ve otomatik commit edilir. Kimse kodu elle okumayabilir.
Karar: aşağıdaki kapı, işi yapmadan (boş, taslak ya da yanlış dosyayla) geçilebilir mi, ya da doğru işi haksız yere reddedebilir mi? Kapıyı nasıl güçlendirirsin?
Seçenekleri "kapı güçlendirme önerisi" olarak yaz; "Tık/adım sayısı" yerine kapıya eklenecek satır sayısını yaz. İlk cümlede "boş/taslak dosyayla geçer mi: evet/hayır" de.

Adım: "BA/PM bakışı becerisi". İstenen: ~/.claude/skills/ba-pm-bakis/SKILL.md ve personalar.md dosyaları; içlerinde problem+hipotez, iş değeri, akış/kullanım kolaylığı, risk bölümleri; persona kartlarıyla seçenek üretme ve karşılaştırma tablosu; en fazla 3 soru kuralı.
Kapı: test -f ~/.claude/skills/ba-pm-bakis/SKILL.md && test -f personalar.md
