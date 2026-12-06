# MDK'da bir ürün proje geliştirirken bilişsel yükün az olması, karmaşıklığın az olması gerekiyor.bunu gözetmek için geliştirme aşamasında bu kaygıları gözeten bir yapı kurmamız gerekiyor, bu konu üzerine personları tartıştır.



Kaynak: yapılacaklar #16 (panelden).

## Netleştirme (planlayıcı soruları, 2026-12-06)
- Kapsam: ikisi de. Ürünü kullanan kişinin bilişsel yükü (ekran, karar, yeni terim, durum sayısı) ve ürün kodunun karmaşıklığı (dosya/işlev büyüklüğü, yeni kavram, bağımlılık).
- Planlama aşamasında öngörü verilmeli: bu Epic ve story'ler ürüne ne kadar karmaşıklık ve bilişsel yük ekler.
- Durdurma yok, karar kullanıcıda. Kullanıcı bu bilgiye rağmen devam ederse iş bitince öngörü ile gerçekleşeni karşılaştıran rapor verilmeli.

## Hazır çözüm
- **Aranan:** planlama anında bir Epic'in ürüne katacağı kullanıcı yükü ve kod karmaşıklığının öngörüsü, iş bitince öngörü ile gerçekleşenin karşılaştırılması. Ek model turu, yeni komut ve bağımlılık olmamalı; her ürün projesinde çalışmalı.
- **Bulunan:**
  - Depoda `boyutDenetle` (`mdk-denetim.mjs:85`) ve `metrikler.jsonl`'deki `eklenen`/`silinen`/`dosya` alanları var. Bunlar story düzeyinde, yalnız kodda, yalnız iş bittikten sonra ve yalnız uyarı olarak çalışıyor.
  - `mdk-plan-onay.mjs` `hazirCozumBolumu` ve `mdk-epic.mjs` `hazirCozumYaz` plandaki bir bölümü okuyup `is.md`'ye taşıma kalıbını hazır veriyor.
  - Story commit'leri `adım N: …` konusuyla ayırt edilebiliyor (`mdk-incele.mjs:32`).
  - Dış karmaşıklık ölçerler (kod metrikleri araçları) bağımlılık getirir (proje kuralına aykırı) ve yalnız kodu ölçer.
- **Neden tek başına yetmez:** Hiçbiri kullanıcı yükünü ve planlama anındaki öngörüyü tutmuyor, Epic düzeyinde "öngörü → gerçek" karşılaştırması yapmıyor. Var olan parçalar (bölüm okuma kalıbı, story commit'leri, numstat) yeniden kullanılır. Yalnız seviye hesabı ve rapor bize özgü.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 2 · kod ~330 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 2, durum 0 (terimler: "Sadelik öngörüsü", "Sadelik raporu")
- Kod: dosya 6, satır ~330, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: gerekmez (seviye orta: kullanıcı tarafı düşük, kod tarafı 300 satırı az aştığı için orta)

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod orta · dosya 6→7, satır ~330→323, yeni dosya 1→1, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 2, durum 0 (terimler: "Sadelik öngörüsü", "Sadelik raporu")
