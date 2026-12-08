# Epic 70 — Testler kullanıcının akışını bozmasın (düzeltilmiş plan)

## Context
Epic 70 onaylıydı. Story 293 bitti: `uygulama/ana.mjs:22-27` `MDK_TEST_GIZLI` ile macOS'ta gizli kip açıyor. 294–297 PLAN.md'de (`PLAN.md:1094-1121`) bekliyor. Bugünkü kod okununca üç eksik çıktı:

1. **Linux'ta (bu WSL makinesi) hiçbir şey sınanmıyor.** 16 Electron testinin hepsi `process.platform !== 'darwin'` olunca atlanıyor. `uygulama/node_modules/electron/dist/electron` Linux ikilisi (v45.6.1) burada duruyor ve WSLg (`DISPLAY=:0`) açık. Yani testler açılırsa pencereleri kullanıcının Windows masaüstüne düşer. 293'ün yöntemi Linux'ta işlemez. `electron.d.ts` şunu söylüyor: `setOpacity` "On Linux, does nothing", `focusable:false` ise Linux'ta "always stay on top in all workspaces". Bugünkü ayarla Linux'ta açmak durumu kötüleştirir.
2. **Plandan sonra 16. bir test eklendi:** `test/uygulama-pano-ek-e2e.test.mjs`. 295'in kapısı bu dosya ve bilerek kendi açılışını yapan `test/uygulama-gizli-pencere.test.mjs` yüzünden kırmızı kalırdı.
3. **296'nın E2E tanımı eksik:** yalnız `electronAc` arıyor, `uygulama-gizli-pencere` her hızlı regresyonda koşmaya devam ederdi.

Kullanıcının kararları: Linux da desteklenecek, `pano-ek-e2e` 295'e girecek (`gizli-pencere` hariç tutulacak), düzeltmeler onaylı story'lerin üstüne yapılacak (yeni story açılmayacak).

**Uygulama yolu (önemli):** `mdk-epic.mjs plan-onay` (`mdk-epic.mjs:257-280`, `mdk-plan-onay.mjs:68-85`) yalnız ekler ve numarası en büyük numaradan (345) küçük ya da eşit olan her story'yi "story numarası çakışıyor" diye reddeder. Bu yüzden 294–296'yı uygulamanın "Planı onayla" düğmesi güncelleyemez. Bu plan onaylanınca, aşağıdaki metni PLAN.md'deki 294, 295 ve 296 bloklarının üstüne **Claude elle yazar**. `Kabul onayı: evet` satırları kalır. Sonra commit edilir ve 294 koşturulur. 293 ve 297 değişmez.

## Story taslağı (PLAN.md'deki 294–296'nın yerine geçer)

- [ ] 294. Ortak `electronAc()` yardımcısı, Linux gizli kipi ve ilk 7 e2e testinin taşınması
  - Kabul: Verilen e2e testi `electronAc()` ile açılıyor, olunca test macOS'ta ya da Linux'ta (WSLg) koşuyor, beklenen pencere ekranda hiç görünmez, odak çalınmaz, sayfa odak benzetimiyle "odakta" sayılır ve test eskisi gibi yeşil geçer. Verilen Linux'ta `MDK_TEST_GIZLI=1`, olunca uygulama açılıyor, beklenen pencere ekran dışı çizimle (offscreen) açılır, `isVisible()` false olur, sayfada `visibilityState==='visible'` olur ve rAF çalışır. Verilen `MDK_E2E_GORUNUR=1`, olunca aynı test koşuyor, beklenen görünür pencere.
  - Ne: `uygulama/ana.mjs:22-27` ve pencerenin kurulduğu `BrowserWindow` bloğu. Linux'ta gizli kip `show:false`, `skipTaskbar:true` ve `webPreferences.offscreen:true` kullanır. `setOpacity`, `focusable:false` ve `showInactive` yalnız `darwin`/`win32`'de uygulanır, çünkü `focusable:false` Linux'ta pencereyi her şeyin üstüne sabitler. Gizli kipte ana süreç stdout'a bir kez `MDK_GIZLI offscreen=<bool> gorunur=<bool>` basar. `test/yardim.mjs:89-91` arasına `electronAc({ proje, env, kullanici })` eklenir:
    - Platforma göre ikiliyi seçer: `Electron.app/.../MacOS/Electron` ya da `dist/electron`. İkili yoksa `null` döner, test atlar.
    - Linux'ta `--no-sandbox` ekler.
    - `MDK_E2E_GORUNUR!=='1'` ise `MDK_TEST_GIZLI=1` verir.
    - Port seçer, spawn eder, sayfayı bulur, `Runtime/Log.enable` ve `Emulation.setFocusEmulationEnabled({enabled:true})` çağırır, `:defined` bekler.
    - `{ c, gonder, degerlendir, bekle, hatalar, kapat, cikti }` döner.

    `test/uygulama-gizli-pencere.test.mjs` Linux dalı kazanır. Orada `lsappinfo` yerine stdout'taki `MDK_GIZLI offscreen=true gorunur=false` ile `visibilityState` ve rAF ≥ 5/sn denetlenir. Taşınacak testler: `test/uygulama-ekran-e2e`, `uygulama-istek-e2e`, `uygulama-oturum-e2e`, `uygulama-terminal-e2e`, `uygulama-gecis-e2e`, `uygulama-pano-wa`, `uygulama-wa-e2e` (`.test.mjs`). Platform atlaması `darwin`'e değil ikilinin varlığına bağlanır.
  - Kapı: `node -e "const fs=require('fs'),{spawnSync}=require('child_process');const L=['gizli-pencere','ekran-e2e','istek-e2e','oturum-e2e','terminal-e2e','gecis-e2e','pano-wa','wa-e2e'];for(const f of L.slice(1))if(/spawn\(ELECTRON/.test(fs.readFileSync('test/uygulama-'+f+'.test.mjs','utf8')))throw new Error('taşınmadı: '+f);for(const f of L){const r=spawnSync(process.execPath,['test/uygulama-'+f+'.test.mjs'],{encoding:'utf8',timeout:300000});const o=(r.stdout||'')+(r.stderr||'');if(r.status!==0)throw new Error(f+' kırmızı\n'+o.slice(-2000));if(/atlandı/.test(o))throw new Error(f+' atlandı: bu makinede ikili var, koşmalı')}"`
  - Yürütücü: claude

- [ ] 295. Kalan 8 Electron testinin taşınması
  - Kabul: Verilen test klasöründe Electron açan testler, olunca hepsi koşuyor, beklenen `uygulama-gizli-pencere` dışında hiçbiri `spawn(ELECTRON` kullanmaz, hepsi gizli kipte açılır, bu makinede atlanmaz ve yeşil geçer.
  - Ne: `test/uygulama-epic-wa-e2e`, `uygulama-epic-karar`, `uygulama-etki-iframe`, `uygulama-modeller`, `uygulama-persona-stil`, `uygulama-kosu-ekran`, `uygulama-persona`, `uygulama-pano-ek-e2e` (`.test.mjs`) içindeki açılış kodu `electronAc()` ile değiştirilir.
  - Kapı: `node -e "const fs=require('fs'),{spawnSync}=require('child_process');const k=fs.readdirSync('test').filter(f=>f.endsWith('.test.mjs')&&f!=='uygulama-gizli-pencere.test.mjs'&&/spawn\(ELECTRON/.test(fs.readFileSync('test/'+f,'utf8')));if(k.length)throw new Error('taşınmadı: '+k);for(const f of ['epic-wa-e2e','epic-karar','etki-iframe','modeller','persona-stil','kosu-ekran','persona','pano-ek-e2e']){const r=spawnSync(process.execPath,['test/uygulama-'+f+'.test.mjs'],{encoding:'utf8',timeout:300000});const o=(r.stdout||'')+(r.stderr||'');if(r.status!==0)throw new Error(f+' kırmızı\n'+o.slice(-2000));if(/atlandı/.test(o))throw new Error(f+' atlandı')}"`
  - Bağlı: 294
  - Yürütücü: claude

- [ ] 296. Hızlı regresyonda Electron testleri yalnız ilgili story'de
  - Kabul: Verilen story'nin `Ne:` yolları `uygulama/`'ya dokunmuyor, olunca hızlı regresyon koşuyor, beklenen Electron testleri (`uygulama-gizli-pencere` dahil) "atlandı (e2e, ilgisiz)" diye geçilir ve hiç pencere açılmaz. Verilen yollar `uygulama/`'ya dokunuyor ya da tam koşu, olunca regresyon koşuyor, beklenen Electron testleri sıralı grupta (aynı anda tek pencere) koşar.
  - Ne: `test/hepsi.mjs:26-55`. İçeriği `electronAc` ya da `spawn(ELECTRON` geçen test dosyaları E2E sayılır. `HEPSI_HIZLI=1` iken `HEPSI_YOLLAR` (virgüllü) içinde `uygulama/` yoksa E2E testleri atlanır. E2E her zaman SIRALI gruba konur.
  - Kapı: `node test/hepsi-e2e-sec.test.mjs` (geçici depoda iki sahte E2E testi bulunur, biri `electronAc` biri `spawn(ELECTRON` içerir. Bir de normal test vardır. Önce `HEPSI_HIZLI=1 HEPSI_YOLLAR=panel/x.mjs` ile koşulur: iki E2E de atlanmalı, normal test koşmalı. Sonra `HEPSI_YOLLAR=uygulama/ana.mjs` ile koşulur: ikisi de koşmalı.)
  - Yürütücü: claude

(297 aynen kalır: `Bağlı: 296`, `Yürütücü: opencode`.)

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 1, durum 0 (adlar: MDK_E2E_GORUNUR. MDK_TEST_GIZLI, HEPSI_YOLLAR ve MDK_GIZLI çıktı satırı iç ayrıntı)
- Kod: dosya 21, satır ~210, yeni dosya 2, yeni bağımlılık 0. 15 kopya açılış kodu silindiği için net satır azalır, yaklaşık −150.
- Sadeleştirme: platform seçimi, sandbox bayrağı, gizli kip ve odak benzetimi tek `electronAc()` içinde. Testler platform bilgisi taşımaz.

## Sıra
294 → 295. 296 → 297. 294 ile 296 farklı dosyalarda, paralel koşabilir.

## Doğrulama
- Her story kendi kapısıyla, ardından kapı sonrası hızlı regresyonla sınanır. 294 ve 295'in kapıları "atlandı" çıktısını kırmızı sayar, yani bu makinede gerçekten koşmak zorundalar.
- **İlk gerçek Linux koşusu:** bu testler WSL'de ilk kez koşacak. Bu epic'le ilgisiz platform kırıkları çıkabilir: node-pty'nin Electron için derlenmemiş olması, kabuk farkları, yazı tipi ölçüleri. Böyle bir test Linux'ta açık gerekçeyle (`atlandı (linux: <neden>)`) atlanır ve kapı listesinden çıkarılır. Bu, göçün bozduğu bir şey olarak okunmaz ve kullanıcıya ayrıca bildirilir.
- **Elle kabul:** kullanıcı Windows'ta başka bir uygulamada yazarken tam `node test/hepsi.mjs` 3 kez üst üste koşulur. Masaüstünde WSLg penceresi belirmemeli, odak çalınmamalı, görev çubuğunda yeni simge çıkmamalı ve üç koşu da yeşil geçmeli. Mac'te aynı kabul bir kez tekrarlanır.
- Offscreen çizimde xterm ya da View Transitions geçmezse 294 kırmızı kalır ve Linux dalı ekran dışı konuma (`x:-10000`, X11 zorlamasıyla `--ozone-platform=x11`) çevrilir.

## Hazır çözüm
- **Görünmez ama çizen pencere (macOS/Windows):** `showInactive()` + `setOpacity(0)` + `setIgnoreMouseEvents(true)` + `focusable:false` + `backgroundThrottling:false`, macOS'ta ayrıca `setActivationPolicy('accessory')`.
- **Görünmez ama çizen pencere (Linux/WSLg):** `show:false` + `webPreferences.offscreen:true` + `skipTaskbar:true`. `setOpacity` Linux'ta etkisiz, `focusable:false` ise pencereyi her şeyin üstüne sabitler, bu yüzden ikisi de kullanılmaz. Electron ikilisi `uygulama/node_modules/electron/dist/electron`, sandbox SUID kurulu olmadığı için `--no-sandbox` gerekir.
- **Odak benzetimi:** CDP `Emulation.setFocusEmulationEnabled({enabled:true})`.
- **Tek açılış noktası:** `test/yardim.mjs` → `electronAc()`. İkili yoksa `null` döner. Testler `darwin`'e değil buna bakarak atlar.
- **Gereksiz koşu yok:** E2E (`electronAc` ya da `spawn(ELECTRON`) hızlı regresyonda yalnız `uygulama/`'ya dokunan story'de koşar. Tam koşuda her zaman ve sıralı koşar.
- **Kaçış:** `MDK_E2E_GORUNUR=1`.
