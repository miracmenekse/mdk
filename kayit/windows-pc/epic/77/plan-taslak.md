# Epic 76 düzeltmeleri — çekmece, belge ve etki komutu

## Bağlam

Epic 76'nın story'leri (349 çekmece, 350 Epic belgesi, 351 gönderilen plan) kapılardan geçti, ama diff incelemesinde kapıların yakalamadığı sorunlar çıktı. Bu Epic arayüz sorunlarını ve eksik etki komutunu kapsıyor. Worktree'de kapı commit'inin kaybolması (`mdk-isci.mjs:186`, `-B dal HEAD`) kararınla **ayrı bir Epic'e** kaldı.

Arayüz sorunları:
1. **"Planı onayla" düğmesi uygulamada hiç görünmüyor.** `uygulama/ekran/ekran.mjs:282`'deki `plan` nesnesi `/api/epic` yanıtındaki `gonderilen` alanını aktarmıyor. 351'in kapısı `planBolumuHtml`'i doğrudan test ettiği için bu kaçtı.
2. **Sürükleme tutamağı yanlış yerde.** Çekmecenin sol kenarında dikey bir şerit olmalı. Şu an başlığın altında 6px'lik yatay bir çubuk (`stil.css:112` `.cekmece-tutamak`).
3. **Çekmece 40px'e daraltılınca içerik taşıyor.** İş dosyası ve terminal görünür kalıyor, düğme hep "Daralt" yazıyor. Kararın: dikey başlık kalır, düğme "Aç" olur.
4. **Tartışma çözüm özeti iki kez görünüyor.** Özet hem "Çözüm" bölümünde hem karar kutusunda (`epicKararHtml`) çiziliyor.
5. **Belgedeki "Büyüt" krokiyi dar çekmeceye açıyor.** `ekran.mjs:422`'deki `data-etki` dalı `#orta`'yı değiştiriyor; epic kipinde `#orta` çekmece. Kararın: kroki belge içinde büyüsün.

Süreç açığı:

6. **Krokiyi Epic'e bağlayamıyorum.** `- Etki:` satırını yazan bir motor komutu yok, koruma da PLAN.md'yi doğrudan düzenlemeyi engelliyor. Bu yüzden `etki/epic-76-cekmece.html` Epic 76'ya bağlanamadı.

## Senaryolar

1. Bir Epic'in `plan-gonderilen.md`'si **verilen**, uygulamada o Epic açıl**ınca**, "Gönderilen plan" kartlarıyla "Planı onayla" düğmesinin görünmesi **beklenen**.
2. Epic kipi **verilen**, kullanıcı çekmecenin sol kenarındaki dikey tutamağı sürükley**ince**, çekmece genişliğinin değişmesi **beklenen**.
3. Epic kipi **verilen**, "Daralt"a bas**ınca**, terminal ile iş dosyasının gizlenmesi, "Claude terminali" başlığının dikey dönmesi ve düğmenin "Aç" olması **beklenen**. Tekrar basınca her şey geri gelir ve düğme "Daralt" olur.
4. Tartışmalı bir Epic **verilen**, belge çizil**ince**, "Tartışma özeti"nin belgede tek kez (Çözüm bölümünde) görünmesi **beklenen**.
5. Belgede kroki **verilen**, "Büyüt"e bas**ınca**, krokinin belge içinde büyümesi (Önce/Sonra alt alta, yüksek iframe) **beklenen**. Çekmece ve terminal yerinde kalır, ikinci basış eski hâline döndürür.
6. `etki/x.html` dosyası **verilen**, `node mdk-epic.mjs etki <no> etki/x.html` çalış**ınca**, Epic bloğuna `- Etki: etki/x.html` yazılması ve `etki_eklendi` olayının oluşması **beklenen**. Yol `etki/*.html` değilse ya da dosya yoksa çıkış 1 olur ve PLAN.md değişmez.

## Story'ler

- [ ] 352. Epic ekranı düzeltmeleri: plan onay düğmesi bağlanır, çekmece tutamağı ve daraltma, tek tartışma özeti, belge içi Büyüt
  - Kabul: `/api/epic` yanıtında `gonderilen.yapi` **verilen**, `ekraniKur` ile Epic açıl**ınca**, `#sag` içinde `data-plan-onay` düğmesi olması **beklenen**.
  - Kabul: Epic kipi **verilen**, `data-cekmece="daralt"` tıklan**ınca**, düğme metninin "Aç" ve `aria-expanded`'ın `"false"` olması **beklenen**. İkinci tıklamada "Daralt" ve `"true"` olur. Açılışta `localStorage`'da kapalı kayıtlıysa düğme ilk çizimde "Aç" yazar.
  - Kabul: Tartışmalı bir Epic **verilen**, ekran çizil**ince**, `#sag` içinde "Tartışma özeti" metninin tam bir kez geçmesi **beklenen**. `epicKararHtml(epik, tartisma)` varsayılan çağrıda özeti yine çizer; bu, `uygulama-epic-karar.test.mjs` uyumu için korunur.
  - Kabul: `section[data-bolum="etki"]` içinde bir `data-etki` düğmesi **verilen**, tıklan**ınca**, en yakın `.belge-kroki`'nin `buyuk` sınıfını alması ve `#orta` içeriğinin değişmemesi **beklenen**. İkinci tıklamada sınıf kalkar. Karar kutusundaki `data-etki` düğmesi bugünkü gibi davranır.
  - Ne:
    - `uygulama/ekran/ekran.mjs:63` (`epicOrtasi`): daralt düğmesine `aria-expanded="true"` eklenir.
    - `ekran.mjs:119-133` (`cekmeceSinifUygula`, `cekmeceDaralt`): ortak bir `daraltEtiketi(kapali)` düğme metnini ("Aç"/"Daralt") ve `aria-expanded`'ı yazar. İki işlev de bunu çağırır. Epic ilk çizildikten sonra da çağrılır (`ekran.mjs:~276`, `orta.innerHTML = epicOrtasi(...)` satırından sonra).
    - `ekran.mjs:280`: `epicKararHtml` çağrısına `{ ozet: false }` geçilir.
    - `ekran.mjs:282`: `plan` nesnesine `gonderilen: epicDetay?.gonderilen ?? null` eklenir.
    - `ekran.mjs:422-428`: `hedef.closest?.('.belge-bolum')` doluysa en yakın `.belge-kroki`'de `buyuk` sınıfı açılıp kapanır ve dal biter. Değilse bugünkü davranış sürer.
    - `uygulama/ekran/epic.mjs:110-130`: imza `epicKararHtml(epik, tartisma, { ozet = true } = {})` olur; `ozet` false ise özet çizilmez.
    - `uygulama/ekran/stil.css:106-115`:
      - `.cekmece-tutamak { position:absolute; left:0; top:0; bottom:0; width:6px; height:auto; cursor:ew-resize; z-index:3 }`
      - `.cekmece-kapali .epic-orta .is-katla, .cekmece-kapali #terminal-kap, .cekmece-kapali .cekmece-tutamak { display:none }`
      - `.cekmece-kapali .epic-orta .cekmece-baslik { writing-mode: vertical-rl; flex-direction: column; padding: 8px 4px; border-bottom: 0 }`
      - `.belge-kroki.buyuk { grid-template-columns: 1fr } .belge-kroki.buyuk iframe { height: 70vh }`
  - Kapı: `node test/uygulama-epic-duzelt.test.mjs`. Ekran, `test/uygulama-ekran.test.mjs`'deki `sahte()` kalıbıyla `ekraniKur` üzerinden kurulur. Sahte `api`, `/api/epic` için `gonderilen.yapi` (1 story), 1 turlu `tartisma.cozum` ve bir `etki` yolu döndürür. Denetlenenler:
    - `#sag.innerHTML` içinde `data-plan-onay` var.
    - "Tartışma özeti" tam bir kez geçiyor.
    - Daralt tıklamalarıyla düğme metni ve `aria-expanded` Aç/`false` ile Daralt/`true` arasında gidip geliyor.
    - Belge içi `data-etki` tıklamasından sonra `#orta.innerHTML` değişmiyor ve `.belge-kroki`'nin `classList`'inde `buyuk` var.
    - `epicKararHtml(epik, tartisma)` özeti içeriyor, `epicKararHtml(epik, tartisma, {ozet:false})` içermiyor.
    - `stil.css`'te `.cekmece-tutamak` kuralı `position:absolute` içeriyor, `height: 6px` içermiyor.
  - İncele: evet

- [ ] 353. Motor komutu: `mdk-epic.mjs etki <no> <yol>` etki krokisini Epic'e bağlar
  - Kabul: PLAN.md'de Epic 5 ve diskte `etki/k.html` **verilen**, `node mdk-epic.mjs etki 5 etki/k.html` çalış**ınca**, çıkışın 0 olması, Epic 5 bloğunda `- Etki: etki/k.html` satırının bulunması ve `.mdk/olaylar.jsonl`'a `etki_eklendi` olayının eklenmesi **beklenen**.
  - Kabul: Yol `etki/` altında `.html` değil (ör. `../x.html`, `etki/k.txt`) ya da dosya yok **verilen**, komut çalış**ınca**, çıkışın 0'dan farklı olması ve PLAN.md'nin değişmemesi **beklenen**.
  - Ne:
    - `mdk-epic.mjs:402-422`: `figma` dalının kopyası olarak bir `etki` dalı yazılır. Yol `^etki/[^/]+\.html$` ve `existsSync` ile doğrulanır. Ardından `setField(plan, no, 'Etki', yol)` ve `olayYaz(no, 'etki', olay, yeni)` çağrılır; olay `{ tur: 'etki_eklendi', varlik: 'epic', veri: { no, yol } }`. Kullanım metnine eklenir.
    - `mdk-fsm.mjs:35`: yanına `etki_eklendi: null` eklenir.
  - Kapı: `node test/mdk-epic-etki.test.mjs`. `test/yardim.mjs` kalıbıyla geçici bir git deposu kurulur: PLAN.md'de `## Epic 5 — X` / `- Durum: analiz`, diskte `etki/k.html`, ardından motor ilklendirilir (mevcut `figma` testindeki kurulum örnek alınır). Komut alt süreçle koşulur. Denetlenenler:
    - Geçerli yolda PLAN.md'deki satır ve olay türü.
    - `../x.html`, `etki/k.txt` ve olmayan dosyada çıkışın 0'dan farklı olması ve PLAN.md'nin değişmemesi.

## Hazır çözüm

- **352:**
  - Belge içi "Büyüt" çekmeceye dokunmaz, yalnız `.belge-kroki`'ye sınıf ekler. `uygulama-etki-iframe` e2e testinin kullandığı karar kutusu düğmesi `#orta`'yı bugünkü gibi değiştirmeye devam eder.
  - `epicKararHtml`'e eklenen seçenek varsayılanda eski davranışı korur, böylece `uygulama-epic-karar.test.mjs` yeşil kalır.
  - Tutamak `.epic-orta` içinde (`position: relative`) mutlak konumlu olur; DOM ve seçiciler değişmez, sürükleme kodu aynı kalır.
- **353:**
  - `figma` komutunun kalıbı (`motorHazir` → `setField` → `olayYaz`) olduğu gibi yeniden kullanılır.
  - Koruma kancası yalnız `gelistir|karar|plan-onay`'ı engellediği için `etki` komutu planlayıcı oturumundan çalışabilir.
  - Story geçince ilk iş `node mdk-epic.mjs etki 76 etki/epic-76-cekmece.html` olur.
- **Sıra:** 352 ile 353 farklı dosyalara dokunur, `mdk-paralel.mjs 352 353` ile birlikte koşar.
- **Not:** Ağaçta commit edilmemiş `epic/76/is.md` (Sadelik raporu) değişikliği var. Koşudan önce commit edilmeli, yoksa temiz ağaç şartı çıkış 4 verir.
- **Doğrulama:**
  - Son story'den sonra tam `node test/hepsi.mjs` koşulur.
  - Panel yeniden başlatılır, uygulamada Epic 76 açılır ve ekran görüntüsü alınır: Planı onayla, sol kenar tutamağı, daraltılmış dikey başlık/Aç, tek tartışma özeti, belge içi Büyüt.
- **Kapsam dışı (ayrı Epic):** `mdk-isci.mjs:186` worktree'yi `-B dal HEAD` ile açtığı için dalda atılan kapı commit'i kayboluyor ve kodcu devri kapıyı bulamıyor.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 1 · kod ~170 satır, +0 dosya (kapılar hariç), +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0, komut 1 (adlar: `mdk-epic.mjs etki`; Daralt düğmesi yalnız Aç/Daralt etiketi alır)
- Kod: dosya 5 (ekran.mjs, epic.mjs, stil.css, mdk-epic.mjs, mdk-fsm.mjs), satır ~170, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme:
  - Yeni ekran ya da kavram yok. Her düzeltme mevcut bir parçayı yeniden kullanıyor: `figma` komut kalıbı, `epicKararHtml`'in tek bayrağı, CSS sınıfı.
  - Tartışma özetinin çift çizimi kalkıyor.
