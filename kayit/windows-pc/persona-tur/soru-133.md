# Karar: Modeller sekmesinde "Kapı üretimi özeti" nasıl gösterilsin?

Bağlam: MDK'da her adımın kapı (test) dosyasını bir model yazar (`Görev kapi:` satırındaki modeller). Koşturucu her kapı üretim denemesini kaydeder; panel anlık görüntüsünde `kapiUretim` dizisi hazır: model başına `{model, deneme, kabul, sessiz, nedenler:{kapi_yesil|kapi_sozdizimi|kapi_eksik|kapi_kapsam: sayı}, ortSure}`. Kabul = sözdizimi temiz, kod yazılmadan kırmızı, yalnız istenen dosya. Sessiz = kota/yanıt yok (denemeye sayılmaz). Şu an bu veri panelde hiç çizilmiyor; yalnız `node karsilastir.mjs` metin olarak basıyor. Bugünkü gerçek veri: tek model (opencode/beam-free) 5/5 kabul, ort 85 sn.

Seçenekler:
A) Modeller sekmesinde "Görev modelleri"nin hemen altında ayrı küçük tablo: model, deneme, kabul (x/y · %), ret nedenleri (Türkçe etiket ×sayı), kota sessizliği, ort. sn; az örnekte (deneme < 5) "az örnek" rozeti; "kabul % kod başarısı değildir" notu.
B) Mevcut "Modeller · ayrıntı" tablosuna kapı sütunları eklemek (tek tablo, ama kod başarısıyla yan yana).
C) Yalnız "Görev modelleri" tablosunda `kapi` satırının yanında küçük rozet (ör. "5/5 · 85 sn"), ayrıntı yok.

Soru: Hangisi `Görev kapi:` satırındaki model sırasını değiştirme kararını en iyi besler, en az kafa karıştırır?
