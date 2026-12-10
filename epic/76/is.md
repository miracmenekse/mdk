# eski paneli hatırlayalım. Ben yeni bir epic başlatıyorum. önce terminal…

eski paneli hatırlayalım. Ben yeni bir epic başlatıyorum. önce terminal chat'iyle planı yaptım diyelim. epic'i oluşturdum. şimdi buradan sonra asıl iş eksi html panelde yaptığımız gibi.

Ömncelikle yapılacak işin özeti, çözüm özeti, Eğer ekransal bir iş akışıysa kısa bir kullanıcı senaryosu, eğer ekranı yani UI'ı etkileyen bir şeyse kesinlikle Kroki çizimi. eğer istenirse figma'da çizim. Storyler. Tartışma yapılıyorsa tartışmanın kendisi. yani eski düzen. ancak şuanda çok küçük bir alanda yani sağ tarafta bir çok bilgiyi ana yerde sadece chat'i görüyorum. böyle olusn istemiyorum. bu konuyu derinlemisine araştıralım. gemini deepresearch, github cop plot repo arama vs hepsini yap.

Kaynak: yapılacaklar #33 (panelden).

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
Sadelik öngörüsü: orta · kullanıcıya yeni 4 · kod ~500 satır, +0 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 2, terim 1, durum 1 (adlar: Daralt, Planı onayla; çekmece; daraltılmış çekmece)
- Kod: dosya 6, satır ~500, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: Yeni ekran yok, aynı Epic ekranı yeniden yerleşiyor. Tartışmanın çift çizimi kalkıyor. Kroki ve Büyüt aynı veriyi kullanıyor. Izgara değişimi JS yerine yalnız CSS sınıfıyla yapılıyor, DOM ve seçiciler korunuyor.

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 6→4, satır ~500→108, yeni dosya 0→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 2, terim 1, durum 1 (adlar: Daralt, Planı onayla; çekmece; daraltılmış çekmece)
- Büyüyen dosya: .mdk/olaylar.jsonl, panel/sunucu.mjs, uygulama/ekran/ekran.mjs
