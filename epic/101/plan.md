# Epic 101 — Alt yürütücü kapı verimi ve maliyet ölçümü

## Bağlam
Story 361'den beri kapı üretimi %24'e düştü; nedeni `mdk-senaryo.mjs` içindeki ayrıştırıcı hatası (`epic/101/is.md`). Ayrıca yürütücü, projenin değişmeyen bilgisini her denemede yeniden keşfediyor. Bu Epic sırayla dört şeyi yapar: kontrolü düzeltir, modele aynı kontrolü öz-denetim komutu olarak verir, kapı ve kod rehberlerini isteme ekler, etkiyi maliyetle ölçer.

Önerilen kural, reddedilen 11 gerçek kapının 10'unu kabul ediyor; kalan tek ret 379, çünkü orada mesaj `${senaryo}:` şablonuyla yazılmış. `test/kapi-devam` testinin doğru, sırasız ve mesajsız örnekleri de eskisi gibi sonuç veriyor.

Önyükleme: 384'ün kapısını kapı modeli yazamaz, çünkü kapı bugünkü hatalı kontrolden geçmek zorunda. Bu yüzden `test/senaryo-denetim.test.mjs`'yi planlayıcı yazar ve kırmızılığını doğrular. 386'nın rehber metinleri (`esit/mdk-kapi.SKILL.md`, `esit/mdk-kod.SKILL.md`) kural belgesi olduğu için onları da planlayıcı yazar; story yalnız ekleme ve kurulum düzeneğini kodlar.

## Senaryolar
1. Beklenen değeri metin olan `assert.equal(kip, 'plan', 'Senaryo 1: …')` biçimi kabul edilir.
2. Dosya başında senaryo listesi açıklaması olsa da etiketler sıralı sayılır.
3. Gerçekten etiketsiz ya da sırasız kapı reddedilir; ipucu sorunu aynen söyler.
4. Model `node kapi-denetle.mjs --adim N` ile koşturucunun kontrollerini bitirmeden önce çalıştırır.
5. Kapı ve kod görevine kendi rehberi eklenir; `MDK_REHBER=0` ya da A/B ile kapatılabilir.
6. Rapor, iyileştirme grubuna göre geçen kapı başına ve biten story başına toplam maliyeti verir.

## Story'ler

- [ ] 384. Senaryo kontrolü doğru yazılmış mesajları görür ve ret ipucu sorunu aynen söyler
  - Kabul: Verilen etiketli ve beklenen değeri metin olan `assert.equal(kip, 'plan', 'Senaryo 1: …')` ile önceki argümanında metin bulunan `assert.ok(existsSync(join(R, 'a.json')), 'Senaryo 1: …')` vakaları, olunca `siraDenetle` çağrılır, beklenen null döner; Verilen dosya başında `// Senaryo 1..3` açıklama listesi ve ardından sıralı etiketli vakalar, olunca `siraDenetle` çağrılır, beklenen null döner; Verilen etiketleri 1, 3, 2 sırasıyla ilk kez görünen ya da Senaryo 2 için hiçbir `'Senaryo 2:` metni olmayan kapı, olunca `siraDenetle` çağrılır, beklenen sorun metni ilgili numarayı söyler; Verilen `kapi_senaryo` ile reddedilen sırasız kapı, olunca sonraki deneme istemi üretilir, beklenen istem `siraDenetle`'nin sorun metnini aynen içerir
  - Ne: `mdk-senaryo.mjs:66-91`: `mesajDizeleri` kaldırılır. `siraDenetle` iki kuralı şöyle uygular. Sıra: `// Senaryo N` etiketlerinden her numaranın yalnız ilk görünüşü alınır ve bunlar artan sırada olmalıdır; sorun metni `Senaryo etiketleri sıralı değil: A → B`. Mesaj: etiketlenen her N için dosyada tırnakla başlayan `'Senaryo N:` metni (tek tırnak, çift tırnak ya da ters tırnak) bulunmalıdır; sorun metni `Senaryo N: hiçbir assert/throw mesajı 'Senaryo N:' ile başlamıyor`. `mdk-adim-kapi.mjs:74-90` `kapiIpucu`: `kapi_senaryo` dalında kapsam eksik ya da fazla değilse, diskteki eksik kapı dosyalarının `siraDenetle` sorun metni ipucuna aynen eklenir (ör. `Kapı denetimi: <sorun>. Bunu düzelt.`); bugünkü genel cümle sorun bulunamazsa kalır. Mevcut `test/kapi-devam` testi değişmeden yeşil kalmalı.
  - Kapı: `node test/senaryo-denetim.test.mjs` (Kabul senaryolarının hepsi denetlenir; kapıyı planlayıcı yazar)

- [ ] 385. Kapı yazan model, koşturucunun kontrollerini bitirmeden önce kendisi çalıştırır
  - Kabul: Verilen etiketleri eksik ya da sırasız kapı dosyası, olunca `node kapi-denetle.mjs --adim N` çalışır, beklenen çıkış 1 ve sorun metni (eksik numara ya da sıra) yazılır; Verilen kod yazılmadan geçen kapı, olunca aynı komut çalışır, beklenen çıkış 1 ve "kod yazılmadan geçiyor" iletisi; Verilen sözdizimi temiz, senaryoları kapsayan ve kırmızı kapı, olunca aynı komut çalışır, beklenen çıkış 0 ve "temiz" iletisi; Verilen kapı üretim görevi, olunca istem kurulur, beklenen istemde adım numarasıyla öz-denetim komutu ve "bitirmeden çalıştır, temiz değilse düzelt" talimatı geçer
  - Ne: `kapi-denetle.mjs:1-49`: dışa açık `kapiDenetimi({ blok, kapilar, kok })` eklenir. Sırayla eksik dosyayı (`kapi_eksik`), `.mjs` için `node --check`'i (`kapi_sozdizimi`), `kapsamDenetle` + `siraDenetle`'yi (`kapi_senaryo`, ileti sorun metni) ve kapı komutlarının kırmızılığını (`kabukKos`; yeşilse `kapi_yesil`, ileti "kod yazılmadan geçiyor") sınar; `{ neden, ileti }` ya da null döner. Yeni CLI kipi `--adim N [PLAN.md]`: bloğu `adimBlogu` ile alır, `kapiDenetimi`'yi koşar, sorun varsa iletiyi basıp 1, yoksa "temiz" basıp 0 ile çıkar. `mdk-adim-kapi.mjs:125-148`: aynı denetim `kapiDenetimi`'den gelir (tek kaynak); `kapi_kapsam` (başka dosyaya dokunma) burada kalır. `mdk-adim-kapi.mjs:113-121` kapı istemine şu satır eklenir: "Bitirmeden node <selfDir>/kapi-denetle.mjs --adim N çalıştır; temiz demiyorsa söylediğini düzelt ve yeniden çalıştır." `test/kapi-devam` ve `test/mdk-adim` testleri değişmeden yeşil kalmalı.
  - Bağlı: 384
  - Kapı: `node test/kapi-oz-denetim.test.mjs` (Kabul senaryolarının hepsi denetlenir; istem için `kapiUret`'e sahte `calistir` verilip istem yakalanır)

- [ ] 386. Kapı ve kod görevine kendi rehberi eklenir ve rehberler opencode skill'i olarak kurulur
  - Kabul: Verilen kapı üretim görevi, olunca istem kurulur, beklenen `esit/mdk-kapi.SKILL.md` gövdesi (YAML başlığı olmadan) istemde geçer; Verilen kod görevi, olunca istem kurulur, beklenen `esit/mdk-kod.SKILL.md` gövdesi istemde, kapı rehberi istemde yok; Verilen `MDK_REHBER=0`, olunca kapı ya da kod istemi kurulur, beklenen hiçbir rehber metni yok; Verilen geçici HOME, olunca `node mdk-esitle.mjs` çalışır, beklenen `~/.config/opencode/skills/mdk-kapi/SKILL.md` ve `~/.config/opencode/skills/mdk-kod/SKILL.md` esit kaynaklarıyla aynı
  - Ne: `mdk-rehber.mjs` (yeni, ~30 satır): `rehberMetni(gorev, { selfDir, env })`: `gorev === 'kapi'` için `esit/mdk-kapi.SKILL.md`, kod görevleri (`kod`, `eskale`, `mekanik`) için `esit/mdk-kod.SKILL.md`; dosyanın başındaki `---` YAML başlığını atar ve `## Rehber` başlığıyla döner; `env.MDK_REHBER === '0'` ise ya da dosya yoksa `''`. `mdk-adim-kapi.mjs:113-121` kapı istemine, `mdk-adim.mjs` kod istemi kurulumuna (`KURALLAR` ile aynı yerde, ~236 ve istem birleştirme satırı) `rehberMetni` eklenir. `mdk-esitle.mjs:13-18`: `ba-pm-bakis` kalıbıyla `esit/mdk-kapi.SKILL.md` ve `esit/mdk-kod.SKILL.md` dosyaları `~/.config/opencode/skills/<ad>/SKILL.md`'ye kopyalanır. Rehber metinlerini planlayıcı yazar (story öncesi commit); story yalnız düzeneği kodlar.
  - Bağlı: 385
  - Kapı: `node test/rehber-istem.test.mjs` (Kabul senaryolarının hepsi denetlenir; kod istemi `mdk-adim` sahte opencode kalıbıyla, `MDK_OPENCODE` sahte betiği istemi dosyaya yazar)

- [ ] 387. Metrik kayıtları açık iyileştirmeleri taşır ve maliyet raporu bunları karşılaştırır
  - Kabul: Verilen kapı ya da kod denemesi, olunca metrik satırı yazılır, beklenen satırda `denetim: 2`, `ozdenetim` (0/1), `rehber` (0/1), kapı satırında da `okunan_dosya` ve `okunan_satir` alanları; Verilen `MDK_AB=rehber`, olunca tek ve çift numaralı iki story koşar, beklenen çift numaralıda `rehber: 1` ve rehber istemde, tek numaralıda `rehber: 0` ve rehber yok; Verilen iki gruba ait kapı ve kod satırları içeren `metrikler.jsonl`, olunca `node mdk-maliyet.mjs --verim --json` çalışır, beklenen her grup için deneme sayısı, kabul oranı, ilk denemede kabul oranı, ortalama token, maliyet, süre ve okunan dosya ile geçen kapı başına toplam maliyet (başarısız denemeler dahil) ve biten story başına toplam maliyet (kapı + kod + eskale); Verilen alanları olmayan eski satırlar, olunca rapor çalışır, beklenen bunlar "önce" grubunda sayılır ve rapor çökmez
  - Ne: `mdk-rehber.mjs`: `rehberAcik(n, env)` eklenir: `MDK_REHBER === '0'` ise kapalı; `MDK_AB === 'rehber'` ise story numarası çiftse açık, tekse kapalı; yoksa açık. `rehberMetni` de buna uyar. `mdk-adim-kapi.mjs:150-153` kapı `yazMetrik` satırına ve `mdk-adim.mjs:432` kod `yazMetrik` satırına `denetim: 2`, `ozdenetim: env.MDK_OZDENETIM === '0' ? 0 : 1` (kapı istemindeki öz-denetim satırı da bu bayrağa uyar), `rehber: rehberAcik(...) ? 1 : 0` eklenir; kapı satırına `okunan_dosya`/`okunan_satir` (`olaylariTopla` zaten veriyor) eklenir. `mdk-maliyet.mjs`: yeni `--verim` kipi (`--gun N`, `--json` ile): satırları `denetim|ozdenetim|rehber` grubuna ayırır (alan yoksa "önce"), tabloyu basar. Başlığa `maliyet` alanının opencode liste fiyatı tahmini olduğu, Go aboneliğinin `fiyat.json`'dan ayrı geldiği yazılır.
  - Bağlı: 386
  - Kapı: `node test/maliyet-verim.test.mjs` (Kabul senaryolarının hepsi denetlenir; rapor geçici `metrikler.jsonl` ile, A/B için `rehberAcik` saf işlevi ve kapı istemi sahte `calistir` ile)

## Hazır çözüm
- Aranan: assert mesajlarını sağlam ayrıştıran bir yardımcı. Bulunan: depoda yok; `mesajDizeleri` hatalı. Neden yetmedi: ayrıştırmaya gerek yok; kuralın amacı (her senaryonun mesajında adının geçmesi) düz metin aramayla sağlanıyor.
- Aranan: kapı denetimi için tek kaynak. Bulunan: `kapi-denetle.mjs` (yalnız plan düzeyi ve zayıf kapı uyarısı), `mdk-adim-kapi.mjs:125-148` (satır içi). Neden yetmedi: model aynı kontrolü çalıştıramıyor; ikisi tek işlevde birleşiyor.
- Aranan: skill dağıtımı. Bulunan: `mdk-esitle.mjs` Claude skill'lerini kuruyor; opencode 1.19.5 `skills/**/SKILL.md` biçimini okuyor. Neden yetmedi: skill'i yüklemek modelin kararına kalıyor; bu yüzden isteme ekleme asıl yol, skill kurulumu ek.
- Aranan: maliyet raporu. Bulunan: `mdk-maliyet.mjs` (ay ve Epic dökümü), `karsilastir.mjs` (model tablosu). Neden yetmedi: iyileştirme grubuna göre geçen kapı ve biten story başına toplam maliyet yok.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 2, durum 0
- Kod: dosya 7, satır ~230, yeni dosya 1, yeni bağımlılık 0
