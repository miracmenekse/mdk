# Epic 68 — Sadelik öngörüsü ve raporu

## Context
MDK ile bir ürün geliştirilirken her Epic ürüne yeni ekran, düğme, terim ve kod ekliyor. Bunun toplam yükü şu an hiçbir yerde görünmüyor. `boyutDenetle` (`mdk-denetim.mjs:85`) yalnız story düzeyinde, yalnız kodu, yalnız iş bittikten sonra ve yalnız uyarı olarak ölçüyor.

Kullanıcının kararları:
- Kapsam ikisi de: ürünü kullanan kişinin yükü ve kodun karmaşıklığı.
- Planlamada öngörü verilir; durdurma yok.
- Kullanıcı devam ederse iş bitince öngörü ile gerçekleşen karşılaştırılır.

Persona tartışmasının uzlaşısı (`epic/68/tartisma.json`):
- Ölçüm Epic düzeyinde yapılır.
- Yeni komut, bayrak, onay adımı ya da panel durumu eklenmez; ek model turu da açılmaz.
- Öngörü planın içinde durur. Seviye yüksekse yanında tek cümlelik sadeleştirme önerisi olur.
- Bitişte tek satırlık "öngörü → gerçek" özeti verilir.

**Sonuç.** Planlayıcı her planın içine sabit biçimli bir `## Sadelik öngörüsü` bölümü yazar. Kullanıcı bu öngörüyü "Planı onayla"dan önce görür.
- `plan-onay` bölümü okur ve seviyeyi kendisi hesaplar: düşük, orta ya da yüksek. Eşik kullanıcıya sorulmaz.
- Bölümü `epic/<no>/is.md`'ye kopyalar.
- Epic'in son story'si geçince koşturucu gerçekleşen kod ölçüsünü git'ten çıkarır. `## Sadelik raporu` bölümünü aynı commit içinde `is.md`'ye yazar.
- Epic ekranında bu iki bilgi tek satırla görünür.
- Bu yapı her ürün projesinde çalışır: `uygulama/` gibi yollar sabit yazılmaz.

**v1 sınırı:** Kullanıcı tarafındaki gerçekleşen (ekran, düğme, terim, durum) diff'ten genel bir yolla güvenilir biçimde ölçülemez. Rapor bu tarafı "yalnız öngörü" diye açıkça gösterir. Kod tarafı ise gerçek ölçümle karşılaştırılır.

**Kapsam dışı (uzlaşıdaki tahmini story'lerden):**
- Kota yönlendirmesi zaten var (story 271).
- Tema ve kontrast story 282'ye katıldı.
- Davranış doğrulaması kod işi değil; birkaç Epic sonra raporlara bakılarak yapılır.

**Yürütücü:** Go kotası doluysa Epic 65/67'deki sıra sürer.
- 280 ve 282 Claude (`mdk-rol.mjs kodcu`) ile koşar; kapıyı planlayıcı yazar.
- 281 Antigravity (`MDK_ANA=antigravity`) ile koşar.
- Kota açıldıysa yürütücü koşudan önce kullanıcıya sorulur.

**Planlayıcı commit'inde (story'lerden önce):**
- `esit/planlayici.md`'ye kural satırı eklenir: her plan `## Sadelik öngörüsü` bölümünü aşağıdaki biçimde taşır, `## Hazır çözüm`'den önce gelir; seviye yüksekse `Sadeleştirme:` zorunludur.
- 280 geçince `node mdk-esitle.mjs` koşulur.

- [ ] 280. Planda sadelik öngörüsü: seviye hesaplanır ve iş dosyasına yazılır
  - Kabul: Verilen planda sadelik öngörüsü bölümü var, olunca plan onaylanır, beklenen öngörü Epic iş dosyasına kopyalanır ve "Sadelik öngörüsü: orta" gibi tek satırlık seviye yazılır; Verilen öngörüdeki kullanıcıya yeni şeylerin toplamı ikiyi, kod da 300 satırı geçmiyor ve yeni bağımlılık yok, olunca plan onaylanır, beklenen seviye "düşük" olur; Verilen öngörü yeni bağımlılık ya da 800 satırı aşan kod ya da beşten çok yeni kullanıcı öğesi içeriyor, olunca plan onaylanır, beklenen seviye "yüksek" olur ve onay yine de geçer; Verilen seviye yüksek ama sadeleştirme önerisi yazılmamış, olunca plan onaylanmak istenir, beklenen onay reddedilir ve ileti eksik olan öneri satırını söyler; Verilen planda sadelik öngörüsü bölümü hiç yok, olunca plan onaylanmak istenir, beklenen onay reddedilir ve ileti bölümün nasıl yazılacağını söyler
  - Ne:
    - Yeni `mdk-sadelik.mjs` (~110 satır, saf işlevler, yalnız Node yerleşikleri, içe aktarımda yan etki yok):
      - `ongoruOku(metin)`: `## Sadelik öngörüsü` (2–3 #, büyük/küçük harf duyarsız, `tr`) gövdesini okur.
        - `- Kullanıcıya yeni: ekran A, düğme/karar B, terim C, durum D (…)` satırından sayıları alır.
        - `- Kod: dosya E, satır ~F, yeni dosya G, yeni bağımlılık H` satırından sayıları alır.
        - `- Sadeleştirme: …` satırını okur.
        - `{ kullanici: {ekran, dugme, terim, durum}, kod: {dosya, satir, yeniDosya, bagimlilik}, sadelestirme, govde }` döner.
        - Bölüm yoksa `null` döner, satır bozuksa `{ hata }` döner.
      - `seviye({ kullanici, kod })`:
        - Kullanıcı tarafı: toplam ≤2 düşük, ≤5 orta, üstü yüksek.
        - Kod tarafı: satır ≤300, bağımlılık 0 ve yeni dosya ≤2 ise düşük; satır ≤800 ve bağımlılık ≤1 ise orta; değilse yüksek.
        - Sonuç iki tarafın büyüğüdür; `{ kullanici, kod, genel }` döner.
      - `ongoruSatiri(o)`: `Sadelik öngörüsü: <genel> · kullanıcıya yeni <toplam> · kod ~<satır> satır, +<yeni dosya> dosya, +<bağımlılık> bağımlılık`.
    - `mdk-epic.mjs:239-290` (`plan-onay`):
      - `ongoruOku(planMetni)` sonucu `null` ise `hata`. İleti biçim örneğini verir.
      - Sonuç `hata` taşıyorsa ya da genel seviye yüksekken `sadelestirme` boşsa `hata`.
      - Geçerliyse öngörü `is.md`'ye `## Sadelik öngörüsü` bölümü olarak yazılır (`hazirCozumYaz` kalıbı, `:47-57`). Bölümün ilk satırı `ongoruSatiri` olur.
      - Mevcut çıktıya ikinci satır olarak `ongoruSatiri` basılır. Hazır çözüm akışı değişmez.
  - Kapı: `node test/epic-sadelik-ongoru.test.mjs`. Kapıyı planlayıcı yazar.
    - `test/yardim.mjs` `depo()` ile geçici proje kurulur (`epic-plan-onay.test.mjs` kalıbı).
    - Her senaryo `// Senaryo N` etiketli.
    - Saf `seviye` sınır vakaları sınanır.
    - `mdk-epic.mjs plan-onay` gerçek süreç olarak çağrılır; çıkış kodu, `is.md` içeriği ve PLAN.md'nin değişmediği (ret durumunda) denetlenir.
  - Not: Yürütücü Claude. Var olan `epic-plan-onay.test.mjs` ve `mdk-epic.test.mjs`'deki plan örneklerine planlayıcı, plan commit'inde geçerli bir `## Sadelik öngörüsü` ekler.

- [ ] 281. Epic bitince sadelik raporu: öngörü ile gerçek kod karşılaştırılır
  - Kabul: Verilen öngörüsü olan bir Epic'in son story'si geçiyor, olunca story commit'i atılır, beklenen aynı commit'te iş dosyasına sadelik raporu yazılır ve çalışma ağacı temiz kalır; Verilen Epic'in story'leri toplam dosya, satır, yeni dosya ve yeni bağımlılık ekledi, olunca rapor yazılır, beklenen her ölçü "öngörü → gerçek" biçiminde ve gerçek kod seviyesiyle birlikte görünür, test ve kapı dosyaları ile PLAN.md sayılmaz; Verilen kullanıcı tarafı ölçülemiyor, olunca rapor yazılır, beklenen kullanıcıya yeni şeyler "yalnız öngörü" diye işaretli görünür; Verilen Epic'te daha açık story var, olunca bir story geçer, beklenen rapor yazılmaz; Verilen Epic'in öngörüsü yok, olunca son story geçer, beklenen rapor yine yazılır ve öngörü sütunu "yok" görünür; Verilen bir dosya Epic boyunca 500 satırı aştı, olunca rapor yazılır, beklenen o dosya "büyüyen dosya" olarak adıyla anılır; Verilen son story geçti, olunca koşturucu çıktısına bakılır, beklenen raporun tek satırlık özeti basılır
  - Ne:
    - `mdk-sadelik.mjs`'e eklenir (~120 satır):
      - `kodOlc({ kok, storyler })`: Epic'in bitmiş story'leri için `git log -1 --format=%H --grep "^adım N: "` ile commit bulunur, `git show --numstat --format=` ile ölçülür. Henüz commit'lenmemiş son story için `git diff --cached --numstat` kullanılır.
        - `test/`, `kapi/`, `*.test.*` ve `PLAN.md` dışlanır.
        - Yeni dosya `--diff-filter=A --name-only` ile bulunur.
        - Yeni bağımlılık: herhangi bir `package.json`'da `dependencies` ve `devDependencies`'e eklenen anahtarlardır (önce/sonra `git show` ile).
        - Büyüyen dosya: Epic sonunda 500 satırı aşan ve Epic'te büyüyen dosyadır.
        - `{ dosya, satir, yeniDosya, bagimlilik, buyuyen: [] }` döner.
      - `raporMetni({ ongoru, gercek })`:
        - `## Sadelik raporu` gövdesini üretir. İlk satır `Sadelik raporu: öngörü <s|yok> → gerçek kod <s> · dosya E→e, satır ~F→f, yeni dosya G→g, bağımlılık H→h`.
        - Altında `- Kullanıcıya yeni (yalnız öngörü): …` ve varsa `- Büyüyen dosya: …` satırları yer alır.
      - `epicSonu({ kok, planMetni, n })`: n'nin Epic'ini (`panel/plan.mjs` `parse`) bulur. Epic'te n dışında açık story varsa `null` döner.
        - Varsa `epic/<no>/is.md`'deki öngörüyü okur ve `kodOlc`'u çağırır.
        - `is.md`'de var olan `## Sadelik raporu` bölümünü değiştirir ya da sona ekler.
        - Dosyayı `git add` ile sahneler ve özet satırı döner.
    - `mdk-adim.mjs:342-343` ve `mdk-rol.mjs:154-156`: `git add -A`'dan sonra, commit'ten önce `epicSonu({ kok: '.', planMetni: oku(PLAN), n: N })` çağrılır.
      - Hata fırlatırsa yutulur ve yalnız `UYARI: sadelik raporu yazılamadı: …` basılır; story başarısı etkilenmez.
      - Dönen satır `yaz` ile basılır.
  - Kapı: `node test/sadelik-rapor.test.mjs` (agy yazar).
    - `depo()` ile geçici git deposu kurulur, iki story commit'i (`adım N: …`) ve sahnelenmiş son story bulunur.
    - `epicSonu` doğrudan sınanır.
    - `test/mdk-rol.test.mjs` kalıbındaki sahte kodcuyla `mdk-rol.mjs kodcu <son>` gerçek süreç olarak koşturulur. Commit'teki `is.md` raporu ve `git status --porcelain`'in boş olduğu denetlenir.
    - Her senaryo `// Senaryo N` etiketli.
  - Not: Yürütücü Antigravity.

- [ ] 282. Epic ekranında sadelik satırı: öngörü ve sonuç tek bakışta
  - Kabul: Verilen Epic'in iş dosyasında sadelik öngörüsü var, olunca Epic açılır, beklenen sağ bölmede aşamaların altında tek satırlık öngörü ve seviyesi rozetle görünür; Verilen Epic bitti ve sadelik raporu yazıldı, olunca Epic açılır, beklenen aynı yerde "öngörü → gerçek" satırı görünür; Verilen seviye yüksek, olunca satır görünür, beklenen rozet uyarı renginde olur ve yanında sadeleştirme önerisi tek cümle olarak yazar; Verilen iş dosyasında ne öngörü ne rapor var, olunca Epic açılır, beklenen sadelik satırı hiç çizilmez ve boş kutu kalmaz; Verilen açık ya da koyu tema seçili, olunca satıra bakılır, beklenen metin ve rozet iki temada da okunur
  - Ne:
    - `uygulama/ekran/epic.mjs`:
      - Yeni saf `sadelikSatiriHtml(is)` (~35 satır): `is.md` metninden `## Sadelik raporu` ilk satırını, yoksa `## Sadelik öngörüsü` ilk satırını ve `Sadeleştirme:` satırını okur.
        - Seviye sözcüğüne göre `<wa-badge variant="success|warning|danger">` ile `<p class="sadelik">` döner, yoksa `''` döner.
        - Metin `kac` ile kaçırılır.
      - `epicSagHtml` (`:201-216`) yeni isteğe bağlı `is` parametresini alır ve satırı `asamalar`'dan sonra yerleştirir. Çağıran yer (`uygulama/ekran/ekran.mjs`'de `epicSagHtml(` çağrısı) zaten elindeki iş metnini geçirir.
    - `uygulama/ekran/stil.css`: `.sadelik` kuralı (~6 satır) yalnız var olan `--metin`, `--soluk` ve `--kenar` jetonlarını kullanır.
  - Kapı: `node test/uygulama-epic-sadelik.test.mjs`. Kapıyı planlayıcı yazar.
    - Saf `sadelikSatiriHtml` ve `epicSagHtml` vakaları sınanır: rozet türü, kaçırma, boş durum.
    - Stil dosyasında `.sadelik` kuralının yalnız jeton kullandığı denetlenir.
    - Her senaryo `// Senaryo N` etiketli.
  - İncele: evet
  - Not: Yürütücü Claude. Epic'in son story'si: `node mdk-incele.mjs 282`, sonra uygulamada gerçek ekran görüntüsü alınır (CLAUDE.md UI tuzağı).

## Doğrulama
- Her story kendi kapısıyla, ardından hızlı regresyonla (`mdk-adim`/`mdk-rol` içinde) doğrulanır.
- Uçtan uca: Epic 68'in kendi son story'si (282) geçince `epic/68/is.md`'de `## Sadelik raporu` oluşur. Bu yapının ilk gerçek koşusu budur; rapordaki "öngörü → gerçek" aşağıdaki öngörüyle karşılaştırılır.
- Uygulamada Epic 68 açılıp sadelik satırının ekran görüntüsü alınır (açık ve koyu tema).
- Push öncesi tam `node test/hepsi.mjs`.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 2, durum 0 (terimler: "Sadelik öngörüsü", "Sadelik raporu")
- Kod: dosya 6, satır ~330, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: gerekmez (seviye orta: kullanıcı tarafı düşük, kod tarafı 300 satırı az aştığı için orta)

## Hazır çözüm
- **Aranan:** planlama anında bir Epic'in ürüne katacağı kullanıcı yükü ve kod karmaşıklığının öngörüsü, iş bitince öngörü ile gerçekleşenin karşılaştırılması. Ek model turu, yeni komut ve bağımlılık olmamalı; her ürün projesinde çalışmalı.
- **Bulunan:**
  - Depoda `boyutDenetle` (`mdk-denetim.mjs:85`) ve `metrikler.jsonl`'deki `eklenen`/`silinen`/`dosya` alanları var. Bunlar story düzeyinde, yalnız kodda, yalnız iş bittikten sonra ve yalnız uyarı olarak çalışıyor.
  - `mdk-plan-onay.mjs` `hazirCozumBolumu` ve `mdk-epic.mjs` `hazirCozumYaz` plandaki bir bölümü okuyup `is.md`'ye taşıma kalıbını hazır veriyor.
  - Story commit'leri `adım N: …` konusuyla ayırt edilebiliyor (`mdk-incele.mjs:32`).
  - Dış karmaşıklık ölçerler (kod metrikleri araçları) bağımlılık getirir (proje kuralına aykırı) ve yalnız kodu ölçer.
- **Neden tek başına yetmez:** Hiçbiri kullanıcı yükünü ve planlama anındaki öngörüyü tutmuyor, Epic düzeyinde "öngörü → gerçek" karşılaştırması yapmıyor. Var olan parçalar (bölüm okuma kalıbı, story commit'leri, numstat) yeniden kullanılır. Yalnız seviye hesabı ve rapor bize özgü.
