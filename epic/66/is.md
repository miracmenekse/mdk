# Uygulama ekranında üç küçük kusur (Epic 65 sonrası)

1. Pano "Çalışan koşular" kartı biten story'yi çalışıyor gibi gösteriyor. Neden: `panoVerisi` (`uygulama/ekran/pano.mjs:35-42`) `durum.json` anlık görüntüsünü durumuna bakmadan koşu sayıyor; `gecti`, `eskale`, `saglayici` gibi bitmiş durumlar da listeleniyor.
2. Sol bölmede Pano iki kez var: menüdeki "Pano" ve ayrıca "← Pano" düğmesi (`uygulama/ekran/ekran.mjs:86`).
3. Bütün story'leri biten Epic, uygulamanın Epic ekranında "Geliştirme" görünüyor. Neden: `epicListesi`/`epicAyrinti`/`epicVerisi` (`uygulama/ekran/epic.mjs`) ve Pano'nun onay bekleyenleri PLAN'daki `- Durum:` satırını olduğu gibi kullanıyor; `panel/plan.mjs` `epicDurum` kuralı ("bütün story'ler bitince tamamlandı") uygulanmıyor. `mdk-epic.mjs durum 65` doğru olarak "tamamlandi" diyor.

Yalın kip: kullanıcı işi doğrudan tarif etti; tartışma, etki krokisi yok. Ücretsiz modellerle koşulur.

## Hazır çözüm
- Aranan: üç kusur için var olan kural/işlev.
- Bulunan: `panel/plan.mjs` `epicDurum` tamamlanma kuralını zaten içeriyor; ama uygulama ekranları `panel/` altından içe aktarmaz (paketlenmiş uygulama). Kural iki satır, ekran modülünde yinelenir.
