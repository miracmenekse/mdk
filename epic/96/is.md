Modeller tükenince (çıkış 2) en iyi denemenin yaması çalışma kopyasında staged kalıyor.

Story 363 (`56b448a`, "en iyi noktadan devam") her başarısız denemeden sonra en iyi yamayı yeniden uyguluyor (`mdk-adim.mjs:529-531`); son denemeden sonra da. Sonuç: çıkış 2'de ağaç kirli kalır. Ana kopyada sonraki koşu çıkış 4 (kirli ağaç) alır; worktree'de zararsız. `test/mdk-adim.test.mjs` `regresyon_sonra` vakası ("geçmiş sayılmaz, ağaç temiz") 363'ten beri kırmızı; tam `hepsi.mjs` bu yüzden kırmızı ve push durdu (Epic 94 sonunda bulundu).

İstenen: tüm modeller tükenip koşu bittiğinde çalışma kopyası temiz kalsın; denemeler arası "üzerinden devam" davranışı korunsun.

## Hazır çözüm
```js
// mdk-adim.mjs, çıkış 2 / 6 yollarından önce
sifirla(); // en iyi denemenin yaması yalnız sonraki deneme içindi; koşu bitti, ağacı temiz bırak
```
Story bitince `node test/mdk-adim.test.mjs regresyon_sonra` ve tam `node test/hepsi.mjs` yeşil olmalı; sonra push.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~6 satır, +0 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
- Kod: dosya 1, satır ~6, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: yok; hata düzeltmesi.

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 1→1, satır ~6→4, yeni dosya 0→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
- Büyüyen dosya: mdk-adim.mjs
