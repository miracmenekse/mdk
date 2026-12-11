# Persona turu

Alan: arastirma

Soru:
Bağlam: tek kullanıcılı yerel bir web paneli; bir BA/PM, ücretsiz yapay zekâ modellerinin plan adımlarını yapıp yapmadığını izliyor (sekmeler: Akış, Modeller, Etki, Araştırma, Depo). Panel için GitHub'da benzer projeler araştırıldı; 8 birleşim önerisinden 6'sı yapıldı (telemetri, tasarruf kartı, model×adım matrisi, Claude tarafı, görsel dil/sekmeler, güven etiketli sayılar).
Açık kalan iki öneri:
1) Adım panosu (salt-okunur Kanban): Bekliyor > Çalışıyor > Kapıda > Bitti/Eskale sütunları, kartta gerçek işi yapan. Efor orta, değer 3/5. Not: gerçek işi yapanı gösterme ihtiyacı listede zaten karşılandı; liste sorunlu adımı otomatik açıyor, bitmiş bölümler katlı.
2) Isı haritası ve sparkline (elle SVG, kütüphanesiz): günlük token ısı haritası, model başına süre eğilimi. Efor küçük, değer 3/5. Risk: veri az olursa boş kalır.
Veri: plan 61 adım, 58'i bitti, açık 3. Metrik dosyasında 62 deneme satırı, 6 ayrı günde (günde 2-29 satır).
Karar: bu iki öneriden biri yapılsın mı, hangisi, yoksa araştırma burada kapatılıp efor başka işe mi verilsin?

- Uygulayıcı · opencode/beam-free · gecerli · 18855 token
- Karşıt görüş avukatı · opencode/deepseek-v4.1-flash-free · sessiz · 0 token
- Kapsam bekçisi · opencode/beam-free · gecerli · 19428 token

## Uygulayıcı

Seçenek A — Araştırma kapat, efor başka işe: İki öneri de yarın eyleme dönüştürülmüyor; Kanban salt-okunur ve mevcut liste zaten karşılıyor, ısı haritası veri az ve boş kalma riski taşıyor. Tık/adım sayısı: 0. Kullanıcıya değer: efor daha değerli bir işe gider. Risk: doğrudan işe yaramayan ama sonradan önem kazanan bilgiyi atma riski taşıyorum.

Seçenek B — Isı haritası/sparkline: küçük eforla model başına süre eğilimi gösterir, model seçimi kararını değiştirir. Tık/adım sayısı: 1. Kullanıcıya değer: model seçimi için kanıt. Risk: veri az olursa boş kalır ve doğrudan işe yaramayan ama sonradan önem kazanan bilgiyi atma riski taşıyorum.

## Kapsam bekçisi

Seçenek A — Araştırma kapat, efor başka işe: İki önerinin ikisi de düşük-orta değerli; Kanban'ın temel ihtiyacı (gerçek işi yapan) zaten karşılanmış. Altı birleşim yapıldı, araştırma doygunluğa ulaştı. Eforu daha yüksek değerli işe vermek makul. Tık/adım sayısı: 0. Kullanıcıya değer: araştırma döngüsü kapanır, zaman tasarrufu. Risk: kapsamı sürekli genişletme körlüğü yüzünden gerçekten faydalı bir görünüm atlanabilir.
Seçenek B — Isı haritası ve sparkline: Küçük eforla günlük token ve model süresi eğilimi görünür hale gelir. Veri 6 günde 62 satır olduğu için ısı haritası dolu görünür. Elle SVG kütüphanesiz uygulanabilir. Tık/adım sayısı: küçük (1 adım). Kullanıcıya değer: eğilim ve yoğunluk tek bakışta. Risk: veri az olursa boş kalır; ayrıca kapsam genişletme körlüğü ısı haritası sonrası sparkline ve başka grafikler isteyerek araştırmayı bitirilemez kılar.
