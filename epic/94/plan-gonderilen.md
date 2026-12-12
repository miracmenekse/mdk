# Epic 94 — Paralel koşu sınırı model seçiminden ayrılır

## Bağlam
Bugün uygulamadaki "Koştur" aynı anda en çok `Görev kod` ∪ `Görev eskale` model sayısı kadar story başlatıyor (`mdk-bagimsiz.mjs:77-87` `paralelTavan`). Ayrıca `mdk-adim.mjs:349-560` model kilidi, aynı modeli aynı anda iki story'de kullandırmıyor. Kilitli model atlanıyor, hepsi kilitliyse story bekliyor ve sonunda çıkış 8 veriyor. Sonuç olarak tek modelli bir planda paralellik 1'e iniyor.

Kullanıcının kararı:
- Model listesi yalnızca "1. model fail olursa sıradaki" anlamını taşır.
- Paralellik bağımsızlık hesabıyla (dosya çakışması, `Bağlı:`, tekil story) belirlenir. Üst sınır modelden bağımsız sabit bir ayardır: `ayar.json` → `paralelTavan`, varsayılan **5**. Ayarlar ekranı ayrı bir Epic'te yapılacak; bu Epic yalnız ayarı ekler.
- Model kilidi zorunlu değil, kaldırılır. Her model çağrısı ayrı bir opencode oturumu açar. Kilit yalnızca kotayı yaymak için konmuştu; kota dolunca zaten çıkış 6 akışı var.

Kilidin diğer kullanımları ayrı amaçlıdır ve korunur: `mdk-isci`/`mdk-dagit` birleştirme kilidi, `mdk-olay`, `mdk-uyandir`, `kilitAl` yardımcısının kendisi.

## Senaryolar
1. Verilen `ayar.json` içinde `"paralelTavan": 3` var, olunca `ayarOku` çağrılır, beklenen `paralelTavan: 3`. Verilen alan yok ya da geçersiz (0, -2, "x", 2.5), olunca `ayarOku` çağrılır, beklenen `paralelTavan: 5`.
2. Verilen `ayar.json` içinde `paralelTavan: 3` var, olunca `ayarYaz(dosya, { proje: '/y' })` çağrılır, beklenen dosyada `paralelTavan` 3 olarak kalır.
3. Verilen PLAN'da yalnız `Görev kod: m1` (tek model) var ve dosyaları çakışmayan 3 story bekliyor, olunca `kosuYoneticisi({ tavan: () => 3 })` ile koştur denir, beklenen üçü de aynı anda başlar.
4. Verilen `tavan: () => 2` ve çakışmayan 3 story, olunca koştur denir, beklenen 2 story başlar, 3. sırada bekler ve biri bitince başlar.
5. Verilen `tavan` parametresi verilmemiş `kosuYoneticisi` ve tek modelli planda çakışmayan 6 story, olunca koştur denir, beklenen 5 story başlar, 6. sırada bekler.
6. Verilen `baslatilabilir` tavan argümanı olmadan çağrılır ve 6 bağımsız story vardır, olunca hesap yapılır, beklenen 6'sı da seçilir. `mdk-bagimsiz.mjs` artık `paralelTavan` dışa aktarmaz.
7. Verilen iki ayrı depo aynı tek modelli planla (`Görev kod: m/a`) aynı anda `mdk-adim` koşar ve A'nın modeli 4 sn sürer, olunca B başlar, beklenen B beklemeden (< 3 sn) `m/a` ile çağrılır ve ikisi de çıkış 0 verir.
8. Verilen `MDK_KILIT` dizini ve modeli uyuyan bir koşu, olunca model çalışırken dizine bakılır, beklenen `m_a.kilit` dosyası yoktur.
9. Verilen `Görev kod: m/a, m/b` ve `m/a` kapıyı geçemez, olunca `mdk-adim` koşar, beklenen `m/b` denenir ve geçer (yedek model sırası korunur).

## Story'ler

- [ ] 372. paralel tavan: model sayısından ayrılır, ayar.json `paralelTavan` (varsayılan 5)
  - Kabul: Verilen ayar.json `{"paralelTavan":3}`, olunca ayarOku, beklenen paralelTavan 3; Verilen alan yok ya da 0, -2, "x", 2.5, olunca ayarOku, beklenen paralelTavan 5; Verilen ayar.json paralelTavan 3, olunca ayarYaz(dosya,{proje:'/y'}), beklenen dosyada paralelTavan 3 korunur; Verilen PLAN'da yalnız `Görev kod: m1` ve dosyaları çakışmayan 3 story, olunca kosuYoneticisi({tavan:()=>3}) ile kostur, beklenen üçü aynı anda başlar; Verilen tavan ()=>2 ve çakışmayan 3 story, olunca kostur, beklenen 2 başlar, 3. sırada bekler ve biri bitince başlar; Verilen tavan parametresi yok ve tek modelli planda çakışmayan 6 story, olunca kostur, beklenen 5 başlar, 6. sırada bekler; Verilen 6 bağımsız story, olunca baslatilabilir tavan argümanı olmadan çağrılır, beklenen 6'sı da seçilir ve mdk-bagimsiz.mjs paralelTavan dışa aktarmaz.
  - Ne: `uygulama/ayar.mjs:8-27`: `ayarOku` `paralelTavan` döner (pozitif tam sayı değilse 5), `ayarYaz` korur (otomatikKosu kalıbıyla). `uygulama/kosu.mjs:33`: `paralelTavan` içe aktarımı ve yedeği silinir. `uygulama/kosu.mjs:82-96`: `kosuYoneticisi` parametresine `tavan = () => 5` eklenir. `uygulama/kosu.mjs:314`: `Number(tavan()) || 5` baslatilabilir'e geçer. `uygulama/ana.mjs:122-127`: `tavan: () => ayarOku(ayarDosyasi()).paralelTavan`. `mdk-bagimsiz.mjs:1-3,77-89`: `paralelTavan` silinir, `baslatilabilir` varsayılan tavanı `Infinity` olur, kullanılmayan `modelListesi`/`planSatiri` içe aktarımı ve başlık yorumundaki "model tavanı" kalkar.
  - Kapı: `node test/paralel-tavan-ayar.test.mjs`

- [ ] 373. mdk-adim: model kilidi kaldırılır, aynı model eşzamanlı story'lerde kullanılabilir
  - Kabul: Verilen iki ayrı depo aynı anda tek modelli planla (`Görev kod: m/a`) mdk-adim koşar ve A'nın sahte modeli 4 sn uyur, olunca B başlar, beklenen B 3 sn dolmadan m/a ile çağrılır ve ikisi de çıkış 0; Verilen MDK_KILIT dizini ve sahte modeli 4 sn uyuyan koşu, olunca model uyurken (modeller.log yazıldıktan sonra) dizine bakılır, beklenen `m_a.kilit` dosyası yoktur; Verilen `Görev kod: m/a, m/b` ve m/a kapıyı geçemez, olunca mdk-adim koşar, beklenen m/b denenir ve çıkış 0.
  - Ne: `mdk-adim.mjs:349-560`: `KILIT_DIR`, `KILIT_BEKLE`, `KILIT_TAVAN`, `kilitAl`/`kilitBirak` çağrıları (356, 373, 438, 548), `bekleyen` listesi ve "hepsi kilitli → bekle / çıkış 8" dalı silinir. Döngü, aday modelleri sırayla dener, sonra eskale yapar. `mdk-adim.mjs:36`: içe aktarımdan `kilitAl, kilitBirak` çıkar. `mdk-adim.mjs:3`: başlık yorumundan çıkış 8 kalkar. `mdk-ortak.mjs` ve diğer kilit kullanıcıları değişmez.
  - Kapı: `node test/model-kilit-yok.test.mjs`

372 dört dosyaya dokunuyor: `uygulama/ana.mjs` tek satırlık bağlantı, `mdk-bagimsiz.mjs` yalnız silme; toplam değişiklik ~60 satırın altında. İki story farklı dosyalara dokunduğu için paralel koşabilir: 372 → `uygulama/*`, `mdk-bagimsiz.mjs`; 373 → `mdk-adim.mjs`.

## Hazır çözüm
- **Onaydan sonra, koşudan önce planlayıcının yapacakları:** Eski davranışı sınayan testleri, koddan önce ve sonra yeşil kalacak biçimde ayıklarım. Bunu `gelistir` öncesi ayrı bir commit'te yaparım.
  - `test/mdk-bagimsiz.test.mjs:163-178`: `paralelTavan` vakası ve içe aktarımı silinir. Kalmazsa 372 sonrası hızlı regresyon kırmızı olur.
  - `kosuYoneticisi(...)` çağrıları: her birine, planının bugünkü model sayısına eşit açık bir `tavan: () => N` eklenir. N, `Görev kod` ∪ `eskale` sayısıdır; o yoksa `Modeller`, o da yoksa 1. Şimdi bilinmeyen parametre yok sayılır, 372'den sonra aynı sınır açıkça verilir; iki hâlde de yeşil kalır.
    - Dosyalar: `test/uygulama-kosu-paralel.test.mjs` (185, 296, 382, 426, 503, 595, 658; Senaryo 1'deki tavan=2 sınaması böylece korunur), `test/uygulama-kosu.test.mjs` (195-496 arası 10 çağrı), `test/kosu-durdur-no.test.mjs` (88, 142), `test/mdk-uzlas.test.mjs:88`, `test/uygulama-otonom.test.mjs:50` (`olusur`).
    - `test/uygulama-kosu-paralel-ekran.test.mjs` ve `test/ana-kopya-kosu-yok.test.mjs`: tavana bağımlılık var mı, okunup gerekirse aynı yolla sabitlenir.
    - Commit'ten önce bu dosyalar tek tek koşulur, yeşil olmalı.
  - `test/mdk-adim.test.mjs:190-206`: `kilit_bekle`, `kilit_ikinci`, `kilit_tavan` vakaları ve varsayılan listedeki adları silinir. Yavaş testtir, tam `hepsi.mjs`'te kırılırdı.
- **Örnek kod (372):**
  ```js
  // uygulama/ayar.mjs
  const t = Number(veri?.paralelTavan);
  paralelTavan: Number.isInteger(t) && t > 0 ? t : 5,
  // uygulama/kosu.mjs — parametre: tavan = () => 5,
  const sinir = Number(tavan()) || 5;
  const secilenler = baslatilabilir(plan, sira, [...calisanlar.keys()], sinir);
  ```
- **Örnek kod (373, mdk-adim.mjs):** `while (aday.length) { for (const m of aday) { …deneme… if (durdu === 'sorun') break; } if (!eskaleDenendi && !SAGLAYICI && durdu !== 'sorun' && ESKALE.length) { …aday = ESKALE; continue; } break; }`. İç deneme gövdesi (357-547) aynen kalır, yalnız `kilitBirak` satırları gider.
- **Koşu:** `node mdk-epic.mjs gelistir 94` → `node mdk-paralel.mjs 372 373`.
- **Epic sonunda planlayıcı:**
  - `CLAUDE.md` "Paralel" maddesindeki "tavan = Görev kod ∪ Görev eskale model sayısı" ifadesi "tavan = ayar.json `paralelTavan` (varsayılan 5)" olur.
  - Çıkış kodlarından 8 kalkar.
  - `docs/gunluk.md`'ye gerekçe notu yazılır: kilit kotayı yaymak içindi, kota akışı çıkış 6 ile duruyor.
  - `uygulama/kosu.mjs`'deki çıkış 8 işleme dalı zararsızdır, ayrı sadeleştirmeye bırakılır.
- **Doğrulama:**
  - Kapılar ve `HEPSI_HIZLI=1 node test/hepsi.mjs` koşturucu içinde koşar.
  - Push öncesi tam `node test/hepsi.mjs` yeşil olmalı.
  - Elle deneme: masaüstü uygulamasında tek modelli planla 3 bağımsız story koşturulur; üçünün aynı anda "koşuyor" göründüğü izlenir.
- **Kapsam dışı:** Ayarlar ekranı (kullanıcının ayrı Epic'i). `paralelTavan` şimdilik yalnız `ayar.json`'dan değişir.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: ayar.json `paralelTavan` alanı, ekransız)
- Kod: dosya 5, satır ~65, yeni dosya 0, yeni bağımlılık 0 (`uygulama/ayar.mjs`, `uygulama/kosu.mjs`, `uygulama/ana.mjs`, `mdk-bagimsiz.mjs`, `mdk-adim.mjs`; ~20 eklenen, ~45 silinen)
- Sadeleştirme: model kilidi bekleme döngüsü ve çıkış 8 yolu kalkar; paralellik tek kurala (bağımsızlık + sabit tavan) iner.
