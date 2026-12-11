# Persona turu

Alan: proje-gelistirme

Soru:
Bağlam: Ücretsiz bir yapay zekâ modeli plan adımlarını yapar; adım, "kapı" denen kabuk komutları 0 ile çıkarsa bitmiş sayılır ve otomatik commit edilir. Kimse kodu elle okumayabilir.
Karar: aşağıdaki kapı, işi yapmadan (boş, taslak ya da yanlış dosyayla) geçilebilir mi, ya da doğru işi haksız yere reddedebilir mi? Kapıyı nasıl güçlendirirsin?
Seçenekleri "kapı güçlendirme önerisi" olarak yaz; "Tık/adım sayısı" yerine kapıya eklenecek satır sayısını yaz. İlk cümlede "boş/taslak dosyayla geçer mi: evet/hayır" de.

Adım: "BA/PM bakışı becerisi". İstenen: ~/.claude/skills/ba-pm-bakis/SKILL.md ve personalar.md dosyaları; içlerinde problem+hipotez, iş değeri, akış/kullanım kolaylığı, risk bölümleri; persona kartlarıyla seçenek üretme ve karşılaştırma tablosu; en fazla 3 soru kuralı.
Kapı: test -f ~/.claude/skills/ba-pm-bakis/SKILL.md && test -f personalar.md

- Kapıyı kandıran yürütücü · opencode/beam-free · gecerli · 18379 token

## Kapıyı kandıran yürütücü

Seçenek A — İçerik denetimi: Boş/taslak dosyayla geçer mi: evet. Kapı yalnızca dosya varlığını ölçer; içi boş ya da şablon dosya da geçer. Zorunlu başlıklar ve en fazla 3 soru kuralı grep ile denetlenir. Kapıya eklenecek satır sayısı: 4. Kullanıcıya değer: içerik varlığı doğrulanır. Risk: başlık adlandırması farklı yazılmış meşru içerik reddedilebilir.

Seçenek B — Yapısal şema denetimi: Boş/taslak dosyayla geçer mi: evet. Dosyalar var olsa da persona kartları ve karşılaştırma tablosu eksik kalabilir. Yapısal işaretler (Seçenek A —, tablo satırı) grep ile denetlenir. Kapıya eklenecek satır sayısı: 3. Kullanıcıya değer: biçim uyumu sağlanır. Risk: aşırı katı şema meşru farklı biçimleri reddedebilir.
