# Epic 80 — Persona tartışmasını uygulamada deneyimlemek

## Bağlam
Arka uç hazır, ama uygulamadan uçtan uca akış yok. Hazır olanlar: `mdk-epic tartis`, `epic-tartis.mjs` (3 tur, `tartisma.json` her yanıttan sonra yazılır) ve belgede persona balonları. Eksik ya da kopuk olanlar:
- **Başlatma yok.** Epic ekranında düğme ya da form yok, sunucuda uç nokta yok.
- **Canlı izleme imkânsız.** `/api/epic`, `tartisma.json`'u yalnız PLAN'daki `- Tartışma:` alanından buluyor. O alan ise ancak tartışma bitince yazılıyor. Ekran da yenileme yapmıyor.
- **Onay bağı kopuk.** Uygulamadaki "Onayla" yalnız karar kaydı yazıyor. Planlayıcı `mdk-epic karar` komutunu koşamıyor (koruma kancası engelliyor). `plan-gonder` tartışma onayını denetlemiyor.
- **Yeniden tartışma kapalı.** FSM'de `tartisma → tartisma` geçişi yok.
- **Çıktı çok uzun.** Mesaj sınırı 120 kelime. Uzlaşı beş başlıklı uzun bir metin. Ağırlık için yalnız tek odak persona ×3 var.

Kullanıcı kararları (2026-12-12):
- **Başlatma:** yalnız Epic ekranından.
- **Ağırlık:** her personaya ×0–×3 çarpanı.
  - ×0 = katılmaz; ayrı onay kutusu yok.
  - Varsayılan hepsi ×1. Yüzde = çarpan / toplam ve toplam hep %100.
  - Ekranda çarpan büyük, yüzde küçük görünür. Her kademe persona adını +2pt büyütür.
- **Ağırlığın etkisi:** moderatör uzlaşıyı yüzdelere göre sentezler. Çatışmada ağır persona kazanır. Emniyet riskleri ağırlıkla bastırılamaz.
- **Biçim:**
  - Turlar açılır-kapanır olur ve kapalı başlar.
  - Persona mesajı en çok 60 kelime.
  - Sonuç üç bölümdür: Sentez (≤5 madde), Kritik cümleler (her personadan sonucu etkileyen 1 alıntı), Tahmini story listesi. UI/UX ve Entegrasyon başlıkları kalkar.
- **Onay iki aşamalı:**
  1. Tartışma onayı. Uygulama `mdk-epic karar <no> onay` komutunu kendisi koşar.
  2. Planlayıcı tartışmaya dayanarak plan gönderir; "Planı onayla" story'leri yazar.
  - Tartışma onaylanmadan `plan-gonder` reddeder.
- **Red ya da yorum:** not is.md `## Kararlar` bölümüne yazılır (bu zaten var). "Yeniden tartıştır" düğmesi aynı ağırlıklarla yeniden koşturur. Önceki tartışma `tartisma-N.json` olarak saklanır.

## Senaryolar
1. Verilen analizdeki Epic, olunca kullanıcı Epic ekranında "Personalarla tartıştır"ı açar, beklenen her persona ×1 · %25 ve −/+ düğmeleri.
2. Verilen form, olunca Bilişsel Yük Bekçisi iki kez + alır, beklenen ×3 · %50, adı 4pt büyük ve diğerleri %17/%17/%16.
3. Verilen form, olunca ×0 dışında 1 persona kalır, beklenen başlat düğmesi pasif ve "en az 2 persona" ipucu.
4. Verilen başlatılan tartışma, olunca turlar ilerler, beklenen belge 3 sn'de bir yenilenir ve "Tur 2 sürüyor…" göstergesi; tartışma bitince yenileme durur.
5. Verilen biten tartışma, olunca belge açılır, beklenen turlar kapalı; görünen yalnız Sentez, Kritik cümleler ve Tahmini story listesi.
6. Verilen ağırlıklı koşu, olunca moderatör istemi kurulur, beklenen her persona için "%NN (×N)" ve emniyet kuralı.
7. Verilen biten ve onaysız tartışma, olunca Onayla, beklenen `mdk-epic karar <no> onay` koşar, Epic tasarım aşamasına geçer ve karar planlayıcı terminaline iletilir.
8. Verilen tartışması onaysız Epic, olunca planlayıcı `plan-gonder` dener, beklenen ret ("tartışma sonucu onaylanmadı").
9. Verilen biten tartışma, olunca Reddet (not) ve ardından "Yeniden tartıştır", beklenen önceki dosya `tartisma-1.json` olarak saklanır ve yeni tartışma notu (is.md üzerinden) görür.
10. Verilen sürmekte olan tartışma, olunca ikinci kez başlatılmak istenir, beklenen 409 ve "tartışma sürüyor".

## Story'ler

- [ ] 367. epic-tartis: ağırlıklı ve kısa tartışma
  - Kabul: Verilen üç persona ve `--agirlik "A=2,B=1,C=0"`, olunca epic-tartis koşar, beklenen C hiç çağrılmaz ve tartisma.json personalar alanı A için carpan 2 yuzde 67, B için carpan 1 yuzde 33 içerir; Verilen ağırlık bayrağı yok, olunca epic-tartis koşar, beklenen tüm personalar carpan 1 ve yuzde değerlerinin toplamı tam 100 olur; Verilen `--odak A`, olunca epic-tartis koşar, beklenen A carpan 3, diğerleri carpan 1 ve odak.carpan 3 alanı korunur; Verilen ağırlıklı koşu, olunca tur 3 istemi kurulur, beklenen istem her persona için "%NN (×N)" satırı, "## Sentez", "## Kritik cümleler", "## Tahmini story listesi" başlıkları ve emniyet kuralını içerir, "## UI/UX etkisi" içermez; Verilen herhangi bir koşu, olunca tur 1 ve tur 2 istemleri kurulur, beklenen ikisinde de "En çok 60 kelime" geçer ve tur 1 isteminde yüzde ya da çarpan geçmez; Verilen ×0 dışında tek persona bırakan `--agirlik`, olunca epic-tartis koşar, beklenen çıkış 2 ve "en az 2 persona" iletisi.
  - Ne: `epic-tartis.mjs:12-20` (`--agirlik "Ad=N,…"` ayrıştırma; `--persona` ve `--odak` geriye uyumlu kalır ve ağırlığa çevrilir: `--odak` = o persona ×3, diğerleri ×1; `--persona` = listede olmayanlar ×0). `epic-tartis.mjs:85-130`: ×0 olanlar elenir, yüzde en büyük kalan yöntemiyle toplam 100'e yuvarlanır, `personalar: [{ad, carpan, yuzde}]` json'a yazılır. `epic-tartis.mjs:133-150`: tur 1 ve tur 2'de 120 → 60 kelime. Tur 1'e ağırlık girmez; "Bağımsız ilk görüş" ve "katıldığın" ibareleri korunur. `epic-tartis.mjs:155-180`: tur 3 başlıkları `## Sentez` (≤5 madde), `## Kritik cümleler` (her persona için `Ad: "alıntı"`, sonucu etkileyen tek cümle), `## Tahmini story listesi`, `## Açık sorular` (en çok 2). Moderatöre yüzde tablosu verilir: "çatışmada yüksek ağırlık kazanır; emniyet riskleri (kırmızı kapı, kota, bloklayıcı teknik risk) hiçbir ağırlıkla bastırılamaz". "Görüş ayrılıklarını" ibaresi ve virgülle birleşik persona adları korunur.
  - Kapı: node test/tartis-agirlik.test.mjs

- [ ] 368. mdk-epic: yeniden tartışma ve plan-gonder onay bekçisi
  - Kabul: Verilen tartışması bitmiş ve onaysız Epic, olunca `mdk-epic tartis <no>` yeniden koşar, beklenen önceki dosya epic/<no>/tartisma-1.json olarak saklanır, yeni tartisma.json yazılır ve çıkış 0; Verilen tartisma.json durumu suruyor, olunca `mdk-epic tartis <no>` çağrılır, beklenen çıkış 1 ve "tartışma sürüyor" iletisi; Verilen Tartışma alanı olan ve Onay alanı evet olmayan Epic, olunca `mdk-epic plan-gonder <no> <dosya>`, beklenen çıkış 1 ve "tartışma sonucu onaylanmadı" iletisi; Verilen tartisma.json durumu suruyor olan ve Tartışma alanı olmayan Epic, olunca plan-gonder, beklenen çıkış 1; Verilen Tartışma alanı ve Onay evet olan Epic, olunca geçerli planla plan-gonder, beklenen çıkış 0.
  - Ne: `mdk-epic.mjs:224-253` (tartis). Durum `suruyor` ise reddeder. Var olan tartisma.json'u ilk boş `tartisma-N.json` adına taşır, sonra koşturur. `mdk-epic.mjs:301-320` (plan-gonder): `kat.tartisma && !kat.onay` ya da `tartismaDurum(no) === 'suruyor'` ise hata. `mdk-fsm.mjs:62-63`: `EPIC_IZIN.tartisma`'ya `'tartisma'` eklenir (yeniden tartışma). Testte tartışma betiği `MDK_EPIC_TARTIS` ile sahte verilir.
  - Kapı: node test/epic-yeniden-tartis.test.mjs

- [ ] 369. panel sunucusu: tartışma başlatma, canlı okuma, onay → karar
  - Kabul: Verilen analizdeki Epic ve gövde `{epic, agirlik:{A:2,B:1,C:0}}`, olunca POST /api/epic-tartis, beklenen 202 yanıtı ve mdk-epic betiği arka planda `tartis <no> --agirlik "A=2,B=1,C=0"` argümanlarıyla başlar; Verilen ×0 dışında tek persona, olunca POST /api/epic-tartis, beklenen 400; Verilen epic/<no>/tartisma.json durumu suruyor, olunca POST /api/epic-tartis, beklenen 409; Verilen PLAN'da Tartışma alanı olmayan ama epic/<no>/tartisma.json dosyası olan Epic, olunca GET /api/epic?no=<no>, beklenen yanıtın tartisma alanı dosyanın içeriğidir; Verilen tartisma.json durumu bitti ve Onay alanı olmayan Epic, olunca POST /api/karar `{epic, tur:'onay'}`, beklenen karar kaydı yazılır ve mdk-epic betiği `karar <no> onay` ile çağrılır; Verilen tartışması olmayan Epic, olunca POST /api/karar onay, beklenen mdk-epic betiği çağrılmaz; Verilen `karar` alt süreci çıkış 1 verir, olunca POST /api/karar onay, beklenen yanıt `{tamam:false, hata}` içerir.
  - Ne: `panel/sunucu.mjs:1236-1300`: `altSurec` ve `planOnayAl` yanına `epicTartisAl` eklenir. `yazmaIzni` ve JSON denetimi aynı kalıpla yapılır. `spawn` beklenmeden (`detached` değil, sunucu çocuğu) koşar. Epic başına tek koşu `Map` ile tutulur. Betik `MDK_EPIC_BETIK` ile değiştirilebilir. `panel/sunucu.mjs:1345-1365`: yönlendirme. `panel/sunucu.mjs:1575-1615` (/api/epic): `- Tartışma:` yoksa `epic/<no>/tartisma.json` okunur, aynı yol güvenliğiyle. `panel/sunucu.mjs:270-310` (/api/karar): `tur==='onay'` ve tartışma bitti ve onaysız ise `altSurec(betik, ['karar', no, 'onay'], 60000)`; başarısızsa hata döner. Kişiler `/api/durum` `personaTakim`'den gelir; yeni uç gerekmez.
  - Kapı: node test/sunucu-epic-tartis.test.mjs

- [ ] 370. Epic belgesi: kapalı turlar ve sade sentez
  - Kabul: Verilen üç turlu bitmiş tartışma, olunca tartismaHtml çizer, beklenen her tur open özniteliği olmayan bir wa-details içinde, özetinde tur adı ve mesaj sayısı vardır ve persona-balon sınıfı korunur; Verilen "## Sentez" altında 3 madde, "## Kritik cümleler" altında 2 alıntı ve "## Tahmini story listesi" altında 2 madde olan çözüm, olunca epicKararHtml çizer, beklenen sentez maddeleri ayrı listede, kritik cümleler persona adıyla .kritik-cumle öğelerinde ve yalnız 2 madde "Tahmini story listesi" altındadır; Verilen eski biçimli çözüm ("## Çözüm" ve "## Tahmini story listesi"), olunca epicKararHtml çizer, beklenen özet ve story listesi bugünkü gibi çıkar; Verilen durumu suruyor ve 2 turu olan tartışma, olunca tartismaHtml çizer, beklenen .tartisma-suruyor göstergesi "Tur 2 sürüyor" metnini içerir ve özet bölümüne persona mesajları dökülmez; Verilen durumu yetersiz tartışma, olunca tartismaHtml çizer, beklenen "Tartışma tamamlanamadı" uyarısı; Verilen personalar alanında carpan ve yuzde olan tartışma, olunca tartismaHtml çizer, beklenen her persona için "×N · %NN" ağırlık şeridi.
  - Ne: `uygulama/ekran/plan-gorunum.mjs:86-105` (`tartismaHtml`): tur başına `<wa-details summary="Tur adı · N mesaj">`; sürüyor ve yetersiz göstergesi; ağırlık şeridi. `uygulama/ekran/epic.mjs:104-140` (`cozumAyristir`): `Sentez`, `Kritik cümleler` ve `story` başlıkları ayrı ayrıştırılır. Turlardan özet üretme geri dönüşü yalnız `durum==='bitti'` iken çalışır. `uygulama/ekran/epic.mjs:134-185`: `tartismaOzetHtml` ve `epicKararHtml` sentezi ve kritik cümleleri çizer. Sınıflar korunur: `tartisma-ozet`, `Tartışma özeti`, `Tahmini story listesi`, `epic-onay`.
  - Kapı: node test/tartisma-gorunum.test.mjs

- [ ] 371. Epic ekranı: ağırlık formu, başlatma ve canlı izleme
  - Kabul: Verilen dört persona ve tartışması olmayan analizdeki Epic, olunca tartisFormHtml çizer, beklenen her persona için ×1, %25, − ve + düğmeleri ve "Personalarla tartıştır" düğmesi; Verilen hepsi ×1 ağırlık, olunca carpanDegis A için +1, beklenen A ×2 ve yüzdeler 40/20/20/20; Verilen A ×2, olunca tartisFormHtml çizer, beklenen A adının yazı boyu ×1 olanlardan 2pt büyüktür; Verilen A ×3, olunca carpanDegis +1, beklenen A ×3 kalır, Verilen A ×0, olunca carpanDegis −1, beklenen A ×0 kalır; Verilen ×0 dışında tek persona, olunca tartisFormHtml çizer, beklenen başlat düğmesi disabled ve "en az 2 persona" ipucu; Verilen tartisma durumu suruyor, olunca izlemeGerekli çağrılır, beklenen true, Verilen durum bitti ya da null, olunca izlemeGerekli, beklenen false; Verilen bitmiş ve onaysız tartışma, olunca tartisFormHtml önceki personalarla çizer, beklenen düğme metni "Yeniden tartıştır" ve çarpanlar önceki koşudakidir.
  - Ne: `uygulama/ekran/tartis-form.mjs` (yeni, saf işlevler): `yuzdeler(agirlik)` (en büyük kalan yöntemi, toplam 100), `carpanDegis(agirlik, ad, ±1)` (0–3 arası sınırlı), `tartisFormHtml(personalar, agirlik, {yeniden})`, `izlemeGerekli(tartisma)`. Yazı boyu `11pt + 2pt × (çarpan − 1)`; ×0 soluk ve üstü çizili. `uygulama/ekran/ekran.mjs:280-300`: analiz ya da tasarım aşamasında, onaysız Epic'in karar kutusunun üstüne form. Kişiler `/api/durum` `personaTakim`'den gelir. `uygulama/ekran/ekran.mjs:520-545`: −/+ ve başlat tıklamaları → `POST /api/epic-tartis`. `izlemeGerekli` true iken 3 sn'lik `setTimeout` döngüsü yalnız Epic belgesini yeniler, ekran değişince durur. `uygulama/ekran/stil.css:160-180`: form, çarpan rozeti ve sürüyor göstergesi.
  - Bağlı: 369, 370
  - İncele: evet
  - Kapı: node test/tartis-form.test.mjs

## Hazır çözüm
- **Ne arandı:** depoda tartışma başlatma, izleme ve ağırlık için var olan parçalar.
- **Ne bulundu:**
  - `epic-tartis.mjs` (3 tur, ilerledikçe json yazar, `--odak` ×3 ağırlık ve emniyet kuralı).
  - `mdk-epic tartis` ve `karar`.
  - `panel/sunucu.mjs` `planOnayAl` ve `altSurec`: alt süreçle mdk-epic koşturma kalıbı. Yeni uçlar bunu kopyalar.
  - `/api/karar` → is.md `## Kararlar`. Yeniden tartışmada not, personalara is.md üzerinden kendiliğinden ulaşır.
  - `plan-gorunum.mjs` `tartismaHtml` (balonlar) ve `epic.mjs` `cozumAyristir` / `epicKararHtml` (özet, story'ler, onay düğmeleri).
  - Persona listesi `/api/durum` `personaTakim`.
- **Neden yetmedi:**
  - Başlatma ucu ve formu yok.
  - Canlı okuma PLAN alanına bağlı, alan ise sonradan yazılıyor.
  - Ağırlık tek personaya ×3 ile sınırlı.
  - Onay kararı `karar` komutuna bağlanmıyor ve `plan-gonder` onayı denetlemiyor.
  - FSM yeniden tartışmaya izin vermiyor.
  - Çıktı biçimi uzun.
- **Dış araç yok;** yeni bağımlılık eklenmez.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 3, terim 1, durum 1 (adlar: −/+ çarpan düğmeleri, Personalarla tartıştır / Yeniden tartıştır; terim: çarpan; durum: tartışma sürüyor)
- Kod: dosya 9, satır ~700, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: persona seçimi ayrı onay kutusu değil, ×0 çarpanı. `--persona` ve `--odak` ağırlığa çevrilir, tek kavram kalır. Sonuç beş başlıktan üç ana bölüme iner. Yüzde hesabı epic-tartis'te ve tartis-form'da küçük bir kopya olarak kalır (tarayıcı modülü kökten içe aktaramaz).

## Notlar (yürütme ve doğrulama)
- **Kirli ağaç:** tartışma sürerken `epic/<no>/tartisma.json` commit edilmemiş durur. Bu sırada ana kopyada `mdk-adim` çıkış 4 verebilir. Bitince `mdk-epic tartis` commit eder. Bu kabul edildi; story'leri koştururken tartışma başlatma.
- **İlk gerçek deneme:** bu story'ler yazılınca Epic 80 geliştirme aşamasına geçer ve kendisi tartıştırılamaz. Deneme analizdeki başka bir Epic'te (ör. 81) yapılır.
- **Doğrulama:**
  1. Tam `node test/hepsi.mjs` yeşil olmalı.
  2. Paneli yeniden başlat: `node mdk-panel.mjs stop . 4747 && node mdk-panel.mjs start . 4747`.
  3. Uygulamada ağırlık formunun, canlı turların ve kapalı tur görünümünün ekran görüntüsünü al.
  4. Onayla → Epic tasarım aşamasına geçer; Reddet → Yeniden tartıştır → `tartisma-1.json` oluşur.
