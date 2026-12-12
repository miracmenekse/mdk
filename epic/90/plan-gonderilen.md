# Epic 90 — Son başarısız denemeden sonra ağaç temiz kalsın

## Bağlam
363 başarısız her denemeden sonra `sifirla()` ardından en iyi yamayı `yamaUygula` ile geri koyuyor (`mdk-adim.mjs` üç yer: geçici tekrar dalı, geçici sınır dalı, deneme sonu). Son denemeden sonra da koyduğu için çıkış 2'de ağaç kirli kalıyor; tam `node test/hepsi.mjs` `mdk-adim.test.mjs regresyon_sonra` vakasında kırmızı. `regresyon_sonra` testi 363 tasarımına göre güncellendi (ikinci deneme birincinin üzerinden başlar); yalnız "geçmiş sayılmaz, ağaç temiz" beklentisi kırmızı.

## Senaryolar
1. Tek deneme hakkı, model kapıyı geçip regresyonu bozuyor. Beklenen: çıkış 2, çalışma kopyası temiz, adım işaretsiz.
2. İki deneme hakkı, ilk deneme kapıyı geçip regresyonu bozuyor. Beklenen: ikinci deneme ilk denemenin hâlinden başlar ve istem önceki işin üzerinden devam etmeyi söyler.
3. İki model (her biri tek deneme): ilki kapıyı geçip regresyonu bozuyor, ikincisi ilk vakada kırmızı. Beklenen: ikinci model ilk modelin hâlinden başlar; koşu bitince (çıkış 2) çalışma kopyası temizdir.

## Story'ler

- [ ] 364. En iyi yama deneme başlarken uygulanır, son denemeden sonra ağaç temiz
  - Kabul: Verilen tek deneme hakkı ve kapıyı geçip regresyonu bozan sahte model, olunca deneme hakkı biter, beklenen çıkış 2, çalışma kopyası temiz ve adım işaretsizdir; Verilen iki deneme hakkı ve ilk denemede kapıyı geçip regresyonu bozan sahte model, olunca ikinci deneme başlar, beklenen ikinci denemenin başında çalışma kopyasında ilk denemenin değişikliği vardır ve istem önceki işin üzerinden devam etmeyi söyler; Verilen her biri tek denemeli iki model, ilki kapıyı geçip regresyonu bozan ve ikincisi ilk vakada kırmızı kalan, olunca koşu biter, beklenen ikinci model ilk modelin hâlinden başlamıştır ve sonunda çıkış 2 ile çalışma kopyası temizdir
  - Ne: `mdk-adim.mjs:353-545` deneme döngüsü:
    - Deneme sonundaki (`sifirla()` sonrası `const devam = ... yamaUygula`), geçici tekrar dalındaki ve geçici sınır dalındaki `yamaUygula` çağrıları kaldırılır; deneme sonunda yalnız `sifirla()` kalır.
    - Her denemenin başında (deneme worktree'sine `chdir` edildikten sonra, istem kurulmadan önce) `enIyi.yama` varsa `yamaUygula(process.cwd(), enIyi.yama)` çağrılır; uygulandıysa istem ipucuna "Çalışma kopyasında önceki denemenin işi duruyor; onun üzerinden devam et" (ve `enIyiSenaryo` varsa "Senaryo N'den başla") eklenir. İpucu her denemede yeniden kurulur, birikmez.
    - Model ve eskale geçişinde de aynı yer çalışır (yeni model en iyi hâlden başlar).
  - Kapı: `node test/deneme-temiz.test.mjs` — kalıp `test/mdk-adim` testindeki sahte opencode ve `yazHepsi` kalıbıyla; Kabul senaryolarının hepsi denetlenir.

## Hazır çözüm
Deneme başında uygulama: `while (d <= DENEME) {` içinde `if (wt) process.chdir(wt.yol);` satırından sonra `let devamIpucu = ''; if (enIyi.yama && yamaUygula(process.cwd(), enIyi.yama)) devamIpucu = ' Çalışma kopyasında ...';` ve istemde `ipucu` yanına `devamIpucu`. Üç eski `yamaUygula` çağrısı silinir.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~20 satır, +0 dosya
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 1 (`mdk-adim.mjs`), satır ~20, yeni dosya 0 (kapı hariç), yeni bağımlılık 0
- Sadeleştirme: üç uygulama yeri bire iner.
