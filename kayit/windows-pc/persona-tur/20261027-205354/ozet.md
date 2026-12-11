# Persona turu

Alan: arastirma

Soru:
Bağlam: tek kullanıcılı yerel bir web paneli; bir BA/PM, ücretsiz yapay zekâ modellerinin plan adımlarını yapıp yapmadığını izliyor (sekmeler: Akış, Modeller, Etki, Araştırma, Depo). Panel için GitHub'da benzer projeler araştırıldı; 8 birleşim önerisinden 6'sı yapıldı (telemetri, tasarruf kartı, model×adım matrisi, Claude tarafı, görsel dil/sekmeler, güven etiketli sayılar).
Açık kalan iki öneri:
1) Adım panosu (salt-okunur Kanban): Bekliyor > Çalışıyor > Kapıda > Bitti/Eskale sütunları, kartta gerçek işi yapan. Efor orta, değer 3/5. Not: gerçek işi yapanı gösterme ihtiyacı listede zaten karşılandı; liste sorunlu adımı otomatik açıyor, bitmiş bölümler katlı.
2) Isı haritası ve sparkline (elle SVG, kütüphanesiz): günlük token ısı haritası, model başına süre eğilimi. Efor küçük, değer 3/5. Risk: veri az olursa boş kalır.
Veri: plan 61 adım, 58'i bitti, açık 3. Metrik dosyasında 62 deneme satırı, 6 ayrı günde (günde 2-29 satır).
Karar: bu iki öneriden biri yapılsın mı, hangisi, yoksa araştırma burada kapatılıp efor başka işe mi verilsin?

- Karşıt görüş avukatı · opencode/beam-free · gecerli · 17727 token

## Karşıt görüş avukatı

Seçenek A — Araştırma burada kapatılsın: Her iki önerinin değeri 3/5 ve eforu orta/küçük; Kanban'daki "gerçek işi yapan" ihtiyacı zaten karşılandı, ısı haritası veri azken boş kalma riski taşıyor. 62 deneme satırı 6 günde kümelenmiş, trend çıkarma için yetersiz örneklem. Eforu açık 3 adıma ve veri kalitesine harcamak daha yüksek marjinal değer üretir. Tık/adım sayısı: 0. Kullanıcıya değer: mevcut sekmelerdeki bilgiyi bozmadan eforu asıl işe çevirir. Risk: azınlık görüşünü (yapmamak) olduğundan ağır gösterebilir; küçük bir görsel değer gerçekten kaçırılabilir.
