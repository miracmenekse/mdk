# claudemni yaptığı tesler bilgisayarı kullanılmaz bırakıyor. bunu değiştireceğiz. kişinin normal akışını bozamayız. yapılacaklar  listesine al



Kaynak: yapılacaklar #18 (panelden).

## Hazır çözüm
- **Görünmez ama çizen pencere:** `showInactive()` + `setOpacity(0)` + `setIgnoreMouseEvents(true)` + `focusable:false` + `backgroundThrottling:false`, macOS'ta `setActivationPolicy('accessory')`. Pencere sistem için "görünür" sayıldığından rAF, View Transitions ve xterm çalışır. Kullanıcı pencereyi görmez, tıklaması da pencereye takılmaz.
- **Odak benzetimi:** CDP `Emulation.setFocusEmulationEnabled({enabled:true})` ile `focus()`/`activeElement`/`hasFocus()` gerçek odak olmadan çalışır; kullanıcının tıklaması testi bozmaz.
- **Tek açılış noktası:** `test/yardim.mjs` → `electronAc()`. 14 kopya açılış kodu tek yerde toplanır; gizli kip, odak benzetimi ve `:defined` beklemesi de oradan gelir.
- **Gereksiz koşu yok:** hızlı regresyonda E2E yalnız `uygulama/`'ya dokunan story'de koşar. Tam koşuda (push öncesi) her zaman ve sıralı koşar.
- **Kaçış:** `MDK_E2E_GORUNUR=1` ile eski görünür pencereye dönülür.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 1 · kod ~180 satır, +3 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 1, durum 0 (adlar: MDK_E2E_GORUNUR — yalnız elle görünür pencere isteyene; MDK_TEST_GIZLI ve HEPSI_YOLLAR iç değişken)
- Kod: dosya 19, satır ~180, yeni dosya 3, yeni bağımlılık 0 (14 kopya açılış kodu silindiği için net satır azalır: ~−140)
- Sadeleştirme: Electron açılışı, CDP bağlantısı, `bekle`/`degerlendir` ve `:defined` beklemesi 14 testte kopyalanmış durumda. Hepsi tek `electronAc()` yardımcısında toplanır. Gizli kip varsayılan olur, kullanıcının bir şey ayarlaması gerekmez. Regresyon kapsamı da elle verilmez, koşturucu onu story'nin `Ne:` yollarından kendisi çıkarır.

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 19→3, satır ~180→46, yeni dosya 3→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 1, durum 0 (adlar: MDK_E2E_GORUNUR — yalnız elle görünür pencere isteyene; MDK_TEST_GIZLI ve HEPSI_YOLLAR iç değişken)
