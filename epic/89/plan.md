# Epic 89 — Başarısız denemede emek korunsun

## Bağlam
Epic 79'da story 356'nın kapısı geçerliydi ama atıldı. deepseek kapıyı 353. sn'de yazdı: sözdizimi temiz, beş senaryo etiketli, kod yokken doğru nedenle kırmızıydı. Model kırmızıyı kendi hatası sandı ve 600. sn'ye kadar düzeltmeye çalıştı. Koşturucu 600. sn'de süreci öldürdü ve `sure` nedeninde dosyaya hiç bakmadan sildi (`mdk-adim-kapi.mjs`). Kapı her model için tek deneme alıyor, ipucu da yok.

Kod denemelerinde aynı israf daha büyük:
- Başarısız her deneme `denemeyiGeriAl` ile başlangıç noktasına (CP) sıfırlanıyor (`mdk-adim.mjs` `sifirla`).
- Beş senaryodan dördünü geçiren deneme de siliniyor; sonraki deneme yalnız kısa bir ipucuyla sıfırdan başlıyor.
- Süre dolunca kapı hiç koşulmuyor; kapıyı geçecek kod da atılıyor.

Her story kendi worktree'sinde koştuğu ve ana dal yalnız kapı geçince değiştiği için emeği korumak ana dalı riske atmaz.

Kullanıcı kararları:
- **Devam kuralı: ilerleme varsa devam.** Ölçü, kapı çıktısındaki ilk başarısız "Senaryo N" numarasıdır; kapı geçtiyse ölçü sonsuzdur. Bir deneme ancak o ana kadarki en iyi ölçüyü aşarsa "en iyi" olur. Kurcalama yapan deneme hiçbir zaman en iyi olmaz.
- **Model geçişinde aynı kural:** eskale dahil, yeni model en iyi hâlden başlar.

## Senaryolar
Kapı tarafı:
1. Kapı modeli geçerli kırmızı kapıyı yazıyor ama süre doluyor. Beklenen: dosya normal denetimlerden geçer ve kabul edilir.
2. İlk kapı denemesi bir senaryo etiketini atlıyor. Beklenen: dosya silinmez; aynı modelin ikinci denemesi eksik etiketi söyleyen ipucuyla dosyayı düzeltir ve kapı kabul edilir.
3. Kapı istemi "test, adımın henüz yazılmamış davranışı yüzünden kırmızıysa bitir" kuralını taşır.
3b. Kapı vakaları senaryo sırasıyla ve `Senaryo N:` ile başlayan mesajlarla yazar; uymayan kapı ipucuyla düzeltilir. İlerleme ölçüsü buna dayanır.

Kod tarafı:

4. Kod kapıyı geçecek hâldeyken süre doluyor. Beklenen: kapı koşulur, geçerse regresyona ilerlenir ve story geçer.
5. İlk deneme üç senaryodan ikisini geçiriyor, ikinci deneme hiç ilerlemiyor. Beklenen: üçüncü deneme, başka bir modelde de olsa, ilk denemenin hâlinden başlar ve isteminde kaldığı senaryo yazar.
6. Test dosyasını değiştiren deneme. Beklenen: o denemenin değişikliği sonrakine taşınmaz.
7. Her başarısız deneme. Beklenen: farkı ana kopyada `.mdk-log/deneme/` altında yama olarak durur.

## Story'ler

- [ ] 361. Kapı üretimi: süre dolunca değerlendir, doğru kırmızıda bitir, etiketli ve sıralı vakalar, deneme hakkı ve devam
  - Kabul: Verilen geçerli ve kırmızı kapı dosyasını yazıp `{neden:'sure'}` dönen sahte `calistir`, olunca `kapiUret` koşar, beklenen dosya sözdizimi, kapsam, senaryo ve kırmızılık denetimlerinden geçer ve kapı commit edilir; Verilen ilk çağrıda iki senaryodan yalnız birini etiketleyen, ikinci çağrıda dosyayı diskte bulup eksik etiketi ekleyen sahte `calistir` ve tek kapı modeli, olunca `kapiUret` koşar, beklenen ikinci çağrıdan önce dosya silinmemiştir, ikinci istem eksik senaryo numarasını içerir ve kapı kabul edilir; Verilen herhangi bir kapı adımı, olunca kapı istemi kurulur, beklenen istem testin adımın henüz yazılmamış davranışı yüzünden kırmızı olunca bitirilmesini, yalnız testin kendisi çökünce düzeltilmesini söyleyen kuralı içerir; Verilen istenen kapı dosyasının yanında başka bir dosyayı da değiştiren sahte `calistir`, olunca deneme reddedilir, beklenen başka dosya geri alınır, kapı dosyası sonraki denemeye kalır ve ipucu yalnız istenen dosyanın yazılabileceğini söyler; Verilen hiçbir dosya yazmadan süresi dolan sahte `calistir`, olunca `kapiUret` koşar, beklenen sonuç null olur ve çalışma ağacı temiz kalır; Verilen senaryo etiketleri dosyada 1, 3, 2 sırasıyla duran ya da bir senaryonun hiçbir assert mesajı `Senaryo N:` ile başlamayan kapı yazan sahte `calistir`, olunca `kapiUret` koşar, beklenen kapı reddedilir ve sonraki istem sıra ya da mesaj kuralını söyler
  - Ne: `mdk-adim-kapi.mjs:66-139` `kapiUret`:
    - Model döngüsünün içine model başına `ctx.deneme ?? 2` deneme eklenir; `kd` her denemede artar, metrik satırı denemeyi yazar.
    - `r.neden === 'sure'` iken istenen dosyaların hepsi diskteyse `kneden` boşaltılır ve dosya normal denetimlere (`kapi_kapsam`, `kapi_sozdizimi`, `kapi_senaryo`, `kapi_yesil`) girer; dosya yoksa `kneden = 'sure'` kalır.
    - Başarısız denemede: `kapi_sozdizimi`, `kapi_senaryo`, `kapi_yesil` ve süre nedenlerinde istenen kapı dosyası silinmez, yalnız başka dosyalar geri alınır (`git checkout`/`git clean`, kapı dosyası hariç). `kapi_kapsam`'da başka dosyalar geri alınır, kapı dosyası kalır. `kapi_eksik` ve sağlayıcı nedenlerinde bugünkü gibi temizlenir.
    - Sonraki denemenin istemine nedene göre ipucu eklenir: eksik ya da fazla senaryo numaraları (`kapsamDenetle`), sözdizimi hatası, "kod yazılmadan geçti, davranışı sınamıyor", "yalnız şu dosyaya yaz". Dosya diskteyse "dosya duruyor, üzerinden düzelt" denir.
    - Kapı istemine (`kistem`) sabit kural eklenir: "Testi bir kez koş. Adımın henüz yazılmamış davranışı yüzünden kırmızıysa (beklenen olay, alan ya da dosya yok) iş bitti: dur. Yalnız test kendi hatasıyla çöküyorsa (sözdizimi, import, kurulum) düzelt."
    - Son deneme de başarısızsa bugünkü gibi dosya silinir ve ağaç temizlenir.
  - `mdk-senaryo.mjs:55-66` `senaryoIstemi` ve `kapsam`:
    - İstem iki kural daha söyler: vakalar senaryo numarası sırasıyla yazılır; her assert ya da `throw` mesajı `Senaryo N:` ile başlar.
    - Saf `siraDenetle(metin)` eklenir: `// Senaryo N` yorumlarının dosyadaki sırası artan değilse ya da bir N için `Senaryo N:` ile başlayan hiçbir dize yoksa `{ sorun: '...' }` döner. `kapiUret` senaryo zorunluyken bunu `kapi_senaryo` nedeniyle uygular.
  - Kapı: `node test/kapi-devam.test.mjs`. Kabul senaryolarının hepsi denetlenir. Kalıp `test/kapi-senaryo.test.mjs` ile aynıdır: geçici depo (`./yardim.mjs` içinden `depo`, `commit`, `git`), `kapiUret`'e sahte `calistir` verilir (model süreci yok), istemler ve metrikler dizilerde toplanır.

- [ ] 362. Kod denemesi: süre dolunca kapıyı koş, her denemenin yamasını sakla
  - Kabul: Verilen kapıyı geçen kodu yazıp süresi dolan sahte opencode, olunca `mdk-adim.mjs` koşar, beklenen kapı yine koşulur, regresyona ilerlenir ve adım çıkış 0 ile geçer; Verilen kapıyı geçemeyen kod yazıp süresi dolan sahte opencode, olunca deneme biter, beklenen neden `sure` olarak kalır ve ipucu kapı çıktısındaki başarısız iddiayı taşır; Verilen iki başarısız deneme, olunca adım biter, beklenen ana kopyada `.mdk-log/deneme/` altında her deneme için o denemenin `git diff`'ini içeren bir yama dosyası vardır; Verilen değişiklik yapmadan başarısız olan deneme, olunca deneme biter, beklenen boş yama yazılmaz
  - Ne: `mdk-adim.mjs:336-480` deneme döngüsü:
    - `r.neden === 'sure'` iken kurcalama denetimi ve `KAPILAR` yine koşulur. Hepsi geçerse `neden` boşaltılır ve akış regresyon ile standart denetimine devam eder; biri kırmızıysa `neden = 'sure'` kalır, ipucu "süre doldu" ile birlikte `yapilandirilmisTani` çıktısını taşır.
    - Başarısız denemede `sifirla()`'dan hemen önce `git add -A` sonrası `git diff --cached --binary <CP>` boş değilse ana kopyanın `.mdk-log/deneme/<N>-<deneme sırası>-<model adı, / yerine _>.patch` dosyasına yazılır. Ana kopya yolu worktree'de koşarken de ana kopyayı göstermelidir (`ANA_KOK`).
    - Saf yardımcı `yamaYolu(anaKok, n, sira, model)` aynı dosyada ya da `mdk-ortak.mjs`'te tanımlanır.
  - Kapı: `node test/deneme-yama.test.mjs`. Kabul senaryolarının hepsi denetlenir. Kalıp `test/kosturucu-motor.test.mjs` gibidir: geçici depo, `STUB_DIR` ve sahte `opencode.mjs` ile `mdk-adim.mjs` alt süreç olarak koşulur (`./yardim.mjs` `kos`), `SURE` ve `POLL` küçük verilir; sahte model hemen bir JSON satırı basar (yoksa `ILK` sınırı `yanit_yok` verir), dosyayı yazar ve süreyi aşmak için uyur; `SURE` `POLL`'un birkaç katı verilir.

- [ ] 363. Kod denemesi: en iyi noktadan devam (ilerleme ölçüsü, model geçişi dahil)
  - Bağlı: 362
  - Kabul: Verilen üç etiketli vakası olan bir kapı ve ilk denemede ilk iki vakayı geçirip üçüncüde kırmızı kalan sahte model, olunca ikinci deneme başlar, beklenen çalışma kopyasında ilk denemenin değişiklikleri vardır ve istem kalınan senaryo numarasını ve önceki işin üzerinden devam edilmesini söyler; Verilen ilerleme sağlamayan (ilk vakada kırmızı) ikinci deneme ve ardından başka bir modelin üçüncü denemesi, olunca üçüncü deneme başlar, beklenen çalışma kopyası ilk denemenin (en iyi) hâlindedir; Verilen kapı dosyasını değiştiren bir deneme, olunca sonraki deneme başlar, beklenen o denemenin değişikliği çalışma kopyasında yoktur; Verilen kapıyı geçip regresyonu bozan bir deneme, olunca sonraki deneme başlar, beklenen çalışma kopyası o denemenin hâlindedir; Verilen yorum etiketleri dosyada 1, 3, 2 sırasıyla duran bir kapı metni ve saf `ilerlemeOlcusu(cikti, kapiMetni)`, olunca 3 numaralı senaryo etiketli hata çıktısı, etiketsiz ama kapı dosyasının üçüncü vakasının satırını gösteren yığın izi ve boş çıktı verilir, beklenen sırasıyla 1, 2 ve null döner
  - Ne:
    - Yeni `mdk-deneme.mjs` (~80 satır):
      - `ilerlemeOlcusu(cikti, kapiMetni)`: başarısız vakanın kapı dosyasındaki sırası (kaç vaka geçti). Önce çıktıdaki `Senaryo N:` etiketine bakar. Yoksa yığın izindeki kapı dosyası satır numarasından geriye doğru en yakın `// Senaryo N` yorumunu bulur. N, dosyadaki yorum sırasına çevrilir. Bulunamazsa null döner. Kapı geçtiyse çağıran `Infinity` kullanır.
      - `enIyiDurum()` nesnesi: `{ olcu, yama }`; `guncelle({ olcu, yama, kurcalama })` yalnız kurcalama yoksa ve `olcu` en iyi ölçüyü aşıyorsa yamayı en iyi yapar (kapı geçtiyse ölçü `Infinity`; ölçü null ise en iyi olmaz; ölçü `ilerlemeOlcusu` ile alınır).
      - `yamaUygula(kok, yama)`: `git apply --index --binary` ile uygular, başarısızsa false döner (o zaman temiz başlanır).
    - `mdk-adim.mjs:129-137` ve `336-480`:
      - İlk denemeden önce kapı CP'de bir kez koşulup başlangıç ölçüsü alınır.
      - Her başarısız denemeden sonra ölçü kapı çıktısından alınır (`neden` kapı geçmiş ama regresyon ya da standart kırmızıysa `Infinity`), `guncelle` çağrılır, `sifirla()` sonrası en iyi yama varsa `yamaUygula` ile çalışma kopyasına geri konur.
      - En iyi yama uygulandıysa ipucuna "Çalışma kopyasında önceki denemenin işi duruyor; onun üzerinden devam et, Senaryo N'den başla." eklenir.
      - Model ve eskale geçişinde en iyi durum sıfırlanmaz.
  - Kapı: `node test/deneme-devam.test.mjs`. Kabul senaryolarının hepsi denetlenir. Saf işlevler doğrudan içe aktarılır (`ilerlemeOlcusu` için etiketli, etiketsiz-yığın izli ve boş çıktı). Koşu senaryoları `test/kosturucu-motor.test.mjs` kalıbıyla sahte `opencode.mjs` ve `STUB_DIR` ile kurulur; sahte model hangi denemede olduğunu çalışma kopyasındaki dosyalardan ve istem metninden anlar.

## Hazır çözüm
- **Ne arandı:**
  - Depoda: kapı üretimi (`mdk-adim-kapi.mjs kapiUret`), süre sınırı (`mdk-ortak.mjs kos`), geri alma (`denemeyiGeriAl`, `sifirla`), kapı tanısı (`mdk-denetim.mjs yapilandirilmisTani`), senaryo kapsamı (`mdk-senaryo.mjs kapsamDenetle`), sahte modelli test kalıpları (`test/kapi-senaryo.test.mjs`, `test/kosturucu-motor.test.mjs`).
  - Dışarıda: ajan döngülerinde ara durumu saklama (checkpoint), yani en iyi ara durumdan sürdürme. Git yamasıyla saklama standart bir yol; ek kütüphane gerekmiyor.
- **Ne bulundu ve kullanılacak:** `kapiUret`'in enjekte edilebilir `calistir`'ı (test için), `kapsamDenetle`, `yapilandirilmisTani`, `denemeyiGeriAl`, `git diff --binary` ve `git apply --index`.
- **Neden yetmedi:**
  - `sure` nedeni dosyayı denetlemeden siliyor.
  - Kapıda deneme hakkı ve ipucu yok.
  - Kod denemesinde ilerleme ölçülmüyor; her deneme sıfırdan başlıyor.
  - Yamalar worktree ile birlikte kayboluyor.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~350 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (yalnız koşu günlüğünde "önceki işin üzerinden devam" satırı ve `.mdk-log/deneme/` yamaları)
- Kod: dosya 4 (`mdk-adim-kapi.mjs`, `mdk-senaryo.mjs`, `mdk-adim.mjs`, yeni `mdk-deneme.mjs`), satır ~350, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: tek ölçü (başarısız vakanın kapıdaki sırası) ve tek kural (en iyiyi aşarsa taşı); yeni ayar ya da ortam değişkeni yok. Etiketi ve yorumu olmayan eski kapılarda ölçü yoktur ve bugünkü davranış (sıfırdan başla) sürer. Doğrulama: story kapıları, Epic sonunda tam `node test/hepsi.mjs`, ardından Epic 79'un kalan story'lerinin gerçek koşusu.
