# Epic 79 — Epic ekranı kararları uçtan uca ve Epic iptali

## Bağlam
Epic ekranındaki karar kutusundan gelen kararlar (Onayla, Reddet (not), Yorum, Figma'da çiz) bugün yalnız `etki/kararlar.jsonl`'a yazılıyor (`panel/karar.mjs kararEkle`). Bu kararları yalnız `karar-bekle` izleyicisi açık olan bir Claude oturumu görüyor. Kararın motor olayı yok, ekranda geçmişi yok, `epic/<no>/is.md`'ye yazılmıyor. Epic 77'deki yorum bu yüzden kayboldu. Epic'i iptal etmenin de yolu yok: `mdk-fsm.mjs`'de story için `iptal` durumu var ama onu üreten bir olay yok, Epic için ise ikisi de yok. Bu yüzden Epic 78'deki "sil" kararı uygulanamadı.

Kullanıcının verdiği kararlar:
- **İletim:** Epic'in Claude terminali uygulamada açıksa karar terminale (pty) yazılır. Kapalıysa karar "bekliyor" olarak kalır ve terminal bir sonraki açılışta iletilir. Terminalin görünmemesi sorunu ayrı bir Epic'in işi.
- **Red ve iptal ayrıdır.** Red yalnız nottur, Epic analizde kalır. İptal ayrı bir düğmedir, onay penceresi ister ve geri alınamaz.
- **İptal onay penceresi her zaman açılır.** Koşan bir story varsa pencere onu numarasıyla yazar. Kullanıcı kabul ederse:
  1. Koşu durdurulur.
  2. Kodu geri alınır (worktree ve dalı silinir).
  3. Story PLAN'dan silinir.
  4. Silinen her şey `epic/<no>/iptal/` altına kaydedilir (story metni ve yarım kodun yaması).
- **Biten story'ler olduğu gibi kalır.** `gecti` ya da `birlesti` olan story'nin ana dala girmiş kodu geri alınmaz. Yalnız bitmemiş story'ler iptal edilip silinir.
- **İptal edilen Epic** Epic listesinde soluk görünür, "İptal" rozeti taşır ve en altta durur. Arşivleyici onu da `PLAN-gecmis.md`'ye taşır.

## Senaryolar
Karar türleri, terminal açıkken:
1. **Yorum.** Verilen Epic 79'un terminali açık. Kullanıcı Yorum alanına "X'i de düşün" yazıp gönderir. Beklenen:
   - Tek commit'te `epic_karar_alindi` olayı yazılır ve `epic/79/is.md` sonundaki `## Kararlar` bölümüne `- 2026-12-11 14:03 · yorum: X'i de düşün` satırı eklenir.
   - Terminale `epic 79 yorum: X'i de düşün\r` yazılır ve `karar_iletildi` olayı düşer.
   - Ekrandaki Karar geçmişinde satır "İletildi" rozetiyle görünür.
2. **Red.** Verilen terminal açık. Kullanıcı not yazıp Reddet'e basar. Beklenen: olay yazılır, is.md'ye `red: <not>` eklenir, terminale `epic 79 red: <not>` gider. Epic'in durumu değişmez, analizde kalır.
3. **Onay.** Verilen terminal açık. Kullanıcı Onayla'ya basar. Beklenen: olay yazılır, is.md'ye `onay` satırı eklenir, terminale `epic 79 onay` gider. Epic'in durumunu kararın kendisi değiştirmez; bunu planlayıcının `mdk-figma-onay` akışı yürütür.
4. **Figma.** Verilen terminal açık. Kullanıcı "Figma'da çiz"e basar. Beklenen: olay yazılır, is.md'ye `figma` satırı eklenir, terminale `epic 79 figma` gider.

Terminal kapalıyken ve sonraki açılışta:

5. **Terminal kapalı.** Verilen Epic'in terminali kapalı. Dört karar türünden biri gelir. Beklenen:
   - Olay ve is.md satırı yine yazılır.
   - Ekranda satır "Bekliyor" rozetiyle görünür.
   - Epic listesinde "Karar bekliyor" rozeti çıkar.
6. **Yeni oturum açılışı.** Verilen bekleyen 2 karar var. Kullanıcı yeni oturum açar. Beklenen: bekleyen kararlar açılış istemine eklenir (`Bekleyen kararlar:` satırları) ve ikisi için de `karar_iletildi` yazılır.
7. **Devam (`--resume`) açılışı.** Verilen bekleyen 1 karar var. Kullanıcı oturumu sürdürür. Beklenen: karar spawn'dan hemen sonra yazılmaz, pty'den ilk veri geldiğinde yazılır, ardından `karar_iletildi` düşer. Sahte pty ile sınanır.

Çift iletim, motor ve geçersiz istekler:

8. **Çift iletim yok.** Verilen karar terminale iletildi (`iletildi`) ve aynı oturumda `karar-bekle` Monitor'ü çalışıyor. Beklenen: `karar-bekle` aynı `ts`'li kararı basmaz, çünkü olay durumunda `iletildi` olan kayıtları atlar.
9. **Motor geçmişi.** Verilen olay günlüğünde Epic 79 için 3 `epic_karar_alindi` ile 1 `karar_iletildi` var. Bu durumdan `indirge` olunca, beklenen `epicler[79].kararlar` 3 kayıttır ve biri `iletildi`. `/api/epic?no=79` yanıtı `kararlar` alanını taşır.
10. **İptal Epic'e karar.** Verilen Epic iptal edilmiş. `/api/karar` ile karar gönderilir. Beklenen: 404 ve "Epic yok, tamamlanmış ya da iptal" iletisi.

İptal senaryoları:

11. **Koşu yok.** Verilen Epic 78'in koşan story'si yok. Kullanıcı "Epic'i iptal et"e basar. Beklenen:
    - Onay penceresi açılır. Kullanıcı kabul edince tek commit'te `epic_iptal_edildi` ve bitmemiş her story için `story_iptal_edildi` yazılır.
    - Bitmemiş story blokları PLAN'dan silinir ve `epic/78/iptal/storyler.md`'ye taşınır. PLAN'da `- Durum: iptal` yazılır.
    - Epic listede soluk görünür, "İptal" rozetiyle en altta durur.
12. **Koşan story var.** Verilen Epic X'in story 355'i koşuyor ve başka bir Epic'in story 360'ı da koşuyor. Kullanıcı iptale basar. Beklenen:
    - Pencerede "Story 355 koşuyor: durdurulacak, kodu geri alınıp silinecek" yazar.
    - Kullanıcı kabul edince yalnız 355 durur; 360 koşmaya devam eder.
    - `mdk/355` dalının ana dala göre farkı `epic/X/iptal/355.patch`'e yazılır, worktree ve dal silinir, sonra Epic iptal edilir.
13. **Vazgeçme.** Verilen onay penceresi açık. Kullanıcı Vazgeç'e basar. Beklenen: hiçbir olay yazılmaz ve koşu sürer.
14. **Biten story korunur.** Verilen Epic'te story 350 `birlesti`, 351 `bekliyor`. Epic iptal edilir. Beklenen: 350'nin bloğu ve kodu yerinde kalır; 351 silinip kayda taşınır. Epic `tamamlandi`'ya dönmez, `iptal` kalır.
15. **Arşiv.** Verilen `- Durum: iptal` olan ve story'si olmayan bir Epic var. Arşivleyici koşar. Beklenen: Epic `PLAN-gecmis.md`'ye taşınır.
16. **Koruma.** Verilen planlayıcı oturumu `node mdk-epic.mjs iptal 78` koşmaya çalışır. Beklenen: `mdk-koruma` reddeder; iptal yalnız kullanıcıdan gelir. Panel yolu ve elle terminal açıktır.
17. **Geçersiz iptal.** Verilen Epic zaten iptal ya da tamamlanmış. `iptal` istenir. Beklenen: motor reddeder ("epic N: iptal → iptal izinli değil") ve hiçbir dosya değişmez.

## Story'ler
Numaralar geçicidir; kesin numaraları onaydan sonra uygulama verir. (Yeniden sunum: Sadelik öngörüsü kancanın istediği biçime getirildi; story içerikleri değişmedi.)

- [ ] 355. Motor: Epic kararı, iletim ve iptal olayları
  - Kabul: Verilen olay günlüğü, olunca `indirge` koşar, beklenen sonuç senaryo 9, 14 ve 17'deki durumdur: `epicler[n].kararlar` dizisi `[{ts,tur,metin,iletildi}]`; `iptal` Epic'e `story_gecti` gelince Epic `iptal` kalır; `iptal → iptal` geçişi reddedilir. Ayrıca `panel/plan.mjs epicDurum`, `- Durum: iptal` ve bütün adımları bitmiş bir kategori için `iptal` döner.
  - Ne: `mdk-fsm.mjs:5-90`:
    - `EPIC_GECIS`'e `iptal` eklenir. `EPIC_IZIN`'de `arsiv` dışındaki terminal olmayan her durumdan (`tamamlandi` hariç) `iptal`'e geçilebilir; `iptal: new Set()`.
    - `PLAN_DURUM.iptal = 'iptal'`.
    - `HEDEF`'e şunlar eklenir: `epic_karar_alindi: null`, `karar_iletildi: null`, `epic_iptal_edildi: 'iptal'`, `story_iptal_edildi: 'iptal'`.
  - `mdk-fsm.mjs:105-230` indirgeyici:
    - `epic_karar_alindi` olayı `epic.kararlar`'a `{ts,tur,metin,iletildi:false}` ekler.
    - `karar_iletildi {no,ts}` olayı eşleşen kaydı `iletildi:true` yapar.
    - `epic_iptal_edildi` olayı Epic'i `iptal` yapar.
    - `story_iptal_edildi` olayı yalnız terminal olmayan story'yi iptal eder.
    - `epicTamam`, `iptal` olan Epic'e dokunmaz.
    - `mdk-fsm.mjs:233-290` `gecisDenetle`: iki kayıt olayı yalnız Epic varken geçer.
  - `panel/plan.mjs:163-170`: `epicDurum` önce `kat.durum === 'iptal'`'e bakar.
  - Kapı: `node test/epic-iptal-fsm.test.mjs`. Senaryo 9, 14 ve 17 elle kurulan olay dizileriyle denetlenir; ayrıca `epicDurum({durum:'iptal', adimlar:[{bitti:true}]}) === 'iptal'` denetlenir.

- [ ] 356. Sunucu: karar olayı ve is.md kaydı, iletim kaydı, çift iletim önlemi
  - Bağlı: 355
  - Kabul: Senaryo 1-5'in sunucu yanı ile 8 ve 10. Verilen geçici bir depo ve Epic, olunca `/api/karar`'a `{epic, tur:'yorum', metin}` gönderilir, beklenen:
    - Tek yeni commit'te `.mdk/olaylar.jsonl`'a `epic_karar_alindi` yazılır ve `epic/<no>/is.md` sonunda `## Kararlar` altında bir satır olur. Bölüm yoksa açılır.
    - `/api/karar-iletildi {epic, ts}` `karar_iletildi` yazar.
    - `/api/epic?no=` `kararlar` döner.
    - İptal Epic'e karar 404 alır.
    - `karar-bekle --bir-kez` `iletildi` olan kaydı basmaz.
  - Ne:
    - `panel/karar.mjs:1-60`: saf `isMdKararSatiri(metin, karar)` yardımcısı eklenir. Satır biçimi `- YYYY-AA-GG SS:DD · tur[: metin]` olur, yeni satırlar boşluğa düzleşir.
    - `panel/sunucu.mjs:178-265` `kararAl`:
      - `tamamlandi` gibi `iptal` de reddedilir.
      - `kararEkle` sonrası `yazVeUygula(kok, {tur:'epic_karar_alindi', varlik:'epic', veri:{no, tur, metin, ts}}, {ekYollar:['epic/<no>/is.md'], yaz})` çağrılır; `yaz`, is.md'ye satırı ekler.
      - Adım (`no`) kararları bugünkü gibi kalır.
    - `panel/sunucu.mjs:1140-1150`: `POST /api/karar-iletildi` yolu eklenir; aynı yazma izni ve JSON denetimi uygulanır.
    - `panel/sunucu.mjs:1362-...`: `/api/epic` yanıtına `kararlar` (olay durumundan) eklenir.
    - `karar-bekle.mjs:24-40` `tara`: `indirge(olaylariOku(kok).olaylar)` ile `iletildi` olan `(epic, ts)` çiftleri atlanır; işaret yine ilerler.
  - Kapı: `node test/epic-karar-olay.test.mjs`. Geçici depoda sunucu başlatılır. Dört karar türü için olay, commit sayısı ve is.md satırı, iletildi yolu, `/api/epic` alanı, iptal Epic'e 404 ve `karar-bekle --bir-kez` çıktısı denetlenir.

- [ ] 357. Ekran: karar geçmişi ve terminale iletim
  - Bağlı: 356
  - Kabul: Senaryo 1-7'nin ekran yanı.
    - Verilen terminal açık, olunca karar gönderilir, beklenen:
      - `mdk.terminal.yaz({epic, veri:'epic <no> <tur>[: metin]\r'})` çağrılır.
      - Ardından `/api/karar-iletildi` çağrılır.
      - Geçmişte "İletildi" görünür.
    - Terminal kapalıyken yazma olmaz ve geçmişte "Bekliyor" görünür.
    - Yeni oturum açılışında bekleyen kararlar istemin sonuna eklenir.
    - `devam` açılışında kararlar `terminal.veri` ile gelen ilk parçadan sonra yazılır.
    - Liste öğesinde bekleyen karar varsa "Karar bekliyor" rozeti çıkar.
  - Ne:
    - `uygulama/ekran/epic.mjs:110-130`, 133-136 ve 294-345: saf `kararGecmisiHtml(kararlar)` eklenir: zaman · tür · metin · rozet; boşsa "Karar yok". Bu HTML karar bölümüne konur.
    - `epicListesi`'ne `kararBekliyor` eklenir; rozeti `epicListeHtml` çizer.
    - Saf `kararSatiri(epic, karar)` eklenir; çıktısı `karar-bekle` ile aynı biçimdedir.
    - `uygulama/ekran/ekran.mjs:340-360`, 436-460 ve 602-625:
      - Karar başarıyla kaydedilince `mdk.terminal.tampon({epic}).acik` ise terminale yazılır ve iletildi işaretlenir.
      - `oturumBaslat` yeni açılışta bekleyenleri isteme ekler. `devam` açılışında bekleyenler ilk veri parçasında bir kez yazılır.
  - Kapı: `node test/epic-karar-iletim.test.mjs`. Sahte `mdk` köprüsü (api, terminal.yaz, tampon, veri, ac kaydı) ve sahte DOM ile ekran modülü koşulur. Senaryo 1, 5, 6 ve 7 denetlenir; `kararGecmisiHtml` çıktısındaki rozetler de denetlenir.

- [ ] 358. İptal çekirdeği: `mdk-iptal.mjs`, CLI, arşiv, koruma
  - Bağlı: 355
  - Kabul: Senaryo 11 (motor yanı), 14, 15, 16 ve 17.
    - Verilen geçici bir depo ve story'leri `birlesti` ile `bekliyor` olan bir Epic var. `epicIptal(kok, no)` çağrılınca beklenen:
      - Tek commit oluşur.
      - Olaylar `story_iptal_edildi` × bekleyenler ve `epic_iptal_edildi` olur.
      - PLAN'da yalnız biten story kalır ve `- Durum: iptal` yazılır.
      - `epic/<no>/iptal/storyler.md` silinen blokları içerir.
    - Koşan (`kosuyor`) story varken red verilir: "önce koşuyu durdur".
    - `arsivle`, `- Durum: iptal` olan story'siz Epic'i taşır.
    - `mdk-koruma` `mdk-epic.mjs iptal 3`'ü reddeder.
  - Ne:
    - Yeni `mdk-iptal.mjs` (~90 satır) `export async function epicIptal(kok, no)` sağlar:
      - İndirgenmiş durum denetlenir.
      - Bitmemiş story blokları `adimBlogu` (`mdk-ortak.mjs`) ile toplanır.
      - `yazVeUygula` (`mdk-motor.mjs`) ile `yaz` içinde kayıt dosyası yazılır ve PLAN'dan bloklar silinir.
      - `ekYollar:['epic/<no>/iptal']` verilir.
      - Story olayları önce, Epic olayı sonra gelir.
    - `mdk-epic.mjs:400-470`: `iptal <no>` komutu `epicIptal`'i çağırır.
    - `mdk-arsiv.mjs:28-52`: bölümde `- Durum: iptal` varsa `bitmis` sayılır; adımsız olsa da taşınır.
    - `mdk-koruma.mjs:24`: kalıba `iptal` eklenir.
  - Kapı: `node test/epic-iptal.test.mjs`. Geçici git deposunda göç + PLAN + olaylar kurulur. Senaryo 11, 14, 15, 16 ve 17 denetlenir; kayıt dosyasının içeriği de denetlenir.

- [ ] 359. Koşu: tek story durdurma, kodu yama olarak saklama, iptal yolu
  - Bağlı: 358
  - Kabul: Senaryo 12'nin koşu yanı. Verilen sahte `mdk-isci` ile iki story (355, 360) koşuyor, olunca `kosu.durdurNo([355])` çağrılır, beklenen:
    - Yalnız 355'in süreci öldürülür; 360 `calisanlar`'da kalır.
    - `mdk/355` dalının `git diff <ana>...mdk/355` çıktısı `epic/<epic>/iptal/355.patch`'e yazılır.
    - Worktree ve dal silinir; `uzlastir` story'yi `bekliyor`'a döndürür.
    - `/api/epic-iptal {epic}` `epicIptal`'i çağırır ve sonucu döner.
    - Koşan story varken çağrılırsa 409 döner.
  - Ne:
    - `uygulama/kosu.mjs:340-410`:
      - `durdurNo(nolar)` eklenir: yalnız seçilen `calisanlar` öldürülür, `sira`'dan çıkarılır.
      - Kapanış beklendikten sonra her story için koşu kaydından (`kosuKayitlari`, `mdk-uzlas.mjs`) `dal`/`worktree` okunur.
      - Yama `epic/<epic>/iptal/<no>.patch`'e yazılır.
      - `uzlastir(kok)` çağrılır; ardından `git branch -D mdk/<no>` yapılır.
      - Koşu kaydı yoksa (`MDK_ANA_KOPYA=1` ile ana kopyada koşu) durdurulur, yama alınmaz ve uyarı döner. Yürütücü önce `mdk-adim.mjs`'in sinyalde çalışma kopyasını nasıl bıraktığını okur ve bunu kodda yorum olarak belirtir.
    - `uygulama/ana.mjs:128-131` ve `uygulama/preload.cjs:38-42`: `kosu:durdurNo` IPC'si eklenir.
    - `panel/sunucu.mjs`: `POST /api/epic-iptal` yolu eklenir.
  - Kapı: `node test/kosu-durdur-no.test.mjs`. Geçici depo + gerçek `git worktree` + sahte işçi (uyuyan süreç ve koşu kaydı) kurulur. Seçici durdurma, yama dosyası, dal ve worktree silinmesi, 360'ın sürmesi ve `/api/epic-iptal` 409/200 denetlenir.

- [ ] 360. Ekran: "Epic'i iptal et" düğmesi, onay penceresi, soluk liste
  - Bağlı: 357, 359
  - Kabul: Senaryo 11-13'ün ekran yanı.
    - Verilen Epic'in story 355'i `mdk.kosu.durum().calisanlar` içinde, olunca iptal düğmesine basılır, beklenen: pencere metninde "Story 355 koşuyor" yazar.
    - Kabulde sıra şöyledir: `kosu.durdurNo([355])`, sonra `/api/epic-iptal`.
    - Vazgeçte hiçbir API çağrılmaz.
    - Koşu yokken pencere yine açılır ve yalnız `/api/epic-iptal` çağrılır.
    - Listede `durum:'iptal'` Epic `iptal` sınıfıyla soluk görünür, "İptal" rozeti taşır ve sıralamada en sondadır.
    - İptal Epic'te karar kutusu ve iptal düğmesi çizilmez.
  - Ne:
    - `uygulama/ekran/epic.mjs:20-27` ve 110-136: `epicAsamasi` `iptal`'i `tamamlandi`'dan önce döner. `epicListesi` iptalleri sona sıralar. `epicListeHtml` sınıf ve rozeti çizer. Saf `iptalOnayMetni(calisanNolar)` eklenir. `epicKararHtml`'e `data-epic-iptal` düğmesi (variant danger) eklenir.
    - `uygulama/ekran/ekran.mjs:436-460`: `wa-dialog` (onay/vazgeç) açılır ve yukarıdaki sıra uygulanır.
    - `uygulama/ekran/stil.css`: `.epic-sec.iptal { opacity:.5 }` eklenir.
  - Kapı: `node test/epic-iptal-ui.test.mjs`. Sahte köprü (`kosu.durum`, `kosu.durdurNo`, `api` çağrı sırası) ve sahte DOM ile pencere metni, kabul/vazgeç sırası, liste sınıfı, rozet ve sıralama denetlenir.
  - İncele: evet

## Hazır çözüm
- **Ne arandı:**
  - Depoda: karar iletimi (`karar-bekle.mjs`, `panel/karar.mjs`), terminale yazma (`uygulama/terminal.mjs yaz/acikMi`), koşu durdurma (`uygulama/kosu.mjs durdur`), ölü worktree temizliği (`mdk-uzlas.mjs uzlastir`), tek commit'li olay yazımı (`mdk-motor.mjs yazVeUygula`), story `iptal` durumu (`mdk-fsm.mjs STORY_IZIN`), story bloğu okuma (`mdk-ortak.mjs adimBlogu`), arşivleyici (`mdk-arsiv.mjs`).
  - Dışarıda: Electron/node-pty'de çalışan bir oturuma mesaj enjekte etme kalıbı (pty `write` + `\r`). Bu standart bir yol; ek kütüphane gerekmiyor.
- **Ne bulundu ve kullanılacak:** `terminal.yaz`, `yazVeUygula` (`ekYollar` ile is.md ve iptal kaydı aynı commit'e girer), `uzlastir` + koşu kaydı (`dal`, `worktree`), `adimBlogu`, `kararEkle` (jsonl geriye uyum için kalır), `gecisDenetle` deseni.
- **Neden yetmedi:**
  - Karar için motor olayı ve geçmişi yok.
  - `kosu.durdur()` bütün koşuları öldürür; tek story durdurma yok.
  - `uzlastir` yalnız ölü koşunun worktree'sini siler; kodu saklamaz, dalı silmez.
  - Story'yi `iptal`'e götüren olay yok.
  - Arşivleyici adımsız ya da iptal Epic'i taşımaz.
  - `karar-bekle` iletilmiş kararı bilmez, bu yüzden aynı karar iki kez gelir.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 1, durum 1 (adlar: "Epic'i iptal et" düğmesi + onay penceresi; terim "İptal"; Epic durumu `iptal`; Karar geçmişi satırlarında "İletildi"/"Bekliyor" rozeti ve listede "Karar bekliyor" rozeti mevcut karar kutusunun parçası)
- Kod: dosya 14, satır ~500, yeni dosya 1 (`mdk-iptal.mjs`), yeni bağımlılık 0
- Sadeleştirme: iptal mantığı tek işlevde (`epicIptal`), CLI ve sunucu onu çağırır; karar iletimi mevcut `terminal.yaz` + `yazVeUygula` ile, yeni kanal yok; olay günlüğü doğruluk kaynağı, `etki/kararlar.jsonl` yalnız geriye uyum için kalır ve tüm oturumlar uygulama terminaline geçince kaldırılabilir (ayrı iş). Doğrulama: her story kapısı, Epic sonunda tam `node test/hepsi.mjs`, gerçek uygulamada yorum iletimi ve deneme Epic iptali ekran görüntüsüyle.
