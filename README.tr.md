# MDK (MM Development Kit)
[English](README.md) · **Türkçe**

![Node](https://img.shields.io/badge/Node.js-yerle%C5%9Fik%20mod%C3%BCller-339933) ![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20(denenmedi)-lightgrey) ![Dil](https://img.shields.io/badge/aray%C3%BCz-T%C3%BCrk%C3%A7e-red)

> **MDK: zaten ödediğin aboneliklerle, testi geçmeden "bitti" demeyen yapay zekâ geliştirme.**

![MDK bir bakışta: iş isteğinden ana dala](docs/diyagram/mimari.tr.svg)

**Tek cümlede:** işi anlatırsın, sade dille yazılmış senaryoları onaylarsın, kodu ucuz bir model yalıtılmış bir Orca worktree'sinde yazar ve ana dala yalnız yeşil kapıdan geçen iş girer. (koda bağlantılı etkileşimli sürüm: `docs/diyagram/mimari.tr.html` dosyasını indirip tarayıcıda aç; diğer diyagramlar [Mimari ve veri akışı](#-mimari-ve-veri-akışı) bölümünde)

## 🚦 Durum (2026-12-05)

| | |
|---|---|
| ✅ **Çalışıyor** | Senaryo kapısı, kurcalama koruması, story'nin Orca'da koşması, sabit model maliyet politikası, maliyet defteri (`mdk-maliyet.mjs`) |
| 🆕 **Yeni yapıldı** | Masaüstü uygulaması (`uygulama/`, Electron): pano, Epic ekranı, durum çubuğu, macOS `.dmg` / Windows `.exe` paketleme. Henüz gerçek kullanıcı denemedi |
| 🚧 **Eksik** | Windows'ta ilk gerçek koşu, terminalsiz kurulum, paralel Orca koşusu, Claude dışında planlayıcı (ACP) |
| 📄 **Lisans** | Henüz yok ([Lisans](#-lisans-ve-katkı)) |

**İçindekiler:** [Proje hakkında](#-proje-hakkında) · [Özellikler](#-temel-özellikler) · [Karşılaştırma](#-benzer-ürünlerle-karşılaştırma) · [Mimari](#-mimari-ve-veri-akışı) · [Hızlı başlangıç](#-hızlı-başlangıç) · [Orca ile kullanım](#-kullanım-yeni-düzende-orca-ile-çalışmak) · [Yol haritası](#-yol-haritası) · [Geçmiş](#-geliştirme-geçmişi)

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

- **Çalışma zamanı:** Node.js. Çekirdek yalnız yerleşik modüller kullanır: `package.json` yok, bağımlılık yok, ES modül `.mjs`. Tek istisna `uygulama/` altındaki masaüstü uygulaması (Electron + electron-builder, devDependency). Geliştirmede Node 26 kullanıldı.
- **Sürüm denetimi:** Git (worktree, squash birleştirme, revert ile geri alma).
- **Orkestrasyon:** Orca 1.4.273 (`orca serve` arayüzsüz çalışma zamanı ya da açık uygulama).
- **Yürütücüler:** OpenCode 1.19 (OpenCode Go modelleri), Claude Code (planlayıcı + Haiku kodcu), Antigravity `agy` (ikinci planlayıcı), Cursor CLI (isteğe bağlı).
- **Planlayıcı bağlantısı:** MCP (stdio, JSON-RPC 2.0, SDK'sız) — `mdk-mcp.mjs`.
- **Panel:** Node HTTP sunucusu + düz HTML/JS, yalnız `127.0.0.1`.
- **Masaüstü uygulaması:** Electron 45 (`uygulama/`): pencereyi açar, panel sunucusunu arka planda başlatır; `npm run paket` `.dmg` / `.exe` üretir.
- **Tasarım (isteğe bağlı):** Figma + Talk to Figma aktarıcısı (`mdk-figma.mjs`).

## 🏗 Mimari ve veri akışı

Diyagramlar [Archify](https://github.com/tt-a1i/archify) ile üretildi. Kaynakları `docs/diyagram/*.json`; her kutu GitHub'daki ilgili kod satırlarına bağlıdır (etkileşimli `*.html` sürümlerinde). Nasıl güncelleneceği: `docs/diyagram/README.md`.

Genel bakış diyagramı [sayfanın başında](#mdk-mm-development-kit). Kutular ve oklar `mdk-orca.mjs` yolunu gösterir.

<details>
<summary>Mermaid kaynağı (tüm yollar: Orca, tek ağaç, kodcu)</summary>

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

</details>

1. Kullanıcı isteğini söyler. Planlayıcı `node mdk-epic.mjs ac` ile bir Epic açar. Yeni Epic'ten önce iş dosyasında dolu bir `## Hazır çözüm` bölümü zorunludur: "Bunu zaten yapan bir araç var mı?" sorusu yanıtlanmadan geliştirme başlamaz.
2. Planlayıcı story'leri `PLAN.md`'ye yazar: `Ne:` (hedef dosya:satır), `Kabul:` (senaryolar), `Kapı:` (test komutu).
3. Kullanıcı senaryoları onaylar (panelde "Kabul onayla" düğmesi ya da sohbette). Story'ye `- Kabul onayı: evet` yazılır.
4. Kapı yazılır ve kod yokken kırmızı olduğu doğrulanır.
5. Story üç yoldan biriyle koşar (aşağıda), kapı yeşilse ana dala alınır.
6. Ölçüm kaydı düşer. Epic'in bütün story'leri bitince Epic kendiliğinden "Tamamlandı" olur.

### Bütün iş akışı: deterministik mi, YZ mi?

Epic 74'ten beri akışı bir motor yürütür: her değişiklik olay günlüğüne (`.mdk/olaylar.jsonl`) yazılır, `PLAN.md` ve pano oradan üretilir. YZ yalnız üç yerde çalışır: planı önermek, kapı testini yazmak ve kodu yazmak. Diyagramda her kutunun etiketi deterministikliği gösterir:

| Etiket | Anlamı | Kutu |
|---|---|---|
| **deterministik** | Kod ya da kod denetimi: aynı girdi, aynı sonuç | 9 |
| **kural önce · YZ yedek** | Önce kural tablosu ya da senaryo eşleme, model yalnız kural sonuç vermezse | 2 |
| **YZ** | Model çağrısı. Çıktısı her zaman deterministik bir denetimden geçer | 3 |
| **insan** | Senin kararın | 3 |

![MDK iş akışı: hangi adım deterministik, hangisi YZ](docs/diyagram/is-akisi.tr.svg)

Kırmızı kapı "Başarısızlık kararı"na gider ve oradan yeni bir denemeyle "Kodu yaz"a döner. Yeşil kapı ana dala birleşir. Koşu sırasında bekçinin olaylarla dosyalar arasındaki farkı ve YZ payını (`node mdk-bekci.mjs`) ölçmesi de deterministiktir. Koda bağlantılı etkileşimli sürüm: `docs/diyagram/is-akisi.tr.html`.

**Serüven adım adım.** YZ payı üç yerde toplanır: planı yazar, eksikse kapı testini yazar ve kodu yazar. Geri kalan her şey deterministiktir ve her YZ çıktısı bir kod denetiminden geçmeden sonraki adıma giremez. (Tablo diyagramdaki kutuları daha ince gruplar; "Kırmızıysa" adımı diyagramda "kural önce · YZ yedek" etiketlidir ve modelin payı aşağıdaki danışmanlık listesindedir.)

| # | Adım | Kim |
|---:|---|---|
| 1 | Pano kaydı | Deterministik |
| 2 | Epic açılışı | Deterministik |
| 3 | Plan | YZ |
| 4 | Plan onayı | İnsan |
| 5 | Plan doğrulama ve story yazımı | Deterministik |
| 6 | Sıralama | Deterministik |
| 7 | Worktree | Deterministik |
| 8 | Ön koşullar | Deterministik |
| 9 | Kapı testi | YZ, kodla kabul |
| 10 | Kod | YZ |
| 11 | Doğrulama | Deterministik |
| 12 | Kırmızıysa | Deterministik |
| 13 | Birleştirme | Deterministik |
| 14 | Epic sonu | Deterministik |

- **Durumun tek kaynağı:** `.mdk/olaylar.jsonl` dosyasıdır. `PLAN.md`'deki `[x]` ve `- Durum:` satırları, pano durumu ve arşiv bu olaylardan üretilir (`mdk-fsm.mjs`, `mdk-izdusum.mjs`).
- **Tek onay:** Plan onayı aynı zamanda bütün story'lerin kabul onayıdır. Planlayıcı bu onayı kendi yazamaz; `plan-onay` komutu ona kapalıdır (`mdk-koruma.mjs`).

Bunun bugünkü kanıtı story 355'in commit geçmişi (2026-12-12): YZ'ye ait yalnız iki commit var, `08863e2` (adım 355 kapısı) ve `dd26628` (adım 355, deneme 1). Onları izleyen `f14c231` (adım 355: `[x]` işaretlendi, paralel) kodun yazdıdır ve yalnız `.mdk/olaylar.jsonl` ile `PLAN.md` değişmiştir.

**YZ'nin danışmanlık yaptığı yerler.** Bunlar koşuyu durdurmaz ve çıkış kodunu değiştirmez:

- **Hakem:** Kapı dosyası her senaryoyu etiketliyorsa model hiç çağrılmaz. Story 355'te bu durum oluştu; koşu günlüğü "hakem: geçti (senaryo eşleme: 3 senaryo kapıda; model çağrılmadı)" diyor (`mdk-adim.mjs`, `.mdk-log/isci-355.log`).
- **Karar modeli:** Tüm modeller başarısız olunca nedeni önce kural tablosu sınıflandırır, eşleşmezse modele sorulur (`mdk-sinif.mjs`).
- **Persona tartışması:** Yalnız kullanıcı istediğinde çalışır.
- **Epic sonu incelemesi:** `Görev inceleme:` tanımlıysa model son story'nin diff'ini okur; 0–100 puanı kodu ayrıştırır ve 80'in altındaysa Epic "inceleme bekliyor" olur (`mdk-fsm.mjs`, `mdk-incele.mjs`).

### Sohbetten teslime: uçtan uca akış (Orca yolu)

Sohbette işi yazdığın andan işi teslim aldığın ana kadar sistemde olan her şey. Kesik çizgili oklar yanıt ya da sonuçtur. `alt` blokları farklı sonuçları gösterir.

![Sohbetten teslime: bir story'nin uçtan uca yolu](docs/diyagram/akis.tr.svg)

<details>
<summary>Ayrıntılı Mermaid sıra diyagramı (bütün dallar ve ön koşullar)</summary>

```mermaid
sequenceDiagram
  autonumber
  actor Sen
  participant P as Planlayıcı<br/>(Claude Code / Antigravity)
  participant E as mdk-epic.mjs
  participant G as PLAN.md + git
  participant PN as Panel :4747
  participant O as mdk-orca.mjs
  participant OR as Orca
  participant I as İşçi<br/>(OpenCode + Görev kod modeli)

  Sen->>P: Sohbette iş isteği
  opt Plan modu açıksa
    P->>P: Depoyu yalnız okur, planı yazar
    P-->>Sen: Plan
    Sen->>P: Planı onayla
  end
  P->>E: durum (sıradaki hamle ne)
  P->>G: epic/NO/is.md yazar (Amaç, Kapsam, Hazır çözüm)
  P->>E: ac "ad" is.md
  E->>G: Epic bloğu + commit
  E-->>P: Epic no
  opt Sen tartışma istersen
    P->>E: tartis NO (persona modelleri 3 tur)
    E-->>P: Çözüm önerisi + tahmini story listesi
    P-->>Sen: Etki krokisi, onay bekler
  end
  P->>G: Story yazar: Ne (dosya:satır), Kabul (Verilen, olunca, beklenen), Kapı
  P->>E: gelistir NO
  Note over E: Hazır çözüm bölümü boşsa reddeder
  E->>G: Durum = gelistirme + commit
  P-->>Sen: Senaryoları sade dille okur, onay ister
  alt Panelden
    Sen->>PN: Story kartında Kabul onayla
    PN->>G: Kabul onayı: evet satırı
  else Sohbetten
    Sen->>P: Onaylıyorum
    P->>G: Kabul onayı: evet satırı
  end
  Note over P,G: Onayı yalnız sen verebilirsin, planlayıcı kendiliğinden yazamaz
  P->>G: Kapı testini yazar (her senaryo için Senaryo N vakası), kod yokken kırmızı olduğunu görür, commit
  P->>O: MCP mdk_orca_kos NO (arka planda) = node mdk-orca.mjs kos NO
  O->>G: Ön koşullar: story açık mı, Kapı var mı, onay var mı, kapı senaryoları kapsıyor mu, ağaç kilidi, ağaç temiz mi
  alt Ön koşul tutmadı
    O-->>P: Çıkış 4 / 5 / 8, Orca hiç çağrılmaz
  end
  O->>OR: status (Orca açık mı)
  O->>OR: repo add, worktree create (dal t/mdk-NO-zaman, yerel HEAD'den)
  O->>OR: mdk-koordinator terminali (yoksa açar)
  O->>OR: worker-start: opencode, model, istem = yurutucu-kurallar + Kurallar + story
  OR->>I: İşçiyi worktree'de başlatır
  Note over Sen,OR: Orca'da işçinin terminalini canlı izlersin
  I->>I: Kodu yazar (yalnız worktree'de)
  I-->>OR: worker_done (sonuç, değişen dosyalar)
  O->>OR: check --wait worker_done (en çok SURE = 1800 sn)
  alt Süre doldu (çoğu zaman kota)
    O->>OR: worker-stop
    O->>G: Ölçüm: orca, model, süre, neden=sure
    O-->>P: Çıkış 6, worktree incelemeye kalır
  else İşçi bitti
    O->>O: Kurcalama denetimi (test/, kapi/, *.test.*, PLAN.md değişti mi)
    O->>O: Kapıyı worktree'de koşar
    alt Kurcalama, değişiklik yok ya da kapı kırmızı
      O->>G: Ölçüm (geçmedi)
      O-->>P: Çıkış 1, ana dal değişmedi, kapı çıktısının son 30 satırı
      P->>P: Nedeni okur, yeniden dener, model değiştirir ya da kodcuya verir
    else Kapı yeşil
      O->>G: Squash birleştirme, story [x], commit "adım NO: başlık (orca/model)"
      O->>G: Ölçüm metrikler.jsonl (yürütücü orca)
      O-->>P: Çıkış 0
    end
  end
  Note over P,G: Kapı yazımından buraya kadarki adımlar her story için tekrarlanır
  E->>G: Bütün story'ler bitince Epic kendiliğinden Tamamlandı
  P->>G: Tam test (node test/hepsi.mjs), yeşilse git push
  P-->>Sen: Teslim: ne değişti, hangi senaryolar geçti, kaç deneme, hangi model, süre
  Sen->>Sen: Dener, kabul eder ya da yeni iş olarak düzeltme ister
```

</details>

Bilinen eksikler (Orca yolu, 2026-12-05): kapıyı modele yazdırma, kapı öncesi ve sonrası regresyon, hakem ve eskale bugün yalnız `mdk-adim.mjs` yolunda var. Orca yolunda kapıyı planlayıcı yazar, regresyonun tamamı push öncesinde koşar. Story'nin token ve maliyeti henüz kaydedilmiyor (Maliyet defteri Epic'i).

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

# Masaüstü uygulaması (isteğe bağlı, yeni)
cd uygulama && npm install && npm start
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

![Bir story nerede? Durumlar ve çıkış kodları](docs/diyagram/story-durum.tr.svg)

### Diğer sık komutlar

```bash
node mdk-epic.mjs durum        # sıradaki hamle ne
node mdk-geri-al.mjs <no>      # biten story'yi git revert ile geri sar
node mdk-olc.mjs               # yürütücü token ölçümü
node karsilastir.mjs           # model başına sonuç tablosu
node mdk-maliyet.mjs [--epic N] [--ay YYYY-AA] [--json]   # maliyet defteri: gün, Epic, story, yürütücü; abonelik payı
node mdk-arsiv.mjs             # bitmiş Epic'leri PLAN-gecmis.md'ye taşı
node test/hepsi.mjs            # tam test (push öncesi zorunlu, ~3 dk)
```

### Ölçümler

| Ölçüm | Değer | Kaynak |
|---|---|---|
| Orca uçtan uca deneme | işçi 14 sn'de bitirdi, kapı worktree'de yeşil, ana dala tek commit | `strateji/is-orca-adaptoru.md` |
| `PLAN.md` boyutu (bağlam diyeti) | 290 KB → 29 KB (−%90; hedef < 20 KB tutmadı) | `strateji/is-baglam-diyeti.md` |
| Yürütücü tabanı (önce) | story başına medyan 12 tur, toplam ~326k token; koşuların %33'ü `PLAN.md`'yi okuyordu | aynı |
| Story'ye bağlanan Claude token'ı (Aralık 2026, bu depo) | toplam 53,9M: ~15,0M story, ~10,6M Epic planlama, ~4,1M kodcu koşuları, ~24,0M hiçbir story penceresinde değil | `node mdk-maliyet.mjs --ay 2026-12` |
| Ucuz model + kapı ile biten story'ler | 226 story'nin ~%33-38'i | `strateji/kullanilamazlik.md` |

## 🗺 Yol haritası

Sıra (kullanıcı onaylı, 2026-12-03): bağlam diyeti → senaryo kapısı → maliyet politikası → Orca adaptörü → maliyet defteri → ACP + "Claude çıktı" → panel küçültme.

- [x] Epic 56 — Bağlam diyeti: PLAN arşivi, katman kontrolü kodda, token ölçümü
- [x] Epic 57 — Senaryo kapısı: onaylı senaryodan kapı
- [x] Epic 58 — Maliyet politikası: abonelik modelleri, story başına sabit model, kota yenilenme saati
- [x] Epic 59 — Orca adaptörü (`mdk-orca.mjs`, MCP `mdk_orca_kos`), gerçek Orca ile doğrulandı
- [x] Epic 60 — Maliyet defteri (`mdk-maliyet.mjs`): her yürütücü kaydında token (Claude JSON çıktısı, Orca işçisi opencode veritabanından), Claude oturumları story zaman pencerelerine bağlı, abonelikler ve ücret payı `fiyat.json`'da
- [ ] Eksik abonelik ücretleri ve kotaları (OpenCode Go, Google AI) ile Claude Pro'nun yenilenme günü
- [x] Epic 61 — Masaüstü uygulaması (Electron): pencere ve arka planda panel sunucusu, pano, Epic ekranı, durum çubuğu, `.dmg` / `.exe` paketleme
- [ ] ACP ve "Claude çıktı": planlayıcı Claude olmadan da (Antigravity vb.) sistem aynı yönetilsin
- [ ] Panel küçültme: kalan tek ekran niyet doğrulama (istek, senaryolar, kapı sonucu, `mdk-maliyet.mjs --json`'dan maliyet, onay); önce kroki
- [ ] Panelden yönetilen Epic oturumu: panele yazılan istek plan modunda bir Claude oturumu açar, akış oradan sürer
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
| — | 2026-12-05 | Maliyet defteri (Epic 60): `node mdk-maliyet.mjs` gün, Epic, story ve yürütücü bazında token, API eşdeğeri maliyet ve abonelik payını raporlar |
| — | 2026-12-05 | Mimari, uçtan uca akış ve story durumları Archify diyagramlarıyla (SVG) gösteriliyor; kaynaklar `docs/diyagram/` |
| — | 2026-12-05 | Masaüstü uygulaması (Epic 61, `uygulama/`) ve yeni README girişi: başta genel bakış diyagramı, durum tablosu ve içindekiler |
| — | 2026-12-09 | Deterministik motor (Epic 74) ve bütün iş akışı diyagramı: her kutu deterministik, kural önce ya da YZ diye etiketli (`docs/diyagram/is-akisi.*`) |
| — | 2026-12-12 | İş akışı adım adım: 14 adımın kim-yapar tablosu, durumun tek kaynağı ve tek onay; YZ'nin yalnız üç yerde içerik ürettiği ve danışmanlık yerlerinin koşuyu durdurmadığı story 355 commit'leriyle belgelendi |
