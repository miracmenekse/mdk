# MDK (MM Development Kit)
[English](README.md) · **Türkçe**

![Node](https://img.shields.io/badge/Node.js-yerle%C5%9Fik%20mod%C3%BCller-339933) ![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20(denenmedi)-lightgrey) ![Dil](https://img.shields.io/badge/aray%C3%BCz-T%C3%BCrk%C3%A7e-red)

> **MDK: zaten ödediğin aboneliklerle, testi geçmeden "bitti" demeyen yapay zekâ geliştirme.**

## 📌 Proje hakkında

Yapay zekâ ile uygulama geliştiren biri iki sorunu çok sık yaşar. Birincisi maliyetin önceden bilinememesi: kredi ile çalışan araçlarda ajan kendi hatasını düzeltmeye çalışırken krediyi yakar ("ölüm döngüsü"). İkincisi işin gerçekten bitip bitmediğinin bilinememesi: ajan "yaptım" der ama kimse sınamamıştır. Teknik olmayan kişi için bunlara bir üçüncüsü eklenir: terminalde ne olduğunu anlamak zordur.

MDK işi sade dille yazılmış **senaryolara** böler. Kullanıcı bu senaryoları onaylar, kapı (test) bu senaryolardan türetilir, kodu ucuz bir model yazar ve iş ancak kapı yeşil olunca bitmiş sayılır. Model olarak kullanıcının zaten ödediği abonelikler kullanılır (Claude Pro, OpenCode Go, Antigravity). Paralel ajan, worktree ve canlı izleme gibi artık herkesin yaptığı işleri MDK kendisi yazmaz, [Orca](https://github.com/stablyai/orca)'ya bırakır. Kendinde yalnız ayırt edici olanı tutar: senaryo kapısı, kurcalama koruması, model politikası ve story başına maliyet.

## ✨ Temel özellikler

- **Senaryo kapısı:** her story'nin `- Kabul:` satırı "Verilen …, olunca …, beklenen …" biçiminde senaryolardır. `Kabul onayı: zorunlu` açıkken kullanıcı onaylamadan story koşmaz, planlayıcı yapay zekâ da onayı kendi yazamaz. Kapı dosyası her senaryo için `Senaryo N` etiketli bir vaka içermek zorundadır (`mdk-senaryo.mjs`).
- **Kapı ve kurcalama koruması:** kapı kod yazılmadan önce kırmızı olmalıdır. Yürütücü `test/`, `kapi/`, `*.test.*` ya da `PLAN.md` dosyalarına dokunursa deneme geçersiz sayılır. Kapıdan sonra regresyon da koşar.
- **Orca ile koşu:** `node mdk-orca.mjs kos <no>` story'yi ayrı bir Orca worktree'sinde bir işçiye yaptırır, kapıyı orada koşar, ana dala yalnız yeşil sonucu tek commit olarak alır.
- **Maliyet politikası:** `Görev <tür>:` satırlarında yalnız abonelik modelleri bulunur. `Model politikası: sabit` ile her story tek modelle en çok 2 kez denenir, sonra güçlü model 1 kez dener, o da olmazsa iş kodcuya geçer. Böylece model değişince önbelleğin boşa gitmesi önlenir. Kota iletileri Go aylık kotasını ayırır ve yenilenme saatini gösterir.
- **Birden çok yürütücü:** planlayıcı Claude Code ya da Antigravity olabilir. İkisi de MDK'yı aynı MCP sunucusuyla (`mdk-mcp.mjs`) yönetir. Kodu OpenCode, Claude (Haiku) ya da Orca işçisi yazar.
- **Ölçüm ve panel:** story başına model, süre, deneme ve sonuç `metrikler.jsonl`'a yazılır. Yürütücünün token'ını `mdk-olc.mjs` ölçer. Yerel panel (`127.0.0.1:4747`) Epic/Story durumunu ve onay düğmelerini gösterir. Panel şu an dondurulmuş durumda, küçültülecek.

## ⚖️ Benzer ürünlerle karşılaştırma

Kaynak: `strateji/rakipler.md` (2026-11-15), `strateji/katman-raporu.md` (2026-11-23), `strateji/teknik/`. Bu ürünlerin hiçbiri kurulup denenmedi. Bilgiler depo özetlerinden, kod incelemesinden (Copilot ile, sınanarak) ve araştırma raporlarından geliyor.

| | Kime | Nerede çalışır | Maliyet modeli | Test kapısı | Teknik olmayana ekran |
|---|---|---|---|---|---|
| **Lovable / Bolt / Replit Agent** | teknik olmayan | bulut, tarayıcı | aylık + kredi (en sık şikâyet: öngörülemeyen fatura) | yok | var, tek tıkla başlar |
| **Dyad** | yarı teknik | yerel masaüstü | kendi API anahtarın | yok | var |
| **Aider** | geliştirici | terminal | kendi API anahtarın | test komutu geçene kadar düzeltir (isteğe bağlı) | yok |
| **spec-kit / OpenSpec / BMAD** | geliştirici | ajan içinde | ajanınki | şartname verir, kapı koşmaz | yok |
| **claude-code-router** | geliştirici | yerel vekil | model yönlendirme | yok | yok |
| **Orca** | geliştirici | yerel masaüstü + CLI | ajanınki | yok (`gate-create` insan kararı bekler, test koşmaz) | paralel ajan, canlı terminal |
| **MDK** | yarı teknik, hedef teknik olmayan | yerel (macOS; Windows'ta henüz gerçek koşu yok) | var olan abonelikler, story başına sabit model | **zorunlu, onaylı senaryolardan** | panel; niyet doğrulama ekranı plan aşamasında |

**Dürüst özet:**
- MDK'nın önde olduğu tek katman **kalite kapısı**. Bütünleşik döngüyü (onaylı senaryo → önce kırmızı kapı → ucuz model → kurcalama koruması → regresyon) başka yapan bulunamadı. Bu, TDFlow bulgusuna dayanıyor: testleri insan yazınca ajan başarısı %94,3, ajan kendisi yazınca %69,8.
- Şartname, orkestrasyon, model yönlendirme ve pano katmanlarında hazır araçlar daha olgun. MDK bu yüzden onlarla yarışmıyor, onları kullanıyor (Orca, OpenCode, spec-kit biçimi).
- En büyük açık **kurulum**: Lovable tarayıcıda, Dyad tek indirmeyle açılıyor. MDK hâlâ terminal, Node, Git ve en az bir yapay zekâ CLI'ı istiyor.
- Orca rakip değil, MDK'nın kullandığı katman. MIT lisanslıdır ve tek bir adaptör dosyasıyla bağlanır. Orca bir gün değişir ya da kapanırsa yalnız `mdk-orca.mjs` değişir.

## 🛠 Teknoloji

- **Çalışma zamanı:** Node.js (yalnız yerleşik modüller, `package.json` yok, bağımlılık yok, ES modül `.mjs`). Geliştirmede Node 26 kullanıldı.
- **Sürüm denetimi:** Git (worktree, squash birleştirme, revert ile geri alma).
- **Orkestrasyon:** Orca 1.4.273 (`orca serve` arayüzsüz çalışma zamanı ya da açık uygulama).
- **Yürütücüler:** OpenCode 1.19 (OpenCode Go modelleri), Claude Code (planlayıcı + Haiku kodcu), Antigravity `agy` (ikinci planlayıcı), Cursor CLI (isteğe bağlı).
- **Planlayıcı bağlantısı:** MCP (stdio, JSON-RPC 2.0, SDK'sız) — `mdk-mcp.mjs`.
- **Panel:** Node HTTP sunucusu + düz HTML/JS, yalnız `127.0.0.1`.
- **Tasarım (isteğe bağlı):** Figma + Talk to Figma aktarıcısı (`mdk-figma.mjs`).

## 🏗 Mimari ve veri akışı

```mermaid
flowchart TD
  U([Kullanıcı: iş isteği]) --> P[Planlayıcı: Claude Code ya da Antigravity]
  P --> E[mdk-epic.mjs: Epic aç, story'leri yaz<br/>Kabul = senaryolar]
  E --> A{Kullanıcı senaryoları onayladı mı?}
  A -- hayır --> W[Story koşmaz, çıkış 5]
  A -- evet --> K[Kapı: senaryo etiketli test, önce kırmızı]
  K --> R{Hangi yol?}
  R -- Orca --> O1[mdk-orca.mjs kos N]
  O1 --> O2[Orca: worktree aç → işçi başlat<br/>opencode + Görev kod modeli]
  O2 --> O3[worker_done bekle, SURE sn]
  O3 --> O4[Kurcalama denetimi + kapı worktree'de]
  R -- tek ağaç --> M1[mdk-adim.mjs N: OpenCode, sabit model, eskale]
  R -- kodcu --> M2[mdk-rol.mjs kodcu N: planlayıcının ucuz modeli]
  O4 -- yeşil --> G[Ana dala tek squash commit + PLAN işaretlenir]
  M1 -- yeşil --> G
  M2 -- yeşil --> G
  O4 -- kırmızı --> X[Ana dal değişmez, worktree incelemeye kalır]
  G --> L[metrikler.jsonl: yürütücü, model, süre, sonuç]
  L --> PN[Panel ve mdk-epic durum]
```

1. Kullanıcı isteğini söyler. Planlayıcı `node mdk-epic.mjs ac` ile bir Epic açar. Yeni Epic'ten önce iş dosyasında dolu bir `## Hazır çözüm` bölümü zorunludur: "Bunu zaten yapan bir araç var mı?" sorusu yanıtlanmadan geliştirme başlamaz.
2. Planlayıcı story'leri `PLAN.md`'ye yazar: `Ne:` (hedef dosya:satır), `Kabul:` (senaryolar), `Kapı:` (test komutu).
3. Kullanıcı senaryoları onaylar (panelde "Kabul onayla" düğmesi ya da sohbette). Story'ye `- Kabul onayı: evet` yazılır.
4. Kapı yazılır ve kod yokken kırmızı olduğu doğrulanır.
5. Story üç yoldan biriyle koşar (aşağıda), kapı yeşilse ana dala alınır.
6. Ölçüm kaydı düşer. Epic'in bütün story'leri bitince Epic kendiliğinden "Tamamlandı" olur.

## 🚀 Hızlı başlangıç

**Ön koşullar:** güncel Node.js (geliştirmede 26 kullanıldı; en düşük sürüm sınanmadı), Git, en az bir yapay zekâ CLI'ı (Claude Code ya da Antigravity), OpenCode (Go aboneliği önerilir), Orca masaüstü uygulaması.

```bash
git clone https://github.com/miracmenekse/mdk.git ~/mdk
cd ~/mdk
node mdk-doktor.mjs                         # Node, Git, yürütücüler ve gh var mı
node mdk-esitle.mjs                         # esit/ kurallarını ~/.config/opencode ve ~/.claude'a kurar

# Orca (DİKKAT: Homebrew'daki çıplak "orca" paketi plotly'dir, başka bir üründür)
brew install --cask stablyai/orca/orca

# MDK'yı başka bir projeye bağlamak için:
node mdk-kur.mjs ~/projem --ana claude,antigravity

# Panel
node mdk-panel.mjs start . 4747             # http://127.0.0.1:4747
```

macOS'ta `MDK-Baslat.command`, Windows'ta `MDK-Baslat.cmd` doktoru ve paneli tek tıkla açar. Windows notları: opencode için `.cmd` sarmalayıcısı değil gerçek `.exe` yolu `MDK_OPENCODE` ile verilmeli; kapılar için Git Bash (`MDK_BASH`). Windows'ta gerçek bir koşu henüz yapılmadı.

## 💡 Kullanım: yeni düzende Orca ile çalışmak

### Kim neyi yapar

| İş | Sahibi |
|---|---|
| Paralel işçi, worktree, koordinatör/işçi mesajları, canlı terminal ve sohbet izleme | **Orca** |
| Story ve senaryo, kullanıcı onayı, kapının yazılması ve koşması, kurcalama koruması, model politikası, ana dala birleştirme, story başına ölçüm | **MDK** |
| İşi anlama, story yazma, kırmızı sonucu yorumlama | **Planlayıcı** (Claude Code / Antigravity) |
| Senaryoları onaylama | **Kullanıcı** (tek o yapabilir) |

### Adım adım

> **Komutlar hangi klasörde?** Bütün `node mdk-….mjs` komutları **projenin kökünde** çalışır, ev klasöründe (`~`) değil. MDK'nın kendisi üzerinde çalışırken önce `cd ~/mdk`. Başka bir projede, o projenin kökünde betiği tam yoluyla çağır: `node ~/mdk/mdk-orca.mjs kos <no>` (plan ve git deposu bulunduğun klasörden okunur).

1. **Orca'yı aç.** Masaüstü uygulamasını aç ya da arayüzsüz çalışma zamanını başlat:
   ```bash
   orca serve                   # ya da Orca uygulamasını aç
   cd ~/mdk
   node mdk-orca.mjs hazir      # hazırsa çıkış 0; değilse "Orca açık değil; `orca serve` ile başlat"
   ```
2. **Story'yi yazdır.** Planlayıcıya işi anlat. Planlayıcı Epic'i açar ve story'leri senaryolarıyla yazar. Örnek:
   ```markdown
   - [ ] 235. Kota iletileri: Go aylık kotası ve kotanın yenilenme saati
     - Kabul: Verilen Go kota hatası, olunca ileti üretilir, beklenen "aylık Go kotası doldu" denir; Verilen saat bilgisi olmayan hata, olunca ileti üretilir, beklenen saat eklenmez
     - Ne: `mdk-hata.mjs`: yeni `yenilenme(metin)` …
     - Kapı: `node test/kota-ileti.test.mjs`
   ```
3. **Senaryoları onayla.** Panelde "Kabul onayla" düğmesine bas ya da sohbette "onaylıyorum" de. Onay olmadan story Orca'ya hiç gönderilmez (çıkış 5).
4. **Koştur.** Çalışma ağacı temiz olmalı (planı commit et):
   ```bash
   node mdk-orca.mjs kos 235
   ```
   Planlayıcı aynı işi MCP aracı `mdk_orca_kos` ile de yapabilir (varsayılan olarak arka planda).
5. **İzle.** Orca'da depo altında iki terminal görünür: `mdk-koordinator` (MDK'nın gönderen terminali) ve işçinin terminali. İşçinin ne yaptığını orada canlı izlersin.
6. **Sonuç.**
   - **Yeşil:** worktree'deki değişiklik ana dala tek commit olarak alınır: `adım 235: <başlık> (orca/<model>)`. Story `- [x]` olur.
   - **Kırmızı, kurcalama ya da değişiklik yok:** ana dal hiç değişmez. Worktree, yazılan yolda incelemeye bırakılır ve kapı çıktısının son 30 satırı gösterilir.
   - **Süre doldu:** işçi `SURE` saniye içinde bitmezse (varsayılan 1800) durdurulur. Bunun en sık nedeni model kotasının dolmasıdır, çünkü işçi bu durumda hata vermeden bekler.

### Model seçimi

İşçinin modeli story'nin `- Modeller:` satırından, o yoksa `PLAN.md` başındaki `Görev <tür>:` satırının ilk modelinden gelir (tür varsayılan `kod`). Model adları yalnız `PLAN.md`'de yazar. Kural dosyalarına model adı yazılmaz. Effort ya da variant hiç verilmez.

### Hangi yolu seçmeli

| Yol | Ne zaman |
|---|---|
| `node mdk-orca.mjs kos <no>` | Varsayılan yeni yol. Worktree'de yalıtılmış, canlı izlenebilir, ana dala yalnız yeşil sonuç girer. |
| `node mdk-adim.mjs <no>` | Tek ağaçta OpenCode ile; kapıyı modele yazdırma, eskale ve tam deneme döngüsü burada. |
| `node mdk-rol.mjs kodcu <no>` | Abonelik kotası doluyken ya da eskale de geçemediğinde: planlayıcının kendi ucuz modeli (Claude → Haiku). |
| `node mdk-paralel.mjs <no> <no>…` | Ayrı dosyalara dokunan story'leri paralel koşmak. Orca yolu gerçek story'lerde kendini kanıtlayınca emekliye ayrılacak. |

### Çıkış kodları (`mdk-orca.mjs kos`)

| Kod | Anlamı |
|---|---|
| 0 | geçti (ya da zaten bitmiş) |
| 1 | kapı kırmızı, kurcalama, değişiklik yok ya da birleştirme başarısız; ana dal değişmedi |
| 4 | ön koşul: kirli ağaç, Orca kapalı, model yok, kapı yok, git deposu değil |
| 5 | senaryo onayı bekleniyor ya da kapı senaryoları kapsamıyor |
| 6 | işçi süre içinde bitmedi (çoğu zaman kota); işçi durduruldu |
| 8 | bu çalışma kopyasında başka bir koşturucu çalışıyor |

### Diğer sık komutlar

```bash
node mdk-epic.mjs durum        # sıradaki hamle ne
node mdk-geri-al.mjs <no>      # biten story'yi git revert ile geri sar
node mdk-olc.mjs               # yürütücü token ölçümü
node karsilastir.mjs           # model başına sonuç tablosu
node mdk-arsiv.mjs             # bitmiş Epic'leri PLAN-gecmis.md'ye taşı
node test/hepsi.mjs            # tam test (push öncesi zorunlu, ~3 dk)
```

### Ölçümler

| Ölçüm | Değer | Kaynak |
|---|---|---|
| Orca uçtan uca deneme | işçi 14 sn'de bitirdi, kapı worktree'de yeşil, ana dala tek commit | `strateji/is-orca-adaptoru.md` |
| `PLAN.md` boyutu (bağlam diyeti) | 290 KB → 29 KB (−%90; hedef < 20 KB tutmadı) | `strateji/is-baglam-diyeti.md` |
| Yürütücü tabanı (önce) | story başına medyan 12 tur, toplam ~326k token; koşuların %33'ü `PLAN.md`'yi okuyordu | aynı |
| Ucuz model + kapı ile biten story'ler | 226 story'nin ~%33-38'i | `strateji/kullanilamazlik.md` |

## 🗺 Yol haritası

Sıra (kullanıcı onaylı, 2026-12-03): bağlam diyeti → senaryo kapısı → maliyet politikası → Orca adaptörü → ACP + "Claude çıktı" → panel küçültme.

- [x] Epic 56 — Bağlam diyeti: PLAN arşivi, katman kontrolü kodda, token ölçümü
- [x] Epic 57 — Senaryo kapısı: onaylı senaryodan kapı
- [x] Epic 58 — Maliyet politikası: abonelik modelleri, story başına sabit model, kota yenilenme saati
- [x] Epic 59 — Orca adaptörü (`mdk-orca.mjs`, MCP `mdk_orca_kos`), gerçek Orca ile doğrulandı
- [ ] Epic 60 — ACP ve "Claude çıktı": planlayıcı Claude olmadan da (Antigravity vb.) sistem aynı yönetilsin
- [ ] Epic 61 — Panel küçültme: kalan tek ekran niyet doğrulama (istek, senaryolar, kapı sonucu, maliyet, onay); önce kroki
- [ ] Orca yolu kanıtlanınca `mdk-paralel` ve `mdk-dagit`'in emekliye ayrılması
- [ ] Kota dolduğunu süreyi beklemeden anlamak (işçi terminalinde "usage limit")
- [ ] `mdk-olc`'un kodcu/agy kayıtlarını okuması; bağlam diyetinin "sonra" ölçümü
- [ ] Orca adaptörü bugün tek story ve yalnız `opencode` işçisi; paralel Orca koşusu bağlanmadı
- [ ] Windows'ta ilk gerçek koşu; terminalsiz kurulum (ticarileşme kapısı)

## 📄 Lisans ve katkı

Lisans **henüz yok**. Ticarileşme kapısı (terminalsiz kurulum + üç gerçek kullanıcı denemesi) geçmeden lisans ve fiyat konuşulmuyor.

Katkı kuralları `CLAUDE.md`'de. Kısaca: story bir dikey dilimdir (1-3 dosya, tek kapı); kapı dosyaları ve `PLAN.md` yürütücüye kapalıdır; push öncesi `node test/hepsi.mjs` yeşil olmalıdır.

## 📈 Geliştirme geçmişi

| Sürüm / PR | Tarih | Ne değişti |
|---|---|---|
| — | 2026-10-17 | İlk sürüm: plan, kapı testleri, OpenCode koşturucusu |
| — | 2026-11-14 | Koşturucular ve testler bash'ten Node'a taşındı (Windows için); arayüzde Epic/Story |
| — | 2026-11-15 | İkinci planlayıcı (Antigravity), MCP sunucusu, sağlayıcı hataları, hakem modeli, pazar radarı |
| — | 2026-12-03 | Bağlam diyeti (`PLAN.md` −%90) ve senaryo kapısı: kullanıcı onaylamadan story koşmaz |
| — | 2026-12-04 | Abonelik modelleriyle sabit model politikası ve Orca adaptörü: story'ler Orca worktree'sinde koşar, ana dala yalnız yeşil sonuç girer |
| — | 2026-12-05 | README ve Türkçe karşılığı eklendi |
