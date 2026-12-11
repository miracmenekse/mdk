# Persona turu

Alan: proje-gelistirme

Soru:
# Karar: Modeller sekmesinde "Kapı üretimi özeti" nasıl gösterilsin?

Bağlam: MDK'da her adımın kapı (test) dosyasını bir model yazar (`Görev kapi:` satırındaki modeller). Koşturucu her kapı üretim denemesini kaydeder; panel anlık görüntüsünde `kapiUretim` dizisi hazır: model başına `{model, deneme, kabul, sessiz, nedenler:{kapi_yesil|kapi_sozdizimi|kapi_eksik|kapi_kapsam: sayı}, ortSure}`. Kabul = sözdizimi temiz, kod yazılmadan kırmızı, yalnız istenen dosya. Sessiz = kota/yanıt yok (denemeye sayılmaz). Şu an bu veri panelde hiç çizilmiyor; yalnız `node karsilastir.mjs` metin olarak basıyor. Bugünkü gerçek veri: tek model (opencode/beam-free) 5/5 kabul, ort 85 sn.

Seçenekler:
A) Modeller sekmesinde "Görev modelleri"nin hemen altında ayrı küçük tablo: model, deneme, kabul (x/y · %), ret nedenleri (Türkçe etiket ×sayı), kota sessizliği, ort. sn; az örnekte (deneme < 5) "az örnek" rozeti; "kabul % kod başarısı değildir" notu.
B) Mevcut "Modeller · ayrıntı" tablosuna kapı sütunları eklemek (tek tablo, ama kod başarısıyla yan yana).
C) Yalnız "Görev modelleri" tablosunda `kapi` satırının yanında küçük rozet (ör. "5/5 · 85 sn"), ayrıntı yok.

Soru: Hangisi `Görev kapi:` satırındaki model sırasını değiştirme kararını en iyi besler, en az kafa karıştırır?

- Minimalist ürün tasarımcısı · opencode/inkling-2-small-free · gecerli · 75042 token
- Bakımı yapacak geliştirici · opencode/mimo-v2.6-flash-free · gecerli · 16586 token
- Dikkati dağınık kullanıcı · opencode/inkling-2-small-free · gecerli · 98260 token

## Minimalist ürün tasarımcısı

**Seçenek A — "Karar satırında rozet" (C yalını):** `Görev kapi:` satırındaki modelin yanına yalnız `5/5 · 85 sn`, deneme < 5 ise küçük "az örnek" rozeti; ret nedenleri ve kota sessizliği panele yansımaz, o ayrıntı `karsilastir.mjs`'te kalır. Tık/adım sayısı: 0 ek — karar tam bakılan yerde tek bakışta. Kullanıcıya değer: sıra değiştirme kararı ayrıntı tablosuna gitmeden, en az gürültüyle verilir. Risk: ret nedeni dağılımı hiç görünmez; kötüleşen bir modelde körlemesine sıralama yaparsın — benim körlüğüm gereği gerekli ayrıntıyı kesebilirim.

**Seçenek B — "Rozet + tek satırlık açılır":** Rozet aynen; tıklayınca satırın altında tek metin satırı ("2 ret: kapi_yesil değil · 1 sessiz"). Tık/adım sayısı: 1 tık. Kullanıcıya değer: karar anında özet, gerektiğinde gerekçe; ayrı tablo/sütun yok. Risk: kimse açmazsa detay fiilen yok sayılır; yine de B'de A'nın ayrıntı kaybı azalır.

**Yanıt:** C (uygulanacaksa B'ye genişletilebilir) — tek model varken A/B/C verisinin tümü "az örnek"; B-seçeneği (`Modeller · ayrıntı`ya sütun) kod başarısıyla kapı üretimini yan yana koyup yanlış karşılaştırma kışkırtır, A-seçeneği (ayrı küçük tablo) tek model için erken ağırlık. Bugün 5/5 · 85 sn'lik veriye en küçük yeter çözüm C; veri büyürse B'ye aç.

## Bakımı yapacak geliştirici

Seçenek C — rozet: `Görev modelleri` tablosunda `kapi` hücresine `5/5 · 85 sn` yaz; ayrıntı çizme, kod başarısıyla yan yana koyma. Sıra kararını beslemek için kabul oranı tek bakışta yeter. Az örnek (`deneme < 5`) rozetini de aynı hücreye sığdır. Tık/adım sayısı: 0 (okuma). Kullanıcıya değer: Sıra değiştirmeye değip değmediğini ayırt edersin. Risk: Körlüğüm — kullanıcı değerini maliyete kurban ederim; ret nedeni dağılımını atlayınca “neden kabul olmuyor” sorusu cevapsız kalır.

Seçenek A — küçük tablo: C’nin verisini ayrı 6 sütunlu tablo olarak çiz; `kabul %` ile kod başarısını aynı satıra asla koyma. Tık/adım sayısı: 0 (okuma). Kullanıcıya değer: Sıra değiştirmeden önce ret nedenlerini görürsün. Risk: Körlüğüm — ayrıntı talebiyle en ucuz yolu (rozet) geçersin; çiziği bakımını abartırım.

## Dikkati dağınık kullanıcı

**Seçenek A — Ayrı tablo + "az örnek" uyarısı (önerim):** "Görev modelleri"nin hemen altında ayrı küçük tablo; 10 saniyede "kapı işinde hangi model önde" okunur ve kod başarısıyla yan yana gelmediği için kafa karıştırmaz. Deneme < 5'te "az örnek — sırayı henüz değiştirme" satırı, boş veride "kapı üretimi henüz yok" mesajı, kota sessizliğinde "denemeye sayılmaz" etiketi ve "kabul % kod başarısı değildir" notu ilk bakışta ne yapılacağını anlatır. Tık/adım sayısı: 0 (görünür). Kullanıcıya değer: Bakışta karar netleşir — bekle ya da değiştir. Risk: Uzman kullanıcının tek tabloda hızlı kıyas ihtiyacı karşılanmaz; ret nedenleri ile kod başarısı arasında göz kaydırır — "kapi" Türkçe etiketi + not bunu azaltır ama yok etmez.

**Seçenek C — Rozet + dokun-aç ayrıntı:** kapi satırının yanında "5/5 · 85 sn" rozeti; dokununca nedenler açılır. Tık/adım sayısı: 0 (özet), 1 (ayrıntı). Kullanıcıya değer: Tablo şişmez; az veride bile anlamlı kalır. Risk: Ayrıntı gömülü kaldığı için uzman ret dökümüne her seferinde bir tık uzaktır; sıralama kararı için gerekli neden kırılımı 10 saniyelik bakışta görünmez, rozet metni mobilde taşar.

Cevap: **A** — sıralama kararı neden kırılımını gerektirir, C onu gömer; B iki farklı başarı tanımını yan yana koyar.
