# Epic 73: Epic ekranında planlama aşamalarını göstermek

## Bağlam
Pano'dan yeni bir iş girilince uygulama Claude'u plan modunda xterm içinde başlatıyor. Plan, senaryolar ve story'ler onaydan önce yalnız terminaldeki TUI metninde görünüyor. Onaydan sonra `mdk-plan-kanca.mjs` → `mdk-epic.mjs plan-onay` story'leri PLAN.md'ye yazıyor. Eski web panelinde ise Epic'in yaşam döngüsü yapılandırılmış biçimde görünüyordu: iş, persona tartışması (balonlar), çözüm, UI/UX etkisi (önce/sonra), senaryo kartı, karar, story'lerde Kabul/Kapı (`panel/ciz.mjs` `epicDrawerHtml:695`, `epicBalon:665`, `senaryoHtml:678`, `drawerHtml:547`). Bugün kullanıcı "hiçbir şey görmeden sonuca gidiyor".

**Hedef:** Epic ekranı planlamayı aşama aşama göstersin. Claude plan yazarken ve onay beklerken sağ bölmede şunlar okunabilir kartlar olarak görünsün: iş, araştırma/hazır çözüm, (varsa) tartışma, senaryolar, UX etkisi, story'ler, sadelik. Onaydan sonra onaylanan plan da görünür kalsın.

## Araştırma bulguları (özet)
**Kod.** Uygulamada eksik olanlar:
- Onay öncesi plan önizlemesi yok.
- `epic/<no>/plan.md` hiç çizilmiyor (`epic.mjs:52` yalnız nesne kabul ediyor, gelen metin).
- Tartışma balonları yok.
- Kabul maddeleri Verilen/olunca/beklenen diye ayrılmıyor; Kapı ve Ne görünmüyor.

Ayrıca bir hata var: `epic.mjs:51` `durum.epicler` okuyor, sunucu ise `epikler` döndürüyor. Bu yüzden karar ve alındı bilgisi hiç gelmiyor.

**Piyasa.** Bakılan ürünler: Kiro specs, GitHub Spec Kit, VS Code Plan agent, Cursor Plan, Claude desktop, Plannotator, Devin, Factory Missions, BMAD, Taskmaster, Vibe Kanban.
- Ortak kalıplar:
  - Üstte aşama şeridi (stepper).
  - Düzenlenebilir plan belgesi.
  - Onay kartı: onayla / geri bildirim / reddet.
  - Canlı story listesi.
  - Tutarlılık denetimi (Spec Kit `analyze`).
- Kimsede olmayanlar (bizim farkımız): görünür persona tartışması, ayrı Senaryolar aşaması, önce/sonra UX krokisi, story başına görünür kapı.
- Ders (Cursor ve Claude desktop hataları): kaynak gerçek yapılandırılmış veri olmalı, ekran onu çizmeli.

## Akış (bu Epic sonunda)
Aşama şeridi: **İş → Araştırma → Tartışma (ops.) → Senaryolar → UX etkisi (ops.) → Story'ler → Onay → Koşu → Sonuç**

1. Pano'dan iş girilir. Claude plan modunda başlar ve şeritte "İş" etkin olur.
2. Claude `ExitPlanMode` çağırınca, yani onay sorusundan hemen önce, `PreToolUse` kancası plan metnini `epic/<no>/plan-taslak.md` dosyasına yazar (git dışı). Dosya izleyicisi ekranı yeniler.
3. Sağ bölmede plan kartlar halinde görünür:
   - Bağlam.
   - Hazır çözüm.
   - Senaryolar: her biri "Verilen / olunca / beklenen" üç satırlık kart.
   - Story'ler: başlık, senaryo sayısı, Ne yolları, Kapı komutu (açılır).
   - Sadelik.
   - Tutarlılık uyarıları: Kabul ya da Kapı eksik story, Hazır çözüm yok. Bunlar `plan-onay`'ın reddedeceği şeyler, böylece önceden görünür.
4. Şeritte "Onay" sarı yanar. Çağrı metni: "Plan hazır: terminalde onayla ya da geri bildirim yaz." Onay bu Epic'te terminalde kalır.
5. Onaydan sonra `plan.md` aynı kartlarla görünür. Story kartlarında Kabul senaryo senaryo ayrılır ve Kapı görünür.
6. Epic'te tartışma ya da etki varsa ilgili aşama dolar: balonlar ve önce/sonra küçük önizlemesi. Yoksa aşama "atlandı" diye soluk görünür.

**Sonraki Epic adayları (kapsam dışı):**
- Onay ve geri bildirimi uygulama düğmeleriyle vermek: VS Code kalıbı, terminale tuş gönderimi ya da Plannotator benzeri.
- Uygulamadan "Personalara tartıştır" düğmesi.
- Koşu ekranında story kanbanı ve dalga görünümü.
- Sonuç matrisi: senaryo × story × kapı.

## Story taslağı

- [ ] 346. Plan taslağı yakalanır ve yapılandırılmış olarak sunulur
  - Kabul: Verilen Claude plan modunda `ExitPlanMode` çağırır, olunca PreToolUse kancası çalışır, beklenen plan metni `epic/<no>/plan-taslak.md`'ye yazılır ve PLAN.md değişmez; Verilen `plan-taslak.md` var, olunca `/api/epic?no=` istenir, beklenen yanıtta `taslak.yapi` içinde bağlam, hazır çözüm, senaryolar ve story'ler (her story'de no, başlık, Verilen/olunca/beklenen'e ayrılmış kabul, ne, kapı) gelir; Verilen story'de Kapı eksik, olunca yapı çıkarılır, beklenen `uyarilar` içinde "story N: Kapı eksik" bulunur; Verilen plan onaylanmış ve `plan.md` var, olunca `/api/epic` istenir, beklenen aynı biçimde `onayli.yapi` gelir
  - Ne: `panel/plan-yapi.mjs` (yeni), `mdk-plan-kanca.mjs`, `uygulama/terminal.mjs:55-66`, `panel/sunucu.mjs:1254-1316`.
    - `planYapisi(metin)` saf olmalı. `mdk-plan-onay.mjs` `planStoryleri`/`hazirCozumBolumu` ve `mdk-senaryo.mjs` `senaryolar` yeniden kullanılır; Verilen/olunca/beklenen ayrımı ek yapılır.
    - `mdk-plan-kanca.mjs --taslak <epic>` kipi plan-onay çağırmaz, yalnız dosya yazar.
    - `kancaAyarYaz` PreToolUse girdisi ekler.
    - `.gitignore`'a `epic/*/plan-taslak.md` eklenir.
    - Önce gerçek bir oturumla PreToolUse girdisinde planın nerede geldiği ölçülür (`tool_input.plan` / `planFilePath` / transkript).
  - Kapı: `node test/plan-yapi.test.mjs`

- [ ] 347. Epic ekranında aşama şeridi ve plan kartları
  - Kabul: Verilen taslak yapısı var ve onay yok, olunca Epic açılır, beklenen sağ bölmenin üstünde dokuz aşamalı şerit görünür ve "Onay" aşaması "bekliyor" işaretlidir; Verilen taslakta 3 senaryo var, olunca bakılır, beklenen her biri "Verilen / olunca / beklenen" satırlı ayrı kart olarak görünür; Verilen story'nin Kapı'sı var, olunca story kartındaki "teknik ayrıntı" açılır, beklenen kapı komutu ve Ne yolları görünür; Verilen yapıda uyarı var, olunca bakılır, beklenen uyarı kutusu story'lerin üstünde görünür; Verilen tartışma ve etki yok, olunca bakılır, beklenen o aşamalar "atlandı" diye soluk görünür; Verilen açık ya da koyu tema, olunca bakılır, beklenen iki temada da okunur
  - Ne: `uygulama/ekran/plan-gorunum.mjs` (yeni), `uygulama/ekran/stil.css`.
    - Saf `asamaSeridiHtml(epik, yapi)` ve `planKartlariHtml(yapi)`.
    - Balon görünümü `panel/ciz.mjs:665` `epicBalon` kalıbından taşınır: `tartismaHtml(tartisma)`.
    - Yalnız var olan jetonlar ve `wa-*` bileşenleri kullanılır.
  - Kapı: `node test/uygulama-plan-gorunum.test.mjs`

- [ ] 348. Plan görünümü Epic ekranına bağlanır, canlı yenilenir; epikler hatası düzelir
  - Kabul: Verilen Claude terminalde plan yazıp ExitPlanMode çağırdı, olunca `plan-taslak.md` oluşur, beklenen sağ bölme sayfa yenilenmeden plan kartlarını ve "Plan hazır: terminalde onayla" çağrısını gösterir; Verilen plan onaylandı, olunca story'ler PLAN.md'ye yazılır, beklenen şeritte Onay tamam, Koşu etkin olur ve onaylanan plan kartları "Onaylanan plan" başlığıyla açılır-kapanır kalır; Verilen Epic'in kararı alındı, olunca Epic açılır, beklenen karar durumu görünür (`epikler` okunur); Verilen Epic'te tartışma var, olunca açılır, beklenen balonlar Tartışma aşamasında görünür; Verilen yeni Epic başlatılır, olunca planlayıcı istemi gönderilir, beklenen istem planda sabit başlıklar ister (`## Bağlam`, `## Senaryolar`, `## Story'ler`, `## Hazır çözüm`, `## Sadelik öngörüsü`)
  - Bağlı: 345
  - Ne: `uygulama/ekran/epic.mjs:30-125` ve `:246-299`, `uygulama/ekran/ekran.mjs:40-60`.
    - `epicVerisi` `epikler` okur, taslak/onayli yapıları geçirir.
    - `epicSagHtml` şeridi ve kartları çağırır.
    - `storyHtml` Kabul'ü senaryo kartı olarak çizer.
    - İstem metni güncellenir.
    - Yenileme var olan dosya izleme olayına bağlanır (`uygulama/kopru.mjs`).
  - Kapı: `node test/uygulama-epic-plan-bagla.test.mjs`
  - İncele: evet

## Doğrulama
- Her story'nin kapısı ve `HEPSI_HIZLI=1 node test/hepsi.mjs`.
- 348 sonrasında gerçek uygulamada bir deneme Epic'i aç; plan modunda ExitPlanMode anında sağ bölmenin dolduğunu ekran görüntüsüyle doğrula. Açık ve koyu temaya bak.
- Push öncesi tam `node test/hepsi.mjs`.

## Hazır çözüm
- **Aranan:** ajan planını aşama aşama (spec → senaryolar → görevler → onay → koşu) gösteren, onay öncesi önizleme sunan hazır arayüz ya da kütüphane.
- **Bulunanlar:**
  - Kiro specs: requirements/design/tasks belgeleri ve aşama kapıları.
  - GitHub Spec Kit: specify → clarify → plan → tasks → analyze, yalnız komut satırı.
  - VS Code Plan agent: "Review Plan" kartı (Implement / Approve only / Feedback / Reject).
  - Plannotator: Claude Code ExitPlanMode kancasıyla tarayıcıda plan inceleme. Apache-2.0, https://github.com/backnotprop/plannotator
  - Factory Missions: kilometre taşları ve Mission Control.
  - BMAD-METHOD: sıralı persona belgeleri.
  - Vibe Kanban: story kanbanı ve diff incelemesi; kapanıyor.
- **Neden yetmedi:**
  - Hiçbiri MDK'nın story/Kabul/Kapı biçimini, persona tartışmasını ve önce/sonra krokisini bilmiyor.
  - Plannotator ayrı bir tarayıcı sekmesi açıyor; uygulamanın sağ bölmesine gömülmüyor.
  - Kancayla plan yakalama fikri Plannotator'dan alındı. Ayrıştırma için var olan `mdk-plan-onay.mjs` ve `mdk-senaryo.mjs` yeniden kullanılıyor; görünüm `panel/ciz.mjs`'deki eski çizimlerden taşınıyor.
  - Yeni yazılan yalnız ince bir köprü (taslak kancası ve yapı) ile görünüm.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 1, durum 3 (adlar: teknik ayrıntı açılımı; aşama şeridi; bekliyor / atlandı / tamam)
- Kod: dosya 9, satır ~550, yeni dosya 2, yeni bağımlılık 0
- Sadeleştirme: onay düğmeleri ve "tartıştır" tetikleyicisi bu Epic'e alınmadı; onay terminalde kalıyor. Mevcut ayrıştırıcılar (`mdk-plan-onay.mjs`, `mdk-senaryo.mjs`) ve eski balon çizimi yeniden kullanılıyor.
