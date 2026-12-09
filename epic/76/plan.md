# Epic 76 — Epic ekranı: belge ana alanda, Claude sağ çekmecede

## Bağlam

Bugün Epic açıkken uygulama ızgarası `260px | 1fr | 340px` düzeninde (`uygulama/ekran/stil.css:58`). Orta alanın tamamını Claude terminali kaplıyor (`ekran.mjs:53` `epicOrtasi`). Epic'e ait her şey 340px'lik sağ bölmeye `epicSagHtml` ile üst üste yığılıyor (`epic.mjs:271-298`): aşamalar, sadelik, plan kartları, tartışma, karar kutusu, story'ler ve yorum.

Eski HTML panelde Epic sayfası tam genişlikte bir belgeydi (`panel/ciz.mjs:695-849` `epicDrawerHtml`). Okuma genişliği 920px'ti, solda bölüm atlama vardı. Bölüm sırası şuydu: plan, tartışma, çözüm, UI/UX etkisi (satır içi kroki, örnek senaryo, Figma), karar.

Uygulamada ayrıca şu boşluklar var:
- Kroki satır içinde gösterilmiyor, yalnızca bir düğme.
- "Örnek Kullanım Senaryosu" gösterilmiyor, çünkü `epicVerisi` `senaryo` alanını almıyor.
- Tartışma iki kez çiziliyor: `tartismaHtml` ile, bir de `epicKararHtml` içindeki `turHtml` ile.
- `mdk_plan_gonder` ile gelen `plan-gonderilen.md` onaylanana kadar görünmüyor; "Planı onayla" düğmesi de yok.

Kullanıcı kararları:
- Chat sağ çekmecede olacak.
- Gönderilen plan gösterilecek.
- Kroki ve senaryo belgenin içinde olacak.
- Tartışma tek yerde çizilecek.

İlke: JS seçicileri değişmez (`#orta` = terminal, `#sag` = Epic ayrıntısı). Epic kipinde yalnızca CSS ızgara yerleşimi değişir: `#sag` geniş 2. sütuna, `#orta` sağdaki çekmece sütununa geçer. Mevcut olay işleyicileri ve testler olduğu gibi kalır.

Onaydan sonraki ilk çıktı önce/sonra etki krokisi: `etki/epic-76-cekmece.html`. Bugünkü düzen (260 | 1fr | 340) `svg#once`, belge + çekmece düzeni `svg#sonra` olur. Epic bloğuna `- Etki: etki/epic-76-cekmece.html` eklenir. Figma ancak kroki onaylanınca çizilir.

## Senaryolar

1. Verilen bir Epic'in oturumu açık, olunca kullanıcı soldan Epic'i seçer, beklenen Epic belgesi ana alanda (~920px okuma genişliği) açılır ve Claude terminali sağ çekmecede çalışmaya devam eder.
2. Verilen Epic belgesi açık, olunca kullanıcı çekmecedeki "Daralt" düğmesine basar, beklenen terminal ~40px'lik bir şeride iner ve belge genişler. Tekrar basınca çekmece eski genişliğine döner. Seçim yeniden açılışta korunur.
3. Verilen çekmece açık, olunca kullanıcı çekmecenin kenarını sürükler, beklenen genişlik 320px ile pencerenin %60'ı arasında değişir ve terminal yeniden boyutlanır.
4. Verilen Epic'in `- Etki:` krokisi ve `- Senaryo:` metni var, olunca belge açılır, beklenen "UI/UX etkisi" bölümünde önce/sonra iframe'leri satır içinde görünür. Altında Aktör / Adımlar / Beklenen kartı ve Figma bağlantısı yer alır.
5. Verilen Epic'te tartışma var, olunca belge açılır, beklenen tartışma yalnızca "Tartışma" bölümünde bir kez çizilir.
6. Verilen planlayıcı `mdk_plan_gonder` ile plan gönderdi, olunca Epic belgesi yenilenir, beklenen "Gönderilen plan" kartları ve "Planı onayla" düğmesi görünür.
7. Verilen gönderilen plan görünüyor, olunca kullanıcı "Planı onayla"ya basar, beklenen `mdk-epic.mjs plan-onay <no>` çalışır, story'ler PLAN.md'ye yazılır ve belge "Onaylanan plan"a geçer. Hata olursa bildirim gösterilir.
8. Verilen Epic kipi açık, olunca kullanıcı Pano'ya ya da başka bir menü ekranına döner, beklenen ızgara eski `260 | 1fr | 340` düzenine döner.

## Story'ler

- [ ] 349. Epic kipi düzeni: belge ana alanda, Claude terminali sağ çekmecede
  - Kabul: Verilen Epic seçili, olunca ekran çizilir, beklenen `.izgara` `epic-kip` sınıfını alır. Pano'ya ya da başka bir menü ekranına dönülünce sınıf kalkar.
  - Kabul: Verilen epic kipi, olunca çekmece başlığındaki `data-cekmece="daralt"` düğmesine basılır, beklenen `.izgara` `cekmece-kapali` sınıfını alır. İkinci basışta sınıf kalkar. Durum `localStorage` `mdk.cekmece` anahtarına try/catch ile yazılır ve açılışta okunur; `localStorage` hata atarsa ekran çökmez.
  - Kabul: Verilen epic kipi, olunca `.cekmece-tutamak` sürüklenir (pointerdown/move/up), beklenen `.izgara` üzerindeki `--cekmece` değeri 320px ile `innerWidth*0.6` arasına kırpılarak güncellenir.
  - Ne: `uygulama/ekran/ekran.mjs:50-56,84-90,180-251`. `epicGoster` / `panoGoster` / `ekranGoster` `epic-kip` sınıfını açıp kapatır. `epicOrtasi`'nın başına çekmece başlığı (Daralt düğmesi) ve tutamak eklenir. İş dosyası katlanırı (`.is-katla`, `#is-kutu`) olduğu gibi çekmecede kalır. `uygulama/ekran/stil.css:58-107`: `.izgara.epic-kip { grid-template-columns: 260px 1fr var(--cekmece, 440px) }`, `.epic-kip #sag { grid-column: 2; grid-row: 1 }`, `.epic-kip #orta { grid-column: 3; grid-row: 1 }`, `.cekmece-kapali { --cekmece: 40px }`, `.epic-kip .epic-sag { max-width: 920px; margin: 0 auto }`. `uygulama/ekran/terminal-ekran.mjs:28-77`: genişlik değişince xterm fit. `#orta` / `#sag` kimlikleri ile `epicSagHtml` imzası değişmez.
  - Kapı: `node test/uygulama-cekmece.test.mjs`. `test/uygulama-ekran.test.mjs` içindeki `sahte()` kalıbıyla `ekraniKur` kurulur (classList, style.setProperty ve localStorage taklitli sahte belge). Şunlar denetlenir:
    - Epic seçilince izgara `epic-kip` sınıfını alır, Pano'ya dönünce sınıf kalkar.
    - `data-cekmece` tıklamasıyla `cekmece-kapali` açılıp kapanır ve `localStorage` `mdk.cekmece` yazılır.
    - Hata atan `localStorage`'da ekran çökmez.
    - Tutamak sürüklenince `--cekmece` 320'nin altında 320'ye, `innerWidth*0.6`'nın üstünde o değere kırpılır.
  - İncele: evet

- [ ] 350. Epic belgesi: eski panel sırasıyla bölümler, satır içi kroki ve senaryo, tek tartışma
  - Bağlı: 349
  - Kabul: Verilen Epic ayrıntısı, olunca `epicSagHtml` çizilir, beklenen başlığın altında bölüm atlama bağlantılarıyla `nav.belge-gosterge` ve sırasıyla şu `section[data-bolum]`'lar gelir:
    - `ozet`: iş dosyasının ilk paragrafı
    - `cozum`: plan kartları, sadelik ve deterministiklik satırı, tartışma çözüm özeti
    - `senaryo`
    - `etki`
    - `storyler`
    - `tartisma`
    - `karar`

    İçeriği olmayan bölüm çizilmez.
  - Kabul: Verilen `etki: 'etki/x.html'`, olunca belge çizilir, beklenen `etki` bölümünde `goster=once` ve `goster=sonra` iframe'leri satır içinde yer alır. Mevcut `data-etki` düğmesi "Büyüt" olarak kalır. `figma` varsa "Figma'da aç" bağlantısı görünür.
  - Kabul: Verilen `senaryo: 'Aktör: X | Adımlar: Y | Beklenen: Z'`, olunca belge çizilir, beklenen Aktör / Adımlar / Beklenen Sonuç kartı görünür. `epicVerisi` artık `senaryo` alanını taşır.
  - Kabul: Verilen 2 turlu tartışma, olunca belge çizilir, beklenen her tur başlığı belgede tam bir kez geçer. `epicKararHtml` artık turları çizmez; özet, tahmini story'ler, etki/Figma düğmeleri ve aksiyonlar kalır.
  - Ne: `uygulama/ekran/epic.mjs:51-126,255-298`:
    - `epicVerisi`'ne `senaryo` eklenir.
    - `epicKararHtml`'den `turHtml` çıkar.
    - `epicSagHtml` bölümlü belge olarak yeniden düzenlenir. Mevcut parçalar yeniden kullanılır: `sadelikSatiriHtml`, `deterministikSatiriHtml`, `planBolumuHtml`, `storyHtml`, `tartismaHtml`.

    `uygulama/ekran/plan-gorunum.mjs` içine `senaryoKartiHtml` gelir; `panel/ciz.mjs:678-692` `senaryoHtml` mantığından uyarlanır, panel/'den import edilmez. `uygulama/ekran/stil.css` içine şunlar girer: bölüm başlıkları, satır içi kroki (2 sütun, dar ekranda 1), yapışkan `nav.belge-gosterge`.
  - Kapı: `node test/uygulama-epic-belge.test.mjs`. Saf HTML dizesi testi. Şunlar denetlenir:
    - `data-bolum` sırası `ozet,cozum,senaryo,etki,storyler,tartisma,karar`.
    - Etki verilince satır içi `iframe` sayısı 2.
    - Senaryo kartında üç alan var.
    - Tur başlığı belgede tek kez geçiyor.
    - Etki, senaryo ve tartışma yokken o bölümler çizilmiyor.
    - `epicVerisi(...).senaryo` değeri doğru.
  - İncele: evet

- [ ] 351. Gönderilen plan belgede görünür ve "Planı onayla" ile onaylanır
  - Bağlı: 350
  - Kabul: Verilen `epic/<no>/plan-gonderilen.md`, olunca `GET /api/epic?no=` çağrılır, beklenen yanıtta `planYapisi` ile kurulmuş `gonderilen: { yapi }` gelir. Dosya yoksa alan `null` olur.
  - Kabul: Verilen `gonderilen.yapi` var ve onaylı plan yok, olunca Epic belgesi çizilir, beklenen `cozum` bölümünde "Gönderilen plan" kartları ve `data-plan-onay` düğmesi görünür. Onaylı plan varsa gönderilen plan çizilmez.
  - Kabul: Verilen `POST /api/plan-onay {epic}`, olunca istek işlenir, beklenen sunucu `node mdk-epic.mjs plan-onay <no>` çalıştırır. Çıkış 0 ise `{tamam:true}`, değilse `{tamam:false, hata:<stderr ilk satırı>}` döner. Düğme yükleniyor durumuna geçer, sonuç `sagBildirim` ile gösterilir. SSE izleyicisi `plan-gonderilen.md` değişikliğini de yayar.
  - Ne:
    - `panel/sunucu.mjs:146-153,1297-1362`: izleyiciye `plan-gonderilen.md` eklenir. `/api/epic`'e `gonderilen` alanı eklenir. Yeni `POST /api/plan-onay`, var olan karar uç noktasının alt süreç kalıbıyla yazılır.
    - `uygulama/ekran/epic.mjs:257-264`: `planBolumuHtml` gönderilen planı ve onay düğmesini çizer.
    - `uygulama/ekran/ekran.mjs:360-400`: `data-plan-onay` tıklaması `api('/api/plan-onay', {epic})` çağırır.
  - Kapı: `node test/uygulama-plan-gonderilen.test.mjs`. Geçici bir git deposunda `panel/sunucu.mjs` `baslat` kurulur. Şunlar denetlenir:
    - `epic/<no>/plan-gonderilen.md` yazılınca `/api/epic` yanıtında `gonderilen.yapi.storyler.length > 0` olur.
    - `planBolumuHtml({gonderilen})` çıktısında `data-plan-onay` bulunur; onaylı plan da verilirse bulunmaz.
    - Geçici depoda gönderilmiş geçerli bir planla `/api/plan-onay` çağrılınca `tamam:true` döner ve `epic/<no>/plan.md` oluşur. Bozuk planda `tamam:false` döner.

## Hazır çözüm

- **Izgara yer değişimi yalnızca CSS ile yapılır.** `.epic-kip` kipinde `#sag` 2. sütuna, `#orta` 3. sütuna yerleşir. DOM aynı kalır, terminal bağı (`sohbetBirak`) kopmaz, xterm yeniden kurulmaz. `.is-katla` / `#is-kutu` çekmecede kaldığı için `uygulama-terminal-e2e.test.mjs:80-82` ve `uygulama-epic-wa-e2e.test.mjs:166` bozulmaz. `uygulama-epic-karar.test.mjs` turları denetlemiyor; etki ve Figma düğmeleri karar kutusunda kaldığı için o da yeşil kalır.
- **Eski panel örnek alınır.** `panel/ciz.mjs:695-849` bölüm sırası ve `nav.drawer-gosterge` deseni kullanılır. Uygulama `panel/`'den import etmez; bu kural `uygulama-epic-karar.test.mjs:63` ile korunuyor.
- **Yeniden kullanılacaklar:**
  - `planKartlariHtml`, `asamaSeridiHtml`, `tartismaHtml` (`plan-gorunum.mjs`)
  - `planYapisi` (`panel/plan-yapi.mjs`)
  - `etkiUrl` (`ekran.mjs:54`)
  - `yaz`, `acikBolumler`, `bolumleriGeriAc`
  - `kararGonder` alt süreç kalıbı
  - `test/uygulama-ekran.test.mjs` `sahte()`
- **Araştırma desenleri:**
  - [Kiro Agent Focus](https://kiro.dev/docs/ide/experimental/focus-mode/): chat ortada, spec sağ yardımcı panelde (bizim bugünkü sorunumuz).
  - [Snowflake CoCo](https://docs.snowflake.com/en/user-guide/cortex-code/cortex-code-desktop/agent-view-and-editor-view): ajan ve editör görünümleri arasında geçiş.
  - [Claude Code masaüstü](https://claude.com/blog/claude-code-desktop-redesign): sürüklenebilir paneller.
  - [dex](https://awesome.ecosyste.ms/projects/github.com%2Flukaskellerstein%2Fdex): kenar çubuğu → görev panosu → ajan izi.
- **Doğrulama:** 346 → 347 → 348 sırayla koşar (aynı dosyalar). Son story'den sonra tam `node test/hepsi.mjs` koşulur, panel yeniden başlatılır ve uygulamada Epic 74 ile tartışmalı Epic 68 açılıp ekran görüntüsü alınır.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 2, terim 1, durum 1 (adlar: Daralt, Planı onayla; çekmece; daraltılmış çekmece)
- Kod: dosya 6, satır ~500, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: Yeni ekran yok, aynı Epic ekranı yeniden yerleşiyor. Tartışmanın çift çizimi kalkıyor. Kroki ve Büyüt aynı veriyi kullanıyor. Izgara değişimi JS yerine yalnız CSS sınıfıyla yapılıyor, DOM ve seçiciler korunuyor.
