# Verim raporu: geçen kapı başına maliyet boş çıkıyor

## Sorun
`node mdk-maliyet.mjs --verim` (Epic 101 story 387), "kapı başına" sütununu yalnız `okunan_dosya > 0` olan geçmiş kapılar için hesaplıyor (`mdk-maliyet.mjs:408-421`).
- Eski satırlarda `okunan_dosya` alanı yok. Bu yüzden "önce" grubunda sütun `-` çıkıyor; önce/sonra karşılaştırması yapılamıyor.
- Dosya okumadan yazılan kapılar da haksız yere dışarıda kalıyor.
- Hiç geçmemiş kapıların denemeleri tamamen yok sayılıyor. Oysa ölçüt "başarısız denemeler dahil geçen kapı başına maliyet".

## İstenen
Kapı başına maliyet = gruptaki bütün kapı denemelerinin maliyeti (hiç geçmeyen kapılar dahil) / gruptaki geçen kapı sayısı. `okunan_dosya` koşulu kalkar.

## Hazır çözüm
- Aranan: verim hesabında düzeltilecek yer. Bulunan: `verimRaporu` (`mdk-maliyet.mjs:381-451`); story başına hesabı aynı dosyada ve doğru. Neden yetmedi: kapı döngüsündeki koşul yanlış; yalnız bu blok değişir.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~10 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 1, satır ~10, yeni dosya 1, yeni bağımlılık 0

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 1→1, satır ~10→6, yeni dosya 1→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0
