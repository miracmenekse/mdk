# Epic 103 — Verim raporu: geçen kapı başına maliyet boş çıkıyor

## Bağlam
`mdk-maliyet.mjs --verim` "kapı başına" sütununu yalnız `okunan_dosya > 0` olan geçmiş kapılar için hesaplıyor (`mdk-maliyet.mjs:408-421`). Eski satırlarda bu alan olmadığı için "önce" grubunda sütun boş, dolayısıyla önce/sonra karşılaştırması yapılamıyor. Hiç geçmemiş kapıların denemeleri de hesaba girmiyor. Doğru ölçüt: gruptaki bütün kapı denemelerinin maliyeti / gruptaki geçen kapı sayısı.

## Senaryolar
1. Verilen `okunan_dosya` alanı olmayan eski kapı satırları (biri 2 denemede geçen, biri 1 denemede geçen), olunca `--verim --json` çalışır, beklenen "önce" grubunda `kapiBasiMaliyet` = üç denemenin maliyet toplamı / 2.
2. Verilen `okunan_dosya: 0` ile geçen kapı, olunca rapor çalışır, beklenen bu kapı sayılır ve `kapiBasiMaliyet` null değildir.
3. Verilen hiç geçmeyen bir kapının denemeleri ve geçen bir kapı aynı grupta, olunca rapor çalışır, beklenen geçmeyen kapının maliyeti paya eklenir, paydaya eklenmez.

## Story'ler

- [ ] 388. Verim raporunda geçen kapı başına maliyet her kapıyı ve başarısız denemeleri sayar
  - Kabul: Verilen `okunan_dosya` alanı olmayan eski kapı satırları (adım 1: 0.01 ile başarısız + 0.02 ile geçen; adım 2: 0.03 ile geçen), olunca `node mdk-maliyet.mjs --verim --json` çalışır, beklenen "önce" grubunda `kapiBasiMaliyet` 0.03 olur; Verilen yeni alanlı grupta `okunan_dosya: 0` ile geçen tek kapı (0.004), olunca rapor çalışır, beklenen o grubun `kapiBasiMaliyet` 0.004 olur; Verilen aynı grupta hiç geçmeyen kapının iki denemesi (0.01 + 0.01) ve geçen bir kapı (0.02), olunca rapor çalışır, beklenen `kapiBasiMaliyet` 0.04 olur
  - Ne: `mdk-maliyet.mjs:408-421` `verimRaporu` içindeki kapı döngüsü: `okunan_dosya` koşulu kalkar. Pay, gruptaki bütün `tur: 'kapi'` satırlarının maliyet toplamıdır (hiç geçmeyen kapılar dahil). Payda, gruptaki en az bir `gecti: true` kapı satırı olan farklı `adim` sayısıdır. Payda 0 ise sonuç null kalır. Satır 409'daki yorum yeni tanıma göre güncellenir. Story başına hesap değişmez. Mevcut `test/maliyet-verim.test.mjs` değişmeden yeşil kalmalı (oradaki örneklerde her kapı geçiyor ve `okunan_dosya: 1`; sonuçları aynı kalır). Kapı testi, `test/maliyet-verim.test.mjs`'teki gibi geçici kök dizinde `metrikler.jsonl` yazıp `node <KOK>/mdk-maliyet.mjs --verim --json`'u koşar ya da `verimRaporu` dışa aktarılıyorsa onu kullanır.
  - Kapı: `node test/maliyet-verim-kapi.test.mjs` (Kabul senaryolarının hepsi denetlenir)

## Hazır çözüm
- Aranan: düzeltilecek hesap. Bulunan: `verimRaporu` (`mdk-maliyet.mjs:381-451`); story başına hesap aynı dosyada ve doğru. Neden yetmedi: kapı döngüsündeki koşul yanlış; yalnız bu blok değişir, yeni dosya ya da bağımlılık gerekmez.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 1, satır ~10, yeni dosya 1, yeni bağımlılık 0
