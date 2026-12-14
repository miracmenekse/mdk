# Epic sonu sadelik raporu commit edilmeden stage'de kalıyor

## Sorun
Bir Epic'in son story'si geçince motor (`mdk-motor.mjs` `epicSonuIsle`, ~satır 197-235) sadelik raporunu `epic/<no>/is.md`'ye yazar ve `git add` eder. Sahne kipinde (`sahne` doğru) commit'i çağırana bırakır. Paralel/işçi akışında bu dosya commit'e girmeden ana kopyada stage'de kalıyor.

## Etkisi
`mdk-isci.mjs` `anaKirliEngelVarMi` (~satır 100) ana kopyada stage'de herhangi bir değişiklik görünce birleştirmeyi durdurur (çıkış 10). Epic 101 ve Epic 103 bitince sıradaki story'lerin birleştirmesi bu yüzden iki kez durdu; rapor elle commit edildi.

## Beklenen
- Epic sonu raporu, onu üreten olayın commit'ine (ya da hemen ardından ayrı bir commit'e) girer; ana kopyada stage'de iş bırakılmaz.
- Ayrıca değerlendirilecek: `anaKirliEngelVarMi` yalnız birleşecek dalın dokunduğu yollarla çakışan stage'li değişikliklerde mi engellemeli (başka oturumun ilgisiz stage'li dosyası da aynı engeli yaratıyor).

## Kararlar
- 2026-12-14 18:44 · onay
- 2026-12-14 18:52 · onay
- 2026-12-14 18:53 · onay
