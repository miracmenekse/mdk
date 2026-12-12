# Epic 96 — Modeller tükenince çalışma kopyası temiz kalsın

## Bağlam
Story 363'ten beri `mdk-adim` her başarısız denemeden sonra en iyi denemenin yamasını yeniden uyguluyor, son denemeden sonra da. Tüm modeller tükenince (çıkış 2) bu yama staged kalıyor; ana kopyada sonraki koşu kirli ağaç yüzünden çıkış 4 alıyor. `test/mdk-adim.test.mjs` içindeki `regresyon_sonra` vakası bu yüzden kırmızı, tam regresyon kırmızı ve push duruyor.

## Senaryolar
1. Verilen tek model ve tek deneme hakkı ve kapıyı geçip regresyonu bozan deneme, olunca modeller tükenir, beklenen çıkış 2, çalışma kopyası temiz ve adım işaretsiz.
2. Verilen iki deneme hakkı, ilki regresyonu bozar, ikincisi bozanı siler, olunca koşu sürer, beklenen ikinci deneme birincinin işi üzerinde başlar ve çıkış 0.

## Story'ler

- [ ] 377. mdk-adim: modeller tükenince en iyi denemenin yaması geri alınır, ağaç temiz kalır
  - Kabul: Verilen tek model ve tek deneme hakkı ve kapıyı geçip regresyonu bozan deneme, olunca modeller tükenir, beklenen çıkış 2, çalışma kopyası temiz ve adım işaretsiz; Verilen iki deneme hakkı, ilki regresyonu bozar, ikincisi bozanı siler, olunca koşu sürer, beklenen ikinci deneme birincinin işi üzerinde başlar ve çıkış 0.
  - Ne: `mdk-adim.mjs:557-571`: çıkış 6 (`SAGLAYICI`), bütçe çıkışı 2 (559) ve son çıkış 2 (569-571) öncesinde `sifirla()` çağrılır; böylece en iyi yama ağaçta kalmaz. `mdk-adim.mjs:529-531` (denemeler arası yama uygulama) değişmez. Kapı, `mdk-adim` testindeki sahte opencode kalıbını (STUB_DIR, MDK_OPENCODE, `hepsi.mjs` taklidi) kullanır; Kabul senaryolarının hepsi denetlenir.
  - Kapı: `node test/eskale-temiz.test.mjs`

## Hazır çözüm
```js
// mdk-adim.mjs, çıkış 2 / 6 yollarından önce
sifirla(); // en iyi denemenin yaması yalnız sonraki deneme içindi; koşu bitti, ağacı temiz bırak
```
Story bitince `node test/mdk-adim.test.mjs regresyon_sonra` ve tam `node test/hepsi.mjs` yeşil olmalı; sonra push.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
- Kod: dosya 1, satır ~6, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: yok; hata düzeltmesi.
