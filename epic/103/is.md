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
