# Epic 72 — Paralel koşu: bağımsız story'ler ve Epic'ler aynı anda, ana kopya serbest

## Bağlam
Bugün uygulamadaki koşu yöneticisi (`uygulama/kosu.mjs`) story'leri **tek tek** koşturuyor (`calisan` tek değer; Senaryo 6 testi "aynı anda iki koşu olmaz" diyor). `mdk-adim.mjs` ana kopyada ağaç kilidi alıyor (`agacKilidi`, `mdk-ortak.mjs:266`), temiz ağaç istiyor ve başarısız denemede `reset --hard` yapıyor. Bu yüzden koşu sürerken ne ikinci bir Epic başlatılabiliyor ne de sen/Claude ana kopyada çalışabiliyor. `mdk-paralel.mjs` story başına worktree açıyor ama yalnız CLI'dan çalışıyor, ana ağaç kirliyse reddediyor ve uygulama onu kullanmıyor.

Kullanıcı kararları (sorulara yanıt):
- Kapsam: **ikisi de**. Farklı Epic'ler aynı anda koşar, bir Epic içindeki bağımsız story'ler de aynı anda koşar. Tek zamanlayıcı yeterli: hangi Epic'ten geldiğine bakmadan her story aynı sıraya girer.
- Ana kopya **serbest kalır**: paralele uygun her story kendi worktree'sinde koşar. Biten iş ana dala ancak ana kopyadaki commit edilmemiş işe dokunmadan alınabiliyorsa alınır.
- Bağımsızlık **otomatik**: `Ne:` satırındaki dosya yollarına bakılır.
- Üst sınır: "kaç tane paralel gidebiliyorsa hepsi". Model kilidi küresel (`~/.cache/mdk/kilit`) ve bir modeli aynı anda tek koşuya veriyor. Bu yüzden sınırı şöyle yorumluyorum: **PLAN'daki `Görev kod` ∪ `Görev eskale` içindeki farklı model sayısı** (en az 1). Daha fazlası açılsa da modeli bekleyip 600 sn sonra çıkış 8 verirdi.

## Tasarım (özet)
1. **Bağımsızlık hesabı:** yeni `mdk-bagimsiz.mjs`. `Ne:` içindeki yolları (`dosya:bas-bit`, ters tırnaklı ya da çıplak) toplar; varsa `- Bağlı: N` satırını da okur.
   - Yolu çıkmayan story ya da ortak dosyaya (`PLAN.md`, `test/hepsi.mjs`, `package.json`) dokunan story **tekil** sayılır: başka hiçbir koşuyla aynı anda koşmaz. Böylece eski davranış ve eski testler korunur.
   - Dosyası çakışan story'ler numara sırasıyla koşar.
   - Çakışan daha önceki bir story sırada beklerken sonraki story onu geçemez.
2. **İşçi:** yeni `mdk-isci.mjs <no>`, tek story'yi kendi worktree'sinde koşturup ana dala alır.
   - Worktree `.mdk-log/wt/isci-<no>` yolunda, dalı `mdk/<no>`.
   - Git'in yok saydığı `node_modules`, `uygulama/node_modules` ve `graphify-out` ana kopyadan sembolik bağla getirilir.
   - `mdk-adim.mjs` şu ortamla koşar: `MDK_PLAN_DOKUNMA=1`, `MDK_METRIK` ana kopyadakini gösterir, `MDK_DURUM=.mdk-log/durum/<no>.json`.
   - Story geçince `birlestir` kilidi alınır (`mdk-dagit.mjs` ile aynı kilit). Dal o anki ana HEAD üstüne rebase edilir. Ana dal bu arada ilerlediyse hızlı regresyon worktree'de yeniden koşar.
   - Sonra ana kopyaya alınır, iki durum var:
     - Ana kopya uygunsa (staged değişiklik yok, dalın dosyaları ve PLAN.md kirli değil) `cherry-pick` yapılır. `[x]` işareti yalnız `-- PLAN.md` yolu verilerek commit edilir.
     - Uygun değilse dal bırakılır, `.mdk-log/birlesim-bekliyor.json`'a yazılır ve **çıkış 10** ("birleştirmeye hazır") döner.
   - `node mdk-isci.mjs birlestir` bekleyenleri yeniden dener.
3. **Zamanlayıcı:** `uygulama/kosu.mjs`.
   - Koşan story'ler `calisanlar` kümesinde tutulur. `calisan` geriye uyum için ilk koşan story ya da `null` olarak kalır.
   - Sıradan başlatılabilen her story tavana kadar hemen başlar.
   - Yolu olan story `mdk-isci.mjs` ile koşar. Tekil story eskisi gibi `mdk-adim.mjs` ile proje kökünde koşar.
   - Çıkış kodlarına göre:
     - 8: story sıranın başına döner.
     - 6: yeni koşu başlamaz, koşanlar biter, kalanlar `bekleyen`e geçer.
     - Başka bir hata: sıra durur, koşanlar biter.
     - 10: başarı sayılır.
   - `durdur` her çocuğu `agacOldur` ile öldürür.
4. **Ekran:**
   - `panel/durum.mjs` `.mdk-log/durum/*.json` dosyalarını `simdiler` olarak verir.
   - Epic ekranında koşan her story "koşuyor" gösterir.
   - Durum çubuğunda "N story koşuyor" ve "M story birleştirmeye hazır" görünür.

Kapsam dışı:
- `mdk-paralel.mjs` CLI'ı olduğu gibi kalır (ileride `mdk-isci`'ye bağlanabilir).
- `mdk-adim.mjs` doğrudan CLI davranışı değişmez.

## Senaryolar
- **S1 (287):** Verilen: 287 `Ne:` satırında `a.mjs:1-50`, 288 `b.mjs:10-20` içeriyor. Olunca: ikisi birlikte sorulduğunda. Beklenen: ikisi de "şimdi başlatılabilir" çıkar.
- **S2 (287):** Verilen: 289 ve 290 aynı `a.mjs` dosyasına dokunuyor. Olunca: ikisi de sıradayken. Beklenen: yalnız 289 başlatılabilir, 290 bekler.
- **S3 (287):** Verilen: bir story'nin `Ne:` satırında yol yok ya da story `PLAN.md`'ye dokunuyor. Olunca: başka bir koşu sürerken. Beklenen: başlatılmaz; hiçbir koşu yoksa tek başına başlar.
- **S4 (287):** Verilen: PLAN'da `Görev kod: m1, m2` ve `Görev eskale: m2, m3` var. Olunca: tavan sorulduğunda. Beklenen: 3.
- **S5 (288):** Verilen: ana kopya temiz, sahte `mdk-adim` geçiyor. Olunca: `mdk-isci.mjs 7` koşunca. Beklenen: story'nin commit'i ana dalda, PLAN'da `- [x] 7.`, worktree silinmiş, çıkış 0.
- **S6 (288):** Verilen: ana kopyada story'nin dokunduğu dosya kirli. Olunca: işçi geçen story'yi almaya çalışınca. Beklenen: ana kopyadaki dosyalar bayt bayt aynı kalır, `mdk/7` dalı durur, `birlesim-bekliyor.json`'da 7 var, çıkış 10.
- **S7 (288):** Verilen: ana kopyada ilgisiz bir dosya kirli. Olunca: işçi geçen story'yi alınca. Beklenen: commit ana dalda, ilgisiz kirli dosya olduğu gibi duruyor.
- **S8 (289):** Verilen: iki bağımsız story ve sahte işçi. Olunca: "Epic'i koştur" denince. Beklenen: ikisi de, ilki bitmeden başlar (aynı anda en çok 2 koşu). `durum().calisanlar` ikisini içerir.
- **S9 (289):** Verilen: Epic 68'den bir story koşuyor. Olunca: Epic 72'nin farklı dosyalara dokunan story'si istenince. Beklenen: sıraya girmeden hemen başlar.
- **S10 (289):** Verilen: biri koşarken diğeri kota (6) veriyor. Olunca: kota gelince. Beklenen: yeni koşu başlamaz, koşan story biter, kalanlar `bekleyen`de açılış saatini bekler.
- **S11 (290):** Verilen: 287 ve 288 aynı anda koşuyor. Olunca: Epic ekranı çizilince. Beklenen: iki kartta da "koşuyor", durum çubuğunda "2 story koşuyor".

## Story taslağı (PLAN.md biçimi; onayda uygulama yazar)

```
- [ ] 287. Bağımsızlık hesabı: hangi story'ler aynı anda koşabilir
  - Kabul: Farklı dosyalara dokunan story'ler aynı anda başlatılabilir sayılır; aynı dosyaya dokunanlar numara sırasıyla bekler; dosyası belli olmayan ya da ortak dosyaya (PLAN.md, test/hepsi.mjs, package.json) dokunan story tek başına koşar; aynı anda koşu sayısı plandaki farklı model sayısını geçmez
  - Ne: Yeni `mdk-bagimsiz.mjs:1-120`. Şu dışa aktarımları yazar:
    - `storyDosyalari(blok)`: `- Ne:` satırındaki dosya yollarını (`yol:bas-bit`, ters tırnaklı ya da çıplak; satır aralığı atılır) ve `- Bağlı: N, M` numaralarını `{ dosyalar: [...], bagli: [...], tekil: bool }` olarak döner. Yol yoksa ya da yollardan biri `PLAN.md`, `test/hepsi.mjs` veya `package.json` ise `tekil: true`.
    - `baslatilabilir(plan, sira, calisanlar, tavan)`: sıradaki numaralardan şimdi başlatılabilecekleri sırayla döner. Kurallar: tavan dolmuşsa boş liste; tekil story yalnız hiçbir koşu yokken ve sıranın başındaysa başlar. Bir story; dosyası koşan bir story'yle ya da sırada kendinden önce gelen bir story'yle çakışıyorsa, `bagli` numaralarından biri sırada ya da koşuyorsa veya kendinden önce tekil bir story bekliyorsa başlamaz.
    - `paralelTavan(plan)`: `Görev kod` ∪ `Görev eskale` içindeki farklı model sayısı, yoksa `Modeller:` satırı, en az 1.
    - `adimBlogu` ve `planSatiri` `mdk-ortak.mjs`'den kullanılır. Yan etki yoktur.
  - Kapı: `node test/mdk-bagimsiz.test.mjs` — geçici PLAN metniyle: (a) `Ne:` içinde `a.mjs:1-50` ve `` `b.mjs:10-20` `` olan iki story birlikte başlatılabilir; (b) ikisi de `a.mjs` içeriyorsa yalnız küçük numaralı başlar; (c) `Ne:` içinde yol olmayan ya da `PLAN.md` içeren story, koşan biri varken başlamaz, kimse koşmuyorsa başlar; (d) `- Bağlı: 287` olan 288, 287 koşarken başlamaz; (e) `Görev kod: m1, m2` + `Görev eskale: m2, m3` için `paralelTavan` 3; tavan 1 iken iki bağımsız story'den yalnız biri döner.

- [ ] 288. İşçi: story kendi kopyasında koşar, ana kopyaya dokunmadan birleşir
  - Kabul: Bir story ana kopyadan ayrı bir çalışma kopyasında geliştirilir; geçince ana dala alınır ve planda bitti işaretlenir; ana kopyada commit edilmemiş iş varsa ona hiç dokunulmaz, story "birleştirmeye hazır" olarak bekler ve sonra tek komutla alınabilir; aynı anda iki birleştirme olmaz
  - Ne: Yeni `mdk-isci.mjs:1-200`. Kullanım: `node mdk-isci.mjs <no>` ve `node mdk-isci.mjs birlestir`.
    - (1) `.mdk-log/wt/isci-<no>` yolunda ana HEAD'den `mdk/<no>` dalıyla worktree açar (`git worktree add -B`). Ana kopyada varsa `node_modules`, `uygulama/node_modules` ve `graphify-out` için worktree'de sembolik bağ kurar.
    - (2) Worktree'de `process.env.MDK_ADIM_BETIGI || <bu dizin>/mdk-adim.mjs` betiğini `<no>` ile koşturur. Ortam: `MDK_PLAN_DOKUNMA=1`, `MDK_METRIK=<ana>/metrikler.jsonl`, `MDK_DURUM=<ana>/.mdk-log/durum/<no>.json`; `MDK_DONMUS` silinir. Çıktı `.mdk-log/isci-<no>.log` dosyasına gider. Çıkış 0 değilse worktree'yi silip aynı kodla çıkar; dal kalır.
    - (3) Çıkış 0 ise `mdk-ortak.mjs` içindeki `kilitAl(process.env.MDK_KILIT || ~/.cache/mdk, 'birlestir')` kilidini alır (alamazsa 1 sn aralıkla 120 sn bekler, sonra çıkış 8). Dalı o anki ana HEAD'e rebase eder; çakışmada rebase'i iptal eder, dal kalır, çıkış 9. Ana HEAD story'nin taban commit'inden ilerlemişse worktree'de `HEPSI_HIZLI=1 node test/hepsi.mjs` koşar; kırmızıysa çıkış 4.
    - (4) Ana kopyada şunlara bakar: staged değişiklik, dalın değiştirdiği dosyalardan kirli olan, kirli `PLAN.md`. Biri varsa `{no, dal, ts}` kaydını `.mdk-log/birlesim-bekliyor.json`'a ekler ve çıkış 10 verir. Yoksa dal commit'lerini `git cherry-pick` ile alır, `PLAN.md`'de `- [ ] <no>.` satırını `- [x]` yapar ve `git commit -m "adım <no>: [x] işaretlendi (paralel)" -- PLAN.md` ile commit eder. Sonra worktree'yi siler, kilidi bırakır, çıkış 0.
    - `birlestir` alt komutu bekleyen kayıtlar için (3)-(4)'ü yeniden dener.
    - Dosyanın başında çıkış kodları yazar: 0 alındı · 2/4/5/6/8 mdk-adim'den · 9 çakışma · 10 birleştirmeye hazır.
  - Kapı: `node test/mdk-isci.test.mjs` — geçici git deposunda: PLAN.md'de `- [ ] 7.` var. `MDK_ADIM_BETIGI` olarak verilen sahte betik `yeni.txt` yazıp commit eder ve 0 döner; `MDK_KILIT` geçici dizindir. (a) Temiz ana kopyada çıkış 0, `yeni.txt` ana dalda, PLAN'da `- [x] 7.`, `.mdk-log/wt/isci-7` yok. (b) Ana kopyada `yeni.txt` önceden kirli (izlenmeyen) ise çıkış 10; ana kopyadaki tüm dosyalar ve PLAN.md bayt bayt aynı; `mdk/7` dalı var; `.mdk-log/birlesim-bekliyor.json` 7'yi içeriyor. Kirli dosya silinip `birlestir` koşunca çıkış 0 ve `yeni.txt` ana dalda. (c) İlgisiz `not.txt` kirliyken çıkış 0, `not.txt` içeriği değişmemiş. (d) Sahte betik 2 dönerse çıkış 2, ana dal HEAD'i değişmemiş.

- [ ] 289. Zamanlayıcı: uygulama bağımsız story'leri ve Epic'leri aynı anda koşturur
  - Kabul: "Epic'i koştur" denince birbirinden bağımsız story'ler aynı anda başlar; bir Epic koşarken başka bir Epic'in bağımsız story'si beklemeden başlar; aynı dosyaya dokunan story'ler sırayla koşar; kota dolunca yeni koşu başlamaz, kalanlar açılış saatini bekler; "Durdur" bütün koşuları durdurur; dosyası belli olmayan story'ler eskisi gibi tek tek koşar
  - Ne: `uygulama/kosu.mjs:1-246`.
    - `calisan` → `calisanlar` (Map no→bağlam). `durum()` `calisan` alanını ilk koşan story ya da `null` olarak korur, `calisanlar: [...]` ekler.
    - `siradakiniBaslat` döngüye döner: PLAN.md'yi okur, `mdk-bagimsiz.mjs`'den `baslatilabilir(plan, sira, calisanlar, paralelTavan(plan))` ile seçilen her story'yi başlatır. Tekil olmayan story `isciBetigi` (yeni parametre, varsayılan `join(mdkKok, 'mdk-isci.mjs')`) ile, tekil story eskisi gibi `adimBetigi` ile koşar; ikisinde de `cwd: kok`.
    - Çıkış kodlarına göre: 0 ve 10 başarı (`son` kaydı, sonra yeniden `siradakiniBaslat`). 8 ve başka bir koşu sürüyorsa story sıranın başına döner. 6 ise yeni başlatma durur; koşanlar bitince kalan sıra ve 6 veren story `beklemeKur` ile beklemeye geçer. Başka hata: sıra temizlenir, koşanlar sürer, `durdu` olayı gönderilir.
    - `durdur` her çocuğu `mdk-ortak.mjs` içindeki `agacOldur(pid, 'SIGTERM')` ile öldürür ve hepsinin kapanmasını bekler. `acilisHesapla` `durum.json` ile `.mdk-log/durum/*.json` içindeki en geç `acilis`'i alır.
    - `CIKIS_SOZLUGU`'na `9: 'ana dala alınırken çakıştı'` ve `10: 'birleştirmeye hazır (ana kopyada commit edilmemiş iş var)'` eklenir.
  - Kapı: `node test/uygulama-kosu-paralel.test.mjs && node test/uygulama-kosu.test.mjs`. Yeni testte enjekte `spawn`, sahte `isciBetigi`/`adimBetigi` (`.basladi-<no>` yazar, `.sal-<no>` dosyasını bekler, eşzamanlı sayıyı `.eszamanli.log`'a ekler) ve PLAN'da `Görev kod: m1, m2` var. (a) `Ne:` içinde `a.mjs:1-5` ve `b.mjs:1-5` olan 91 ile 92 için `kostur([91,92])`: `.sal` yazılmadan ikisinin de `.basladi`'sı oluşur, `durum().calisanlar` ikisini içerir, eşzamanlı en çok 2. (b) İkisi de `a.mjs` ise 92, 91 bitene kadar başlamaz. (c) 91 koşarken `kostur([93])` (farklı Epic, `c.mjs`) 93'ü hemen başlatır. (d) 91 kod 6 dönerken 92 koşuyorsa yeni story başlamaz; 92 bitince `durum().bekleyen.nolar` 91'i içerir. (e) `durdur()` sonrası `calisanlar` boş, `calisan` null. Eski test (`Ne:` yolu yok, sıralı) değişmeden yeşil kalır.

- [ ] 290. Ekran: aynı anda koşan story'ler ve birleştirmeyi bekleyenler görünür
  - Kabul: Aynı anda koşan her story'nin kartında "koşuyor" ve kendi modeli, denemesi görünür; durum çubuğu kaç story'nin koştuğunu ve kaçının birleştirmeyi beklediğini söyler
  - Ne: `panel/durum.mjs:40-60`: `durum.json`'a ek olarak `.mdk-log/durum/*.json` dosyalarını okuyup `sonuc.simdiler = [...]` verir (bozuk dosya atlanır). `uygulama/ekran/epic.mjs:150-175`: `kosuyor`/`canliSatir` önce `kosu.calisanlar` ve `simdiler` içinden story'nin kendi kaydına bakar, yoksa eski `simdi`'ye düşer. `uygulama/ekran/durum-cubugu.mjs:38-73`: `kosu.calisanlar.length > 1` ise `{ metin: 'N story koşuyor', tur: 'normal' }`, `kosu.son` içinde kod 10 olanlar varsa `{ metin: 'M story birleştirmeye hazır', tur: 'uyari' }` ekler.
  - Kapı: `node test/uygulama-kosu-paralel-ekran.test.mjs` — (a) `storyHtml` 287 ve 288 için `kosu = { calisanlar: [287, 288], simdiler: [{adim:287, model:'m1', deneme:1, durum:'kosuyor'}, {adim:288, model:'m2', deneme:1, durum:'kosuyor'}] }` ile ikisinde de "koşuyor" ve kendi modelini basar; (b) `cubukVerisi(null, null, null, { calisanlar: [1,2], son: { 3: { kod: 10 } } })` "2 story koşuyor" ve "1 story birleştirmeye hazır" içerir; (c) geçici dizinde `.mdk-log/durum/5.json` olan `panel/durum.mjs` görüntüsü `simdiler` içinde `adim: 5` verir.
  - İncele: evet
```

Koşu sırası:
1. `node mdk-paralel.mjs 287 288` (farklı dosyalar; paralelin kendisini de sınar).
2. Sonra `289`, sonra `290`.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 1, durum 2 (adlar: "birleştirmeye hazır" terimi/durumu, "N story koşuyor" durum satırı)
- Kod: dosya 6, satır ~560, yeni dosya 2, yeni bağımlılık 0
- Sadeleştirme: kullanıcıya ayar ya da yeni düğme yok; hangi story'lerin aynı anda koşacağı ve üst sınır otomatik hesaplanır; dosyası belli olmayan story eski sıralı yolda kalır; mdk-paralel CLI ve mdk-adim davranışı değişmez.

## Hazır çözüm
- **Yeniden kullanılacak kod:**
  - `mdk-ortak.mjs` içinden: `kilitAl`/`kilitBirak` (birleştirme kilidi `mdk-dagit.mjs` ile aynı ad, `birlestir`), `agacOldur` (süreç ağacı öldürme), `adimBlogu`/`planSatiri` (PLAN ayrıştırma).
  - `mdk-paralel.mjs` içinden: worktree açma ve cherry-pick akışı, `MDK_PLAN_DOKUNMA` ve `MDK_METRIK` ortamı.
  - `mdk-adim.mjs` zaten `MDK_DURUM` ortamına saygı duyuyor, bu yüzden story başına durum dosyası için ona dokunmak gerekmiyor.
- **Geriye uyum:** `Ne:` yolu olmayan story tekildir. Bu yüzden `test/uygulama-kosu.test.mjs`'nin "aynı anda iki koşu olmaz" senaryosu (fixture'larda `Ne:` yok) değişmeden geçer. `durum().calisan` alanı da korunur. Planlayıcı kuralı zaten her story'ye `Ne: dosya:bas-bit` yazdırdığı için gerçek story'ler paralele uygundur.
- **Ana kopya güvenliği:** İşçinin ana kopyada yaptığı yazma işlemleri yalnız iki tane: `cherry-pick` ve `-- PLAN.md` yollu commit. İkisi de ancak dokunacakları dosyalar temizken yapılır. Diğer durumda iş dalda kalır ve çıkış 10 döner.
- **Bilinen riskler:**
  - (1) Aynı anda N worktree hızlı regresyon koşar. Sabit port kullanan testler (`test/uygulama-kopru.test.mjs` 4747) çakışıp yanlış kırmızı verebilir. Doğrulamada gözlenirse o test `HEPSI_HIZLI`'da atlanacak biçimde planlayıcı düzeltir.
  - (2) Mantıksal bağımlılık dosya çakışması olmadan da var olabilir (B, A'nın yeni fonksiyonunu kullanır). Bunun için `- Bağlı: N` kaçış yolu var.
  - (3) Ücretsiz kota paralelde daha çabuk biter. Tavan, model sayısıyla sınırlı.
- **Epic sonu (Claude):**
  - `CLAUDE.md` Süreç bölümünde "Paralel" maddesi güncellenir: uygulama bağımsız story'leri kendiliğinden paralel koşar, çıkış 9/10 eklenir, `node mdk-isci.mjs birlestir` yazılır.
  - `docs/gunluk.md`'ye ölçüm notu düşülür.
  - Canlı panel yeniden başlatılır.

## Doğrulama
1. Her story kapısı koşturucu içinde (`mdk-adim.mjs` / `mdk-paralel.mjs`).
2. 289 sonrası uygulamada gerçek deneme:
   - Epic 72 dışında, farklı dosyalara dokunan iki küçük deneme story'si Electron uygulamasından "Epic'i koştur" ile başlatılır. İkisi aynı anda "koşuyor" görünmeli.
   - Koşu sürerken ana kopyada izlenmeyen bir dosya bırakılır. Story bitince dosya yerinde ve içeriği aynı olmalı.
   - Ekran görüntüsü alınır.
3. Push öncesi tam `node test/hepsi.mjs` yeşil.
