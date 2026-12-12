Modeller tükenince (çıkış 2) en iyi denemenin yaması çalışma kopyasında staged kalıyor.

Story 363 (`56b448a`, "en iyi noktadan devam") her başarısız denemeden sonra en iyi yamayı yeniden uyguluyor (`mdk-adim.mjs:529-531`); son denemeden sonra da. Sonuç: çıkış 2'de ağaç kirli kalır. Ana kopyada sonraki koşu çıkış 4 (kirli ağaç) alır; worktree'de zararsız. `test/mdk-adim.test.mjs` `regresyon_sonra` vakası ("geçmiş sayılmaz, ağaç temiz") 363'ten beri kırmızı; tam `hepsi.mjs` bu yüzden kırmızı ve push durdu (Epic 94 sonunda bulundu).

İstenen: tüm modeller tükenip koşu bittiğinde çalışma kopyası temiz kalsın; denemeler arası "üzerinden devam" davranışı korunsun.
