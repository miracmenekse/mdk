# Epic 70 — Testler kullanıcının akışını bozmasın

## Context
Masaüstü uygulamasının 14 e2e testi `spawn(ELECTRON, ['.', --remote-debugging-port, --user-data-dir])` ile gerçek, görünür, 1440×900 bir pencere açıyor (`uygulama/ana.mjs:56-64`; test kipi yok). Pencere odağı çalıyor ve Dock'a simge ekliyor. `mdk-adim.mjs` her story'de hızlı regresyonu iki kez koşuyor (`mdk-adim.mjs:133-140`, `mdk-isci.mjs:115`) ve Electron testleri bu listede (`test/hepsi.mjs` YAVAS'ta değiller). Sonuç: her story koşusunda ekranda art arda pencereler açılıyor. Kullanıcı başka yere tıklayınca odak bağımlı testler (terminal-e2e, oturum-e2e, istek-e2e, pano-wa) oynak kırılıyor.

Hedef: kullanıcı çalışırken testler görünmez koşsun, odak ve Dock'a dokunmasın, gereksiz yere de hiç koşmasın.

Kararlar (sorulara yanıt gelmediği için önerilen varsayılanlar; onayda değiştirilebilir):
- **Gizleme:** `MDK_TEST_GIZLI=1` olunca pencere `showInactive` ile açılır; saydamlık 0, fare olaylarını geçirir, `focusable:false`, `skipTaskbar`, `backgroundThrottling:false`. macOS'ta `setActivationPolicy('accessory')` uygulanır (Dock simgesi yok, odak çalınmaz). `show:false` seçilmedi, çünkü gizli pencerede rAF, View Transitions ve xterm çizimi duraklayabilir.
- **Tam regresyon:** yalnız push öncesinde koşar (değişmiyor). Hızlı regresyonda Electron testleri yalnız story'nin `Ne:` yolları `uygulama/` altına dokunuyorsa koşar. Tam koşuda her zaman koşar ve sıralıdır (aynı anda tek pencere).
- **Yürütücü:** `test/` yürütücüye yasak, bu yüzden `test/` story'leri `Yürütücü: claude`. `uygulama/ana.mjs` ve `mdk-adim.mjs`/`mdk-isci.mjs` story'leri `opencode`.
- **Odak:** testler gerçek odak yerine CDP `Emulation.setFocusEmulationEnabled({enabled:true})` kullanır.
- **Görünür kip:** gerçek pencereyi görmek gerekirse `MDK_E2E_GORUNUR=1`.

## Story taslağı (PLAN.md biçiminde; onayda uygulama yazar)

- [ ] 293. Electron test kipi: görünmez, odak çalmayan pencere
  - Kabul: Verilen kullanıcı başka bir uygulamada yazıyor, olunca masaüstü uygulaması `MDK_TEST_GIZLI=1` ile açılıyor, beklenen ekranda pencere görünmez, öndeki uygulama değişmez, Dock'ta simge çıkmaz ve sayfa çizilmeye devam eder (`visibilityState` "visible", rAF çalışır). Verilen değişken verilmemiş, olunca uygulama açılıyor, beklenen bugünkü gibi normal, görünür pencere.
  - Ne: `uygulama/ana.mjs:1-64`. `MDK_TEST_GIZLI === '1'` ise `whenReady`'den önce `app.setActivationPolicy?.('accessory')` ve `app.dock?.hide()`. `BrowserWindow`'a `show:false, focusable:false, skipTaskbar:true, webPreferences.backgroundThrottling:false` eklenir. `ready-to-show`'da `setOpacity(0)`, `setIgnoreMouseEvents(true)`, `showInactive()`. Değişken yoksa davranış aynı kalır.
  - Kapı: `node test/uygulama-gizli-pencere.test.mjs` (Electron'u `MDK_TEST_GIZLI=1` ile açar. `lsappinfo front` önce ve sonra aynı olmalı. CDP ile `document.visibilityState==='visible'` olmalı ve rAF 1 sn içinde ≥ 5 kez çağrılmalı. macOS dışında ya da Electron ikilisi yoksa atlanır.)
  - Yürütücü: opencode

- [ ] 294. Ortak `electronAc()` yardımcısı + ilk 7 e2e testinin taşınması
  - Kabul: Verilen e2e testi `electronAc()` ile açılıyor, olunca test koşuyor, beklenen pencere görünmez kipte açılır (`MDK_TEST_GIZLI=1`), sayfa odak benzetimiyle "odakta" sayılır ve test eskisi gibi yeşil geçer. Verilen `MDK_E2E_GORUNUR=1`, olunca aynı test koşuyor, beklenen görünür pencere.
  - Ne: `test/yardim.mjs:90-140` içine `electronAc({ proje, env, kullanici })` eklenir. Görevi: port seçer, spawn eder, sayfayı bulur, `Runtime/Log.enable` ve `Emulation.setFocusEmulationEnabled` çağırır, wa bileşenleri için `:defined` bekler. `{ c, gonder, degerlendir, bekle, hatalar, kapat }` döner. Taşınacak testler: `test/uygulama-ekran-e2e`, `uygulama-istek-e2e`, `uygulama-oturum-e2e`, `uygulama-terminal-e2e`, `uygulama-gecis-e2e`, `uygulama-pano-wa`, `uygulama-wa-e2e` (`.test.mjs`). Odağa en bağımlı ve çizime duyarlı testler bunlar, bu yüzden önce taşınıyorlar.
  - Kapı: `node -e "const fs=require('fs');for(const f of ['ekran-e2e','istek-e2e','oturum-e2e','terminal-e2e','gecis-e2e','pano-wa','wa-e2e'])if(/spawn\(ELECTRON/.test(fs.readFileSync('test/uygulama-'+f+'.test.mjs','utf8')))throw f" && for f in ekran-e2e istek-e2e oturum-e2e terminal-e2e gecis-e2e pano-wa wa-e2e; do node test/uygulama-$f.test.mjs || exit 1; done`
  - Yürütücü: claude

- [ ] 295. Kalan 7 Electron testinin taşınması
  - Kabul: Verilen test klasöründe Electron açan 14 test, olunca hepsi koşuyor, beklenen hiçbiri `spawn(ELECTRON` kullanmaz, hepsi görünmez kipte açılır ve yeşil geçer.
  - Ne: `test/uygulama-epic-wa-e2e`, `uygulama-epic-karar`, `uygulama-etki-iframe`, `uygulama-modeller`, `uygulama-persona-stil`, `uygulama-kosu-ekran`, `uygulama-persona` (`.test.mjs`) içindeki açılış kodu `electronAc()` ile değiştirilir.
  - Kapı: `node -e "const fs=require('fs');const k=fs.readdirSync('test').filter(f=>f.endsWith('.test.mjs')&&/spawn\(ELECTRON/.test(fs.readFileSync('test/'+f,'utf8')));if(k.length)throw k" && for f in epic-wa-e2e epic-karar etki-iframe modeller persona-stil kosu-ekran persona; do node test/uygulama-$f.test.mjs || exit 1; done`
  - Yürütücü: claude

- [ ] 296. Hızlı regresyonda Electron testleri yalnız ilgili story'de
  - Kabul: Verilen story'nin `Ne:` yolları `uygulama/`'ya dokunmuyor, olunca hızlı regresyon koşuyor, beklenen Electron testleri "atlandı (e2e, ilgisiz)" diye geçilir ve hiç pencere açılmaz. Verilen yollar `uygulama/`'ya dokunuyor ya da tam koşu, olunca regresyon koşuyor, beklenen Electron testleri sıralı grupta (aynı anda tek pencere) koşar.
  - Ne: `test/hepsi.mjs:26-55`. `electronAc` kullanan test dosyaları E2E sayılır. `HEPSI_HIZLI=1` iken `HEPSI_YOLLAR` (virgüllü) içinde `uygulama/` yoksa E2E testleri atlanır. E2E her zaman SIRALI gruba konur.
  - Kapı: `node test/hepsi-e2e-sec.test.mjs` (geçici depoda sahte bir E2E testi ve sahte bir normal test bulunur. Önce `HEPSI_HIZLI=1 HEPSI_YOLLAR=panel/x.mjs` ile koşulur: E2E atlanmalı. Sonra `HEPSI_YOLLAR=uygulama/ana.mjs` ile koşulur: E2E koşmalı.)
  - Yürütücü: claude

- [ ] 297. Koşturucu, story'nin yollarını regresyona iletir
  - Kabul: Verilen story `Ne:` satırında `uygulama/ana.mjs:1-64` var, olunca `mdk-adim` ya da `mdk-isci` hızlı regresyonu başlatıyor, beklenen `HEPSI_YOLLAR=uygulama/ana.mjs` ortamda verilir. Verilen `Ne:` yolu yok, olunca regresyon başlıyor, beklenen `HEPSI_YOLLAR` boş kalır ve E2E atlanır.
  - Ne: `mdk-adim.mjs:133-140` ve `mdk-isci.mjs:110-120`. Adımın `Ne:` yollarını ayrıştıran var olan işlev (`mdk-bagimsiz.mjs`'teki yol ayrıştırıcı) yeniden kullanılır, sonuç `temizOrtam({ HEPSI_HIZLI:'1', HEPSI_YOLLAR })` ile verilir.
  - Kapı: `node test/hepsi-yollar.test.mjs` (sahte `test/hepsi.mjs` aldığı `HEPSI_YOLLAR`'ı dosyaya yazar. `mdk-adim` sahte opencode ile koşulur ve yazılan değer beklenen yol olmalı.)
  - Bağlı: 296
  - Yürütücü: opencode

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 1, durum 0 (adlar: MDK_E2E_GORUNUR — yalnız elle görünür pencere isteyene; MDK_TEST_GIZLI ve HEPSI_YOLLAR iç değişken)
- Kod: dosya 19, satır ~180, yeni dosya 3, yeni bağımlılık 0 (14 kopya açılış kodu silindiği için net satır azalır: ~−140)
- Sadeleştirme: Electron açılışı, CDP bağlantısı, `bekle`/`degerlendir` ve `:defined` beklemesi 14 testte kopyalanmış durumda. Hepsi tek `electronAc()` yardımcısında toplanır. Gizli kip varsayılan olur, kullanıcının bir şey ayarlaması gerekmez. Regresyon kapsamı da elle verilmez, koşturucu onu story'nin `Ne:` yollarından kendisi çıkarır.

## Sıra
293 → 294 → 295 (293'e bağlı). 296 → 297. 293 ile 296 paralel koşabilir.

## Doğrulama
- Her story'de kendi kapısı ve kapı sonrası hızlı regresyon.
- Epic sonunda elle kabul: kullanıcı başka bir uygulamada yazarken tam `node test/hepsi.mjs` 3 kez üst üste koşulur. Ekranda pencere belirmemeli, odak çalınmamalı, Dock'ta yeni simge görünmemeli ve üç koşu da yeşil geçmeli. `uygulama-oturum-e2e`'nin ara sıra "ilk oturum" adımında kırılması bu koşuda ayrıca izlenir.
- `uygulama-gecis-e2e`, `uygulama-terminal-e2e` ve `uygulama-pano-wa` gizli kipte geçmeli. Geçmezlerse 293'teki ayar (opacity yerine ekran dışı konum) düzeltilir.

## Hazır çözüm
- **Görünmez ama çizen pencere:** `showInactive()` + `setOpacity(0)` + `setIgnoreMouseEvents(true)` + `focusable:false` + `backgroundThrottling:false`, macOS'ta `setActivationPolicy('accessory')`. Pencere sistem için "görünür" sayıldığından rAF, View Transitions ve xterm çalışır. Kullanıcı pencereyi görmez, tıklaması da pencereye takılmaz.
- **Odak benzetimi:** CDP `Emulation.setFocusEmulationEnabled({enabled:true})` ile `focus()`/`activeElement`/`hasFocus()` gerçek odak olmadan çalışır; kullanıcının tıklaması testi bozmaz.
- **Tek açılış noktası:** `test/yardim.mjs` → `electronAc()`. 14 kopya açılış kodu tek yerde toplanır; gizli kip, odak benzetimi ve `:defined` beklemesi de oradan gelir.
- **Gereksiz koşu yok:** hızlı regresyonda E2E yalnız `uygulama/`'ya dokunan story'de koşar. Tam koşuda (push öncesi) her zaman ve sıralı koşar.
- **Kaçış:** `MDK_E2E_GORUNUR=1` ile eski görünür pencereye dönülür.
