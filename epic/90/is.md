# Son başarısız denemeden sonra ağaç temiz kalsın

Epic 89'un 363. story'si başarısız her denemeden sonra en iyi yamayı çalışma kopyasına geri koyuyor. Bunu son denemeden sonra da yapıyor: ortada sonraki deneme yokken (çıkış 2, modeller ve eskale tükendi) ağaç kirli kalıyor. Tam `node test/hepsi.mjs` bu yüzden `mdk-adim.test.mjs regresyon_sonra` vakasında kırmızı ("geçmiş sayılmaz, ağaç temiz"). Story kapısındaki hızlı regresyon uzun koşturucu testlerini atladığı için 363 geçti.

Düzeltme: en iyi yama deneme bitince değil, yeni bir deneme başlarken uygulanır. Böylece son denemeden sonra hiçbir şey geri konmaz. Yama zaten `.mdk-log/deneme/` altında saklı (362), iş kaybolmaz.
