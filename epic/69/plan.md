# Epic 69 — Pano'ya YZ'ye girilebilen her şey girilebilsin (sınırsız metin + dosya/görsel)

## Bağlam
Pano'daki istek kutusu tek satırlık bir `<input>`. Metin `baslik` olarak gidiyor, `panel/yapilacak.mjs:19-30` 3–300 karakter sınırı koyuyor, `/api/yapilacak` gövdesi 64 KB'ta kesiliyor. Aynı metin `mdk-epic.mjs ac` ile PLAN.md'deki `## Epic N — <ad>` başlığına da yazılıyor; bu yüzden çok satırlı metin bugün PLAN.md'yi bozar. Kullanıcı bir YZ sohbet kutusuna girebileceği her şeyi girebilmek istiyor: uzun ve çok satırlı metin, yapıştırılmış kod/log, dosya ve ekran görüntüsü. Aynı sınırlar panelin "Yeni iş…" kutusunda (300), karar/yorum notlarında (2000) ve persona alanlarında (60/400/500) da kalkacak.

Kullanıcı kararları: metin + dosya/görsel · persona görüşleri plan içinde · Enter gönderir, Shift+Enter yeni satır · panel "Yeni iş", karar notları ve persona alanları da kapsamda.

## Persona görüşleri (plan içi tartışma)
- **Bilişsel Yük Bekçisi:** Kullanıcı başlık mı not mu diye düşünmesin. Tek kutu olsun, başlığı sistem ilk satırdan çıkarsın. Görünür sayaç ya da sınır uyarısı olmasın.
- **Geliştirme Yöneticisi:** Metin YZ'ye kırpılmadan ulaşmalı. Ekran görüntüsü planlayıcının okuyabileceği bir yolda olmalı (Claude dosya yolundan görsel okuyabiliyor). Windows eşitlemesi git üzerinden yürüdüğü için ekler git'e girmeli.
- **Ürün Yöneticisi:** En küçük değerli sürüm, ilk satırdan başlık çıkaran sınırsız metin ve kutuya bırakılan dosya. Ölçüt: 5.000 satırlık bir log ile iki ekran görüntüsü tek gönderimde Epic'in `is.md`'sine eksiksiz ulaşır.
- **UI/UX Uzmanı:** Kutu yazdıkça büyümeli (`wa-textarea resize="auto"`). Enter gönderir, Shift+Enter yeni satır açar, IME ile yazarken Enter göndermez. Ekler kutunun altında kaldırılabilir çipler olarak görünür. Sürükleme sırasında kutu vurgulanır, hata olursa metin ve ekler silinmez.
- **Sonuç:** Kullanıcıya sınır gösterilmeyecek. Tek teknik tavan, makineyi korumak için 50 MB gövde sınırı; aşılırsa açık bir hata verilir. Çok satırlı metin PLAN.md'yi bozamaz: başlık her zaman tek satırdır ve en çok 80 karakterdir, metnin tamamı `not` → `is.md`'ye gider.

## Sıralama ve paralellik (aktif yürütücü notu)
- Aynı çalışma kopyasında bir `mdk-adim` canlıyken hiçbir commit ya da koşu yapılmaz: koşturucu temiz ağaç ister ve koşu sırasındaki commit kurcalama tespitine takılır.
  - Bu Epic'in plan commit'i, aşağıdaki test silmeleri ve tüm story koşuları yalnız başka bir koşu (ör. Epic 68) canlı değilken yapılır.
  - Hiçbiri canlı bir koşunun yanında yapılmaz.
- **283 ve 284** yalnız `panel/*.mjs` ve `mdk-epic.mjs`'e dokunuyor. Epic 67'nin dosyalarıyla çakışmadığı için 275'i beklemek zorunda değiller; yine de canlı bir koşunun bitmesini beklerler. İkisi de `panel/sunucu.mjs`'e dokunduğu için birbirine göre sıralı koşar.
- **285** Epic 67'nin 275'inden sonra koşar (`pano.mjs`'yi Web Awesome'a geçiriyor). **286** 277'den sonra koşar (`uygulama/ekran/persona.mjs`). Her ikisinin `Ne:` satırları o story'ler bittikten sonraki kodu hedefler.
- **Epic 67 bitti (274–279).** 275 kapısının (`test/uygulama-pano-wa.test.mjs:18,103,106`) `wa-input#istek-metin` beklentisi plan commit'inde `wa-input|wa-textarea` olarak gevşetildi; 277 kapısı `maxlength` aramıyor.
- Plan numaraları: Epic 68 280–282'yi aldığı için bu Epic 283–286 ile devam eder.
- Plan commit'inde planlayıcı, bilinçli olarak kaldırılan eski sınırları doğrulayan test vakalarını **siler**. Silmek her iki durumda da yeşil kalır, ön regresyonu kırmaz:
  - `panel/yapilacak.test.mjs:35-36,106-107,111-112`: 121 karakter başlık, 1001 karakter not, tek harfli başlık → 400, 3 KB → 413. `sil` → 400 ile "dosya/commit değişmez" denetimleri kalır.
  - `test/yapilacak-genis-form.test.mjs:17,26-32`: input maxlength 300, başlık uzunluğu 250, 301/10001 sınır vakaları.
  - `panel/karar.test.mjs:42,47-49`: 2001 → hata, 2000 sınırı.
  - `panel/karar-sunucu.test.mjs:86`: 5000 karakter → 413.
  - `panel/persona-dogrula.test.mjs:47`: 61 karakter ad → hata.
  - `panel/karar-ciz.test.mjs:11`: `maxlength="2000"` beklentisi `<textarea name="metin"` olarak gevşetilir.

## Story taslağı (PLAN.md biçimi)

- [ ] 283. Yapılacak iş sınırsız: başlık ilk satırdan, metnin tamamı ve ekler is.md'ye
  - Kabul: Verilen Pano'dan 5.000 satırlık çok satırlı bir metin gönderilir, olunca iş eklenip Epic'e çevrilir, beklenen PLAN.md'de tek satırlık ve en çok 80 karakterlik `## Epic N — <ilk satır>` başlığı oluşur ve `epic/N/is.md` metnin tamamını eksiksiz içerir; Verilen istekle birlikte iki PNG eki gönderilir, olunca iş eklenir, beklenen dosyalar `yapilacak-ek/<id>/` altına bayt bayt aynı yazılır, `yapilacaklar.json` ile birlikte commit edilir ve `is.md`'nin "Ekler" bölümünde depo köküne göre yollarıyla listelenir; Verilen ek adı `../../etc/passwd` gibi yol içeriyor, olunca kaydedilir, beklenen dosya yalnız `yapilacak-ek/<id>/` içine güvenli bir adla yazılır; Verilen metin boş ama bir ek var, olunca gönderilir, beklenen başlık "Ek: <ilk dosya adı>" olur; Verilen metin de ek de yok, olunca gönderilir, beklenen 400 ve "İstek boş olamaz" hatası döner; Verilen gövde 50 MB'ı aşıyor, olunca gönderilir, beklenen 413 döner ve dosya ya da commit değişmez
  - Ne:
    - `panel/yapilacak.mjs:19-30`: Eski test dalı (`eskiTest`) kaldırılır.
      - Yeni saf `ozetBaslik(metin)` eklenir: ilk boş olmayan satırı alır, boşlukları teke indirir, 80 karakteri aşarsa kelime sınırında keser ve "…" ekler.
      - `yapilacakEkle(liste, { baslik, not, ekler }, ts)`: başlık ya da ek zorunludur, üst sınır yoktur.
      - Ham metin özetten farklıysa (çok satırlı ya da uzun) metnin tamamı `not`'un başına konur.
      - `ekler` (yol dizisi) öğeye yazılır.
      - Yeni `yapilacakEkYaz(dir, id, ekler)`: `[{ad, veri(base64)}]` → `yapilacak-ek/<id>/<basename, güvenli karakterler, çakışırsa -2>` yazar, depo köküne göre yolları döndürür.
    - `panel/sunucu.mjs:604-688` (`yapilacakAl`):
      - Gövde sınırı 50 MB olur (eski test dalı kaldırılır).
      - `ekle` sırasında önce id hesaplanır, `yapilacakEkYaz` çağrılır, `git add yapilacaklar.json yapilacak-ek/<id>` ile commit edilir.
    - `panel/sunucu.mjs:692-760` (`yapilacakEpicAl`): `is.md`'ye `oge.ekler` varsa `## Ekler` + `- <yol>` satırları eklenir.
    - `mdk-epic.mjs:122-126`: `ac` komutunda `ad` içindeki satır sonları ve art arda boşluklar tek boşluğa indirilir. Böylece PLAN.md başlığı her durumda tek satır kalır.
  - Kapı: `node test/yapilacak-sinirsiz.test.mjs`. Geçici git deposunda `baslat` ile sunucu açar ve şunları doğrular:
    - 5.000 satırlık metinle `ekle` + `yapilacak-epic` sonrası PLAN.md Epic başlığı tek satır ve ≤ 80 karakter olur, `epic/N/is.md` metni bütün içerir.
    - İki base64 PNG eki `yapilacak-ek/<id>/` altında bayt eşit durur, git'te izlenir ve `is.md`'de listelenir.
    - `../` içeren ek adı kök dışına yazılmaz.
    - Yalnız ekli istekte başlık "Ek: …" olur.
    - Boş istek 400 döner.
    - 50 MB üstü gövde 413 döner ve commit sayısı değişmez.
    - `mdk-epic.mjs ac "a\nb" dosya` sonrasında PLAN.md'de `## Epic N — a b` satırı oluşur.

- [ ] 284. Karar notları ve persona alanlarında sunucu sınırları kalkar
  - Kabul: Verilen bir Epic'e 20.000 karakterlik çok satırlı bir yorum yazılır, olunca gönderilir, beklenen karar `etki/kararlar.jsonl`'a metnin tamamıyla kaydedilir; Verilen persona "optimize eder" alanına 5.000 karakter ve 100 karakterlik bir ad girilir, olunca takım kaydedilir, beklenen `persona/takim.json` iki alanı da kırpılmadan içerir; Verilen persona adı satır sonu içeriyor, olunca kaydedilir, beklenen ad tek satıra indirilir; Verilen karar gövdesi 5 MB'ı aşıyor, olunca gönderilir, beklenen 413 döner ve kararlar dosyası değişmez
  - Ne:
    - `panel/karar.mjs:30-39`: 2000 karakter denetimi kaldırılır, `red`/`yorum` için boş metin denetimi kalır.
    - `panel/persona.mjs:4-45`: `AD_EN_COK` ve `METIN_EN_COK` denetimleri kaldırılır. Ad boş olamaz kuralı kalır. Adın satır sonları ve art arda boşlukları tek boşluğa indirilir.
    - `panel/sunucu.mjs:140-160` (`/api/karar` gövdesi 4096 → 5 MB), `panel/sunucu.mjs:260-275` (`/api/persona-takim` 64 KB → 5 MB) ve persona yorum uç noktasının gövde sınırı varsa o da 5 MB olur.
  - Kapı: `node test/not-sinirsiz.test.mjs`. Şunları doğrular:
    - `kararEkle` 20.000 karakterlik çok satırlı metni olduğu gibi yazar.
    - `takimDenetle` 100 karakterlik adı ve 5.000 karakterlik optimize alanını `tamam: true` kabul eder, satır sonlu adı tek satıra indirir.
    - Sunucuda 20 KB'lık `/api/karar` gövdesi 200, 5 MB üstü gövde 413 döner.

- [ ] 285. Pano istek kutusu: büyüyen çok satırlı kutu, Enter ile gönderme, dosya/görsel ekleme
  - Kabul: Verilen Pano açık, olunca kutuya bakılır, beklenen çok satırlı ve yazdıkça büyüyen bir metin kutusu görünür ve hiçbir karakter sınırı ya da sayacı yoktur; Verilen kutuya metin yazılmış, olunca Shift+Enter'a basılır, beklenen yeni satır açılır ve gönderilmez; Verilen kutuya metin yazılmış, olunca Enter'a basılır, beklenen istek gönderilir (IME ile yazarken basılan Enter göndermez); Verilen kutuya 3.000 satırlık bir log yapıştırılır, olunca gönderilir, beklenen metin kırpılmadan sunucuya gider; Verilen bir ekran görüntüsü kutuya yapıştırılır ya da sürüklenip bırakılır ya da "Dosya ekle" ile seçilir, olunca ek eklenir, beklenen kutunun altında dosya adıyla kaldırılabilir bir çip görünür ve sürükleme sırasında kutu vurgulanır; Verilen bir çipteki × düğmesine basılır, olunca ek kalkar, beklenen gönderime girmez; Verilen gönderim hata verdi, olunca sonuç döner, beklenen metin ve ekler yerinde kalır; Verilen gönderim başarılı, olunca Epic oluşur, beklenen kutu ve çipler temizlenir
  - Ne: (Epic 67'nin 275'i bittikten ve 275 kapısındaki `wa-input#istek-metin` beklentisi planlayıcı tarafından gevşetildikten sonra koşar)
    - `uygulama/ekran/pano.mjs:76-125`:
      - `panoHtml`'deki `wa-input#istek-metin` yerine `<wa-textarea id="istek-metin" resize="auto" rows="2">` kullanılır, `maxlength` yoktur.
      - e2e testleri (`test/uygulama-istek-e2e.test.mjs`, `uygulama-terminal-e2e`, `uygulama-oturum-e2e`, `uygulama-wa-e2e`) bozulmamalı: id `istek-metin` kalır, `.value` ile yazılabilir olur, `#istek` formundaki `[type=submit]` "Plan modunda başlat" düğmesi kalır.
      - Altına `<div id="istek-ekler">` çip listesi, gizli `<input type="file" multiple>` ve "Dosya ekle" düğmesi gelir.
      - Saf yardımcılar: `gonderilsinMi(olay)` (Enter ve !shift ve !isComposing), `ekCipleriHtml(ekler)`, `dosyaOku(file)` → `{ad, veri}` (FileReader base64).
      - `istekGonder(baslik, api, ekler = [])`: metin ya da ek zorunludur. `ekler` boş değilse gövdeye `ekler` eklenir; boşsa gövde bugünkü gibi `{ islem, baslik }` kalır.
      - `panoBagla`: keydown, paste (`clipboardData.files`), dragover/dragleave/drop (`.surukleniyor` sınıfı), dosya seçici bağlantıları kurulur.
    - `uygulama/ekran/stil.css`: `.istek` dikey düzene geçer; `#istek-ekler` çipleri ve `.surukleniyor` vurgusu eklenir.
  - Kapı: `node test/uygulama-pano-ek.test.mjs`. Şunları doğrular:
    - `panoHtml` çıktısında `wa-textarea` var ve `maxlength` yok.
    - `gonderilsinMi`: Enter → true; Shift+Enter → false; `isComposing` → false.
    - `istekGonder('', api, [{ad:'a.png',veri:'…'}])` gövdeye `ekler` koyar, `istekGonder('çok\nsatır', api)` gövdeyi `{islem:'ekle', baslik:'çok\nsatır'}` olarak gönderir.
    - Boş metin + boş ek hata döner.
    - `ekCipleriHtml` adları kaçışlı yazar ve her çipte `data-ek-sil` taşır.

- [ ] 286. Panel ve Personalar ekranında giriş alanı sınırları kalkar
  - Kabul: Verilen panelin Geliştirme sekmesi açık, olunca "Yeni iş…" kutusuna 1.000 karakterlik çok satırlı metin yazılır, beklenen hiçbir karakter kesilmez ve iş eklenir; Verilen "Yeni iş…" kutusunda metin var, olunca Shift+Enter'a basılır, beklenen yeni satır açılır, Enter'a basılınca form gönderilir; Verilen panelde ya da uygulamada karar/yorum notu yazılır, olunca 5.000 karakter girilir, beklenen tamamı kabul edilir; Verilen Personalar ekranı (uygulama ya da panel) açık, olunca ad, optimize, körlük, soru ve yorum alanlarına uzun metin girilir, beklenen hiçbir alan kesmez
  - Ne: (Epic 67'nin 277'si bittikten ve 277 kapısındaki persona `maxlength`/`wa-input` beklentisi planlayıcı tarafından gevşetildikten sonra koşar)
    - `panel/ciz.mjs:293-307,365-370,812,831,837,1367`: tüm `maxlength` nitelikleri kaldırılır. "Yeni iş…" başlık alanı `<textarea name="baslik" rows="2" required>` olur.
    - `panel/index.html:636-637,733-745,1609-1625`:
      - `.yapilacak-form` stili başlık textarea'sına uyarlanır.
      - Persona form alanlarındaki `maxlength` kaldırılır.
      - Başlık textarea'sında Enter `form.requestSubmit()` çağırır, Shift+Enter ya da `isComposing` iken yeni satır açar.
    - `uygulama/ekran/persona.mjs:8-40`: `maxlength` nitelikleri kaldırılır.
  - Kapı: `node test/sinirsiz-alanlar.test.mjs`. Şunları doğrular:
    - `yapilacaklarHtml([])` çıktısında `maxlength` yok ve `<textarea name="baslik"` var.
    - Uygulamanın `personaOrta({ personalar: [{ ad: 'A', optimize: 'o' }] })` çıktısında `maxlength` yok.
    - `panel/ciz.mjs`'in persona düzenleme ve karar formu çıktılarında `maxlength` yok.
    - `panel/index.html`'deki persona formunda `maxlength` yok.
  - İncele: evet

## Kritik dosyalar ve yeniden kullanılanlar
- `panel/yapilacak.mjs` (`yapilacakEkle`, `yapilacakYaz`), `panel/sunucu.mjs` (`yapilacakAl`, `yapilacakEpicAl`, `/api/karar`, `/api/persona-takim`), `panel/karar.mjs` (`kararEkle`), `panel/persona.mjs` (`takimDenetle`), `mdk-epic.mjs ac`.
- `uygulama/ekran/pano.mjs` (`istekGonder`, `panoHtml`, `panoBagla`). Web Awesome `wa-textarea` Epic 67 ile geliyor.
- Test yardımcıları: `test/yardim.mjs` (`depo`, `commit`), `panel/sunucu.mjs` `baslat`.
- Planlayıcı istemi (`uygulama/ekran/ekran.mjs:47`) Epic adını kullanır. Ad artık kısa olduğu için değişiklik gerekmez; metnin tamamı `is.md`'de.

## Doğrulama
1. Her story kendi kapısıyla koşar: `node mdk-adim.mjs 283` → `284` → (275 bitince) `285` → (277 bitince) `286`. Faz sonunda `node mdk-incele.mjs 286`.
2. Push öncesi tam `node test/hepsi.mjs` yeşil olmalı.
3. Gerçek uygulamada:
   - Pano'ya çok satırlı uzun bir metin ve bir ekran görüntüsü (yapıştırarak) girilir.
   - Enter ile gönderilir.
   - PLAN.md'de tek satırlık Epic başlığı, `epic/N/is.md`'de metnin tamamı ve `## Ekler` altında `yapilacak-ek/<id>/…png` görülür.
   - Planlayıcı terminalinde Claude'un görseli okuyabildiği denenir.
   - Açık/koyu temada ekran görüntüsü alınır.
4. Paneli yeniden başlatıp "Yeni iş…" kutusuna uzun metin girilir: `node mdk-panel.mjs stop . 4747 && node mdk-panel.mjs start . 4747`.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 1, durum 0 (adlar: "Dosya ekle" düğmesi, "ek" çipi)
- Kod: dosya 10, satır ~450, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: başlık ve not alanı kullanıcı için tek kutuda birleşir (başlığı sistem çıkarır); sınır uyarıları ve sayaçlar tümüyle kalkar; ekler ayrı bir ekran yerine kutunun altında çip olarak durur

## Hazır çözüm
- **Ne arandı:** Depoda var olan geniş giriş desenleri, tarayıcı ve Electron'un dosya alma yolları, Epic 67 ile gelen Web Awesome bileşenleri.
- **Ne bulundu:**
  - Panel "Yeni iş" formunda Epic 45 / adım 211 ile gelen `not` textarea'sı ve 10.000 karakter sınırı var.
  - Web Awesome `wa-textarea resize="auto"` yazdıkça büyüyen kutuyu hazır veriyor.
  - Standart `DataTransfer`/`ClipboardEvent.clipboardData.files` ve `FileReader.readAsDataURL` ile yapıştırma, sürükle-bırak ve dosya seçme ek kütüphane gerektirmiyor.
  - Electron `ipcRenderer.invoke` büyük JSON gövdelerini sorunsuz taşıyor.
  - Claude Code dosya yolundan görsel okuyabiliyor; bu yüzden eki depo içinde bir yola yazmak yetiyor.
- **Neden yetmedi:**
  - Mevcut textarea yalnız panelde ve ayrı bir "not" alanı. Başlık hâlâ 300 karakterle sınırlı ve PLAN.md başlığına gidiyor, çok satırlı metin PLAN'ı bozar.
  - Pano'da ek desteği hiç yok, sunucu gövdeleri 2–64 KB'ta kesiliyor.
  - Bu yüzden ilk satırdan başlık çıkarma, ekleri depoya yazma ve sunucu sınırlarını kaldırma işleri yeni kod gerektiriyor; hazır bir paket bunları karşılamıyor.
