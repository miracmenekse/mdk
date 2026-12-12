# MDK günlüğü (eski CLAUDE.md; ölçümler, kararlar, tarihçe)

Bu dosya oturumlara otomatik yüklenmez. Güncel kurallar kökteki `CLAUDE.md`'de; burası "neden böyle" sorusunun arşividir.
Not: 2026-11-10 öncesi bölümlerdeki model adları (`opencode-go/*`) ve bazı açık işler bayattır.

Claude planlar, OpenCode (OpenCode Go modelleriyle, `opencode-go/*`) geliştirir, kalite kapıdan geçerek garanti edilir. Bu proje hem bu sürecin aracı hem de kendi canlı paneli.

## Süreç (global kural: ~/.claude/CLAUDE.md)
- **Yalın Kip (Varsayılan) vs. BA/PM Kipi:** Kullanıcının doğrudan tarif ettiği işlerde ve Faz içi alt adımlarda persona turu, benchmark ve etki krokisi çalıştırma. `ba-pm-bakis` becerisini YALNIZCA yeni bir Faz (büyük mimari/ekran) başlarken Faz başına 1 kez ya da kullanıcı açıkça istediğinde (`- Persona: sor`, `- Etki: etki/...`, `- İncele: evet` bayraklarıyla) yükle.
- **Adım Boyutu (Dikey Dilim):** Mikro-adımlara bölme; 1 adım = 1 tam özellik dilimi (1–3 dosya, ~60–250 satır, 1 kapı). `Ne:` satırına hedef `dosya:satır-aralığı` yaz. Yalnızca farklı dosyalarda paralel (`./mdk-paralel.sh`) koşabilecek veya 250+ satırı aşan işleri böl.
- **Otomatik Kapı ve Eskale:** Yeni adımları `PLAN.md`'ye **son adım numarasından devam ederek** ekle; her adımda çalıştırılabilir `- Kapı:`. Kapı test dosyasını (`*.test.mjs`) Claude elle yazmaz; dosya diskte yoksa `./mdk-adim.sh <no>` önce `Görev kapi:` (`gemini-4-argon`) ile testi yazıp kırmızı doğrular, sonra `Görev kod:` ile kodu yazdırır. Küçük işlerde tek satırlık `node -e "... assert ..."` kapısı kullan.
- **Çalıştırma:** `./mdk-adim.sh <no>` (temiz git ağacı şart; önce planı commit et). `Görev kod:` modelleri düşerse betik otomatik olarak `Görev eskale:` (`qwen3.8-max`) modelini dener; çıkış 2 (eskale) dönerse ancak o zaman `kodcu`ya (Haiku) ver.
- **Görev türü (Faz 11):** adıma `- Görev: <tür>` yaz (yoksa `kod`); `mdk-adim.sh` PLAN başındaki `Görev <tür>:` satırının modellerini dener (adımda `- Modeller:` önce gelir). Türler: kod, tasarim, persona, kapi, inceleme, eskale, mekanik, arastirma.
- **Paralel:** ayrı dosyalara dokunan adımlar `./mdk-paralel.sh <no> <no>...` (worktree başına bir koşu, model başına kilit, geçenler sırayla cherry-pick). Çıkış 9 = çakışma.
- **İnceleme:** her adımda değil, yalnız adımda `- İncele: evet` varsa (otomatik) ya da Faz sonunda `./mdk-incele.sh <no>` çalıştır (`Görev inceleme:` modeli diff'i plana karşı puanlar, `UYUM: <n>`). Claude diff'i yalnız uyum < 80 ise kendisi okur.
- **İzleme:** `node izle.mjs` (terminal), `bash mdk-panel.sh start . 4747` (panel).

## Durum (2026-10-17, gün sonu)
Adım 1-29 bitti. Panel: ayrıştırıcı, durum, canlı sunucu, çizim modülü (`panel/ciz.mjs`, saf fonksiyonlar), adım geçmişi (özet satır + açılır ayrıntı, sorunlu açık, "sadece sorunlu" süzgeci), model/yürütücü tablosu, etki sekmesi. Araçlar: `mdk-adim.sh` (çoklu kapı, kurcalama tespiti, donmuş kopya, süre/token bütçesi, `yanit_yok`, taslak onayı), `mdk-kayit.mjs` (kodcu satırı + inceleme kaydı, `durum.json` günceller), `karsilastir.mjs`, `kapi-denetle.mjs`, `mdk-panel.sh start|stop|durum`, `izle.mjs`.
Gerçek OpenCode işi yalnızca adım 1-7'de oldu (glm-5.3-flash-free, ilk denemede %75). Sonra ücretsiz kota doldu ("Rate limit exceeded", 3 modelde de sessizlik); adım 9-29'u `kodcu` yaptı. Kota açılınca `ONCE=<model> ./mdk-adim.sh <no>` ile model karşılaştırması yapılmalı.

## Açık işler
- 2026-10-18: ücretsiz kota AÇILDI (10 modelden 9'u basit isteğe 8-13 sn'de yanıt verdi; `nemotron-3.5-lightning-free` 45 sn'de yanıt vermedi). Planlardaki `Modeller:` satırı yalnız 3 modeli kullanıyor; geri kalanları da dene. Basit "tamam" yoklaması kaliteyi göstermez, gerçek adımla karşılaştır.
- Ücretsiz kota açılınca: gerçek OpenCode ile küçük adımlar, 2. ve 3. model karşılaştırması (şu an 0 veri).
- Kapıları daha kapsayıcı yap; kapı denetleyici yalnız "test dosyası çalıştırıyor mu"ya bakıyor.
- "Sadece sorunlu" süzgeci henüz çalışmamış adımları da gizliyor (karar gerekebilir).
- Claude'un planlama token'ı ölçülmüyor (aday: claude-view / claude-monitor; doğrulanmadı). OpenCode oturum tekrarı için aday: opencode-observability (yan yana, eklentisiz).
- Metrikte 22/23 ve 27/28 aynı süre/token'ı paylaşıyor (kodcu tek çağrıda iki adım yaptı, bölünmüş tahmin).
- Etki sekmesi gerçek bir etki adımıyla denendi mi: adım 22 `Etki:` taşıyordu ama panelin etki bölümü bitmiş adımları listelemiyor; etki sekmesi hâlâ gerçek bekleyen etki adımıyla görülmedi.
- Panel: model tablosu `neden: yanit_yok` satırlarını model başarısızlığı gibi sayıyor (kota sessizliği %0 görünüyor); adım satırı planın `Yürütücü`'sünü yazıyor, gerçekte işi `kodcu` yapmış olsa bile (demo bunu gösterdi).

## Model seçimi ön yoklaması (2026-10-18, kaba; kesin ölçüm değil)
- İki küçük görev (saf fonksiyon + hazır test; kenar durumlu bash betiği), 10 ücretsiz model, 10 paralel süreç. Görev 1: 8/10 geçti (`big-pickle` bir kez kaldı, görev 2'de geçti; `nemotron-3.5-lightning` 300 sn'de bitmedi). Görev 2: 9/9 geçti. Doğrulukta ayrım çıkmadı; ayıran şey süre ve token: `deepseek-v4.1-flash` 16-27 sn, `space-bunny` 16-33 sn, `nemotron-3-ultra` 505k token (kota yiyici), `mimo` 56-121 sn (yavaş).
- Paralel 10 istekte throttle görülmedi. Bir `opencode run` en küçük görevde bile ~55-110k token (sistem istemi). Günlük limit resmi belgede yok: kaynaklar 200 (opencode Go SSS) ile 450-766 istek/gün (tek kullanıcı ölçümü) arasında; sıfırlama UTC 00:00; ayrıca per-IP/kısa süreli sınır olabilir. Ücretsiz liste "sınırlı süreli", modeller değişir.
- `Modeller:` = glm (gerçek adımda 7/8), deepseek-v4.1-flash, space-bunny, beam. `mimo` yavaşlığı, `lightning` sessizliği yüzünden çıkarıldı. Kolay görevler doygun: ayrım için gerçek zor adımlar (çok dosyalı taşıma, UI) `ONCE=<model>` ile koşulup `karsilastir.mjs` ile okunacak.
- `kodcu` alt ajanı `haiku` (son sürüm, effort varsayılan; 2026-10-27 kararı, önce fable idi); eskale işleri buna gider.

## Adım 31 model karşılaştırması (2026-10-18, gerçek zor adım, n=1-2, gürültülü)
Her model ayrı git worktree'de, `DENEME=1`, tek modelli plan kopyasıyla koşuldu. Kapı 1 = `persona-denetle.test.mjs`, kapı 2 = `bash test/hepsi.sh`.
- **Çalıştırıcı hatası bulundu ve düzeltildi (e61e11c):** `mdk-adim.sh` kapıları `MDK_DONMUS=1` ile çalıştırıyordu; kapı 2'deki `mdk-adim.test.sh` bunu devralıp `donmus` vakasında düşüyordu. Yani bu kapı hiçbir model için geçemezdi; ilk dört koşu bu yüzden kapı 2'de eledi. Ders: ilk kez çalıştırılan kapıyı gerçek ortamda (çalıştırıcı içinden) bir kez dene.
- Kapı 1 sonuçları (iki koşu): deepseek-v4.1-flash 2/2 (236-238 sn; 644k/192k token), space-bunny 2/2 (293-345 sn; 608k/796k), glm-5.3-flash 1/2 (ikincisi 600 sn sınırında kesildi; 270k/571k), beam 1/2 (ilk koşuda koda düz metin sızdırdı, sözdizimi hatası; 425k).
- Düzeltilmiş çalıştırıcıyla tam geçen tek koşu: **beam-free**, 275 sn, 587k token; diff'i plana karşı gözden geçirildi, uyumlu. Commit `bench/adim31-beam` dalında (068beaa), ana dala alınmadı. Diğer üç model o koşuda `yanit_yok` verdi.
- Token farkı büyük: aynı model aynı adımda 192k ile 796k arasında harcadı; `Bütçe: 600000` sınırda, adım başına bütçe gevşetilebilir ya da adım bölünmeli.
- **Kota gözlemi:** art arda ~20 koşudan sonra 10 modelden 6'sı 60 sn'de sessizdi (glm, deepseek, space-bunny, mimo, super-vl, big-pickle); yanıt verenler beam, longcat, nemotron-ultra, lightning (49 sn). Kullanım miktarı sessizliği açıklamıyor (mimo/big-pickle az kullanıldı, beam çok kullanıldı): model başına kısa süreli hız sınırı ya da sağlayıcı kapasitesi olabilir. Paralel koşu yüklemeyi hızlandırıyor ama kotayı da çabuk bitiriyor; modelleri art arda, aralıklı koş.
- **Geniş sınırla (1M bütçe, 900 sn; a8e65af'ten, ayrı worktree) iki kapıdan da geçenler:** nemotron-3-ultra 239 sn / 971k token; longcat-2.5-preview 628 sn / 578k token. 600k/600 sn'de ikisi de kapıya ulaşmadan elendi (bütçe / süre): dar sınır modelleri haksız eliyordu.
- **Zor adımda ölçülemeyenler:** nemotron-3.5-super-vl ve big-pickle `yanit_yok` verdi (kota sessizliği, kalite sonucu değil); lightning denenmedi (kolay görevde 300 sn'de bitmedi, yoklamada 49 sn'de yanıt).
- **Özet (adım 31, n=1-2):** hız: nemotron-ultra 239 sn ≈ deepseek 236 sn < beam 275 sn < space-bunny 293-345 sn < glm 360-600 sn < longcat 628 sn. Token: longcat/beam/glm 270-590k, deepseek 192-644k, space-bunny 608-796k, nemotron-ultra 602-971k. Kapı 2'yi (düzeltilmiş çalıştırıcıyla) geçmiş doğrulananlar: beam, nemotron-ultra, longcat; deepseek ve space-bunny yalnız kapı 1'i 2/2 geçti, düzeltme sonrası kota sessizliğine takıldı.
- **Seçim (karar: kullanıcı, 2026-10-19, model seçimi kapandı):** modeller benzer çıktı veriyor; `Modeller:` sırası = **ilk üç: deepseek, beam, nemotron-ultra**; yedekler: space-bunny, glm, longcat. `mdk-adim.sh` listeyi sırayla dener: model 2 denemede geçemezse ya da kota/sessizlik (`yanit_yok`) olursa sıradakine geçer, yani ilk üçün limiti bitince yedekler otomatik devreye girer. `Bütçe` 1000000. Süre varsayılanı 600 sn; longcat 628 sn sürdü, o devreye girince `SURE=900` ver. super-vl, big-pickle, lightning listede yok (ölçülemedi); gerekirse sona eklenir. Sıra veriyle değişir (en az 3 koşuluk ölçüm yok).
- Doğrulanacak: deepseek ve space-bunny'nin kapı 2 geçişi, super-vl, big-pickle ve lightning'in zor adımdaki sonucu (kota açılınca, art arda).

## Tuzaklar
- Ön kontrol (adım 91): `mdk-adim.sh` `HEPSI_HIZLI=1 test/hepsi.sh` koşar (mdk-adim.test.sh atlanır); kırmızıda durum.json `regresyon_kirmizi`, çıkış 4. Push öncesi tam `bash test/hepsi.sh` hâlâ şart.
- `opencode run` stdin kapalı (`</dev/null`) çalışmalı; yoksa `timeout` altında takılır.
- Süreç durdururken `pkill -f` kullanma (kendi kabuğunu da öldürür), PID ile öldür.
- VM'deki snap Firefox ekran görüntüsünü gizli dizine yazamaz; `--screenshot ~/x.png` kullan, sonra sil.
- Kapı testini commit etmeden önce kırmızı olduğunu doğrula; yürütücü "test mantıksız" derse haklı olabilir (örn. adım 23), kapı sahibi (Claude) testi düzeltir, kod teste uydurulmaz.
- Ücretsiz kota dolunca OpenCode çıkmadan sessizce bekler: `yanit_yok` (ILK sn) tespiti çıkış 6 verir. Kodcu alt ajanının commit trailer'ı "Haiku 5.5" yazabiliyor; yerel geçmiş, yeniden yazılmadı.
- UI işinde yalnızca kapılara güvenme: gerçek Firefox ekran görüntüsü al (geciktirici sarmalayıcı sayfa gerekir, yoksa canlı veri gelmeden çeker). Canlı paneli yeni kodla yeniden başlat (`bash mdk-panel.sh stop . 4747 && bash mdk-panel.sh start . 4747`), testler kendi sunucusunu kullanır.
- Panel yalnızca `127.0.0.1`'e bağlanır; VM'den dışarı port açma.

## 2026-10-23: bütçe model başına, liste güncellendi
- `mdk-adim.sh`: `Bütçe` artık model başına (önce adım toplamıydı ve ilk model aşınca diğer modeller hiç denenmeden eskale oluyordu: adım 48, dbeaver-mm K70/K71). Aşan model bırakılır, sıradaki kendi bütçesiyle başlar; `kodcu`ya yalnız tüm modeller tükenince gidilir. Test: `c_butce_model`.
- `space-bunny` ve `longcat` artık ücretsiz listede yok, çıkarıldı; yeni `flint-40b-free` eklendi (henüz ölçülmedi).

## 2026-10-23: token verimliliği araştırması (deepseek ve glm ilk iki model)
- Ölçüm (dbeaver-mm K74, deepseek): ~1M token'ın ~965k'sı önbellekten yeniden okunan bağlam (cache read), üretilen ~13k. Token ≈ adım sayısı × bağlam boyu (~65-80k). Bütçe toplamı saydığı için modeller iş bitmeden kesiliyordu.
- Karar: bütçe artık **etkin token** (toplam − cache read) ile ölçülür; `Bütçe: 300000` (K73 geçen koşularda etkin 96-133k). Her metrik satırında `etkin` alanı var.
- `MDK_SADE=1` (deneysel, varsayılan kapalı): `compaction.auto/prune`, `tool_output` 300 satır/20 KB, `experimental.batch_tool`, "PLAN.md'yi okuma, grep -n ile bul, aralık oku" ipucu. K73 ölçümü (n=1, c372e2b6a'dan worktree): deepseek sade 1,09M toplam/103k etkin/285 sn (önceki sade-dışı koşu 891k/225 sn); glm sade 1,90M/133k/500 sn, 37 adım; glm sade-dışı 1,22M/96k/444 sn, 22 adım. Prune hiç tetiklenmedi (bağlam ~70k, pencere dolmuyor), batch_tool kullanılmadı, ipucu glm'yi çok sayıda küçük edit'e itti. Sonuç: bu ayarlar token azaltmadı.
- Sıradaki aday (ölçülmedi): adım sayısını azaltmak — adım metnine ilgili dosyaların satır aralıklarını (Claude'un zaten okuduğu) koymak; büyük adımları tek dosyalık adımlara bölmek.

## 2026-10-27: personalar v2
`personalar.md` üç alan (üçü de `denendi`: adım 36-38, 60-61), biçim denetimi `node persona-denetle.mjs`. Persona turu Claude alt ajanında değil OpenCode'da: `./persona-tur.sh <alan> <soru> "<kart>"...` (her kart ayrı ücretsiz model oturumu, Claude token'ı ~0; sessiz model `PERSONA_ILK`=60 sn sonra atlanır). Faz 2 sonucu (PLAN karar notları 2-3): `test -f`/`grep -q` kapılar taslakla geçer, davranışı çalıştıran kapı yaz; adım bölme için otomatik UYARI yok (ölçüt isabetsiz; 9/22'nin zorluğu kota sessizliğiydi).

## Panelden karar
Etki taslağı onay bekleyen adım varsa kullanıcı kararını panelin Etki kartından verir (Onayla / Reddet / Yorum); karar `etki/kararlar.jsonl`'e düşer (git-ignore'lu).
- Oturum başında ve taslak yazınca: önce `node karar-bekle.mjs --bir-kez` (kuyrukta kalanlar), sonra Monitor ile `node karar-bekle.mjs` (`timeout_ms` 1800000; süre dolunca yeniden kur, arada kart "kuyrukta" görünür, karar kaybolmaz). İzleyici yaşarken kart "Claude'a iletiliyor", Claude satırı alınca "Claude aldı" der.
- Satır `adım <no> onay` → adımın altına `- Onay: evet`, commit, `./mdk-adim.sh <no>`. `red: <not>` → nota göre `etki/` taslağını düzelt, kullanıcıya tek satır yaz (kart kendiliğinden yenilenir). `yorum: <metin>` → soruysa yanıtla, istekse taslağı düzelt; onay sayılmaz.
- PLAN.md'ye panel yazmaz, yalnız Claude yazar (mdk-adim kurcalama tespiti). Panel kodu başka projede (dbeaver-mm) çalışınca o projenin exclude'una `etki/kararlar.jsonl`, `etki/.karar-okundu`, `etki/.karar-izleyici` eklenmeli.

## 2026-10-28: kırmızı kapıyı önceden commit etme tuzağı
Adım 71'in kırmızı kapısı 70'ten önce commit edildi; `test/hepsi.sh` onu da koştuğu için adım 70 yedi denemede (5 model) geçemedi, deepseek'in ilk denemesi aslında adım kapısını geçmişti. Düzeltmeler: `hepsi.sh` yalnız bitmemiş adımların Kapı'larında geçen test dosyalarını atlar (bitmiş bir adımda da geçiyorsa koşar); `mdk-adim.sh` modelden önce `test/hepsi.sh`'i koşar, kırmızıysa çıkış 4. Var olan bir test dosyasına (ör. `mdk-adim.test.sh`) yeni vaka eklerken varsayılan listeye koyma; adımın kapısı vakayı adıyla çağırsın, adım bitince listeye ekle. Kapıları commit etmeden önce `bash test/hepsi.sh` yeşil olmalı.

## 2026-11-14: Epic 25 — koşturucular Node'a (Windows)
Bash koşturucular (`mdk-adim`, `mdk-paralel`, `mdk-incele`, `persona-tur`, `mdk-panel`, `mdk-figma`, `mdk-esitle`) aynı argüman/çıktı/çıkış koduyla `.mjs` oldu; `.sh` dosyaları `exec node` yönlendiricisi. Ortak parçalar `mdk-ortak.mjs` (süreç başlat/izle/ağaç öldür, dosya kilidi, PLAN ayrıştırma, olay sayımı), kapı üretimi `mdk-adim-kapi.mjs`. setsid → detached spawn; süreç grubu öldürme POSIX'te `kill(-pid)`, Windows'ta `taskkill /T`; flock → `<model>.kilit` dosyasında sahibin PID'i (sahibi ölmüşse bayat kilit temizlenir). Donmuş kopya `.mdk-log/donmus/` altında üç modül. 150 OpenCode'la geçti; 151-152 ücretsiz kota dolunca kullanıcı "Claude ile yap" dedi, 151-158 Claude elle yazdı (kapıları da). Her story'ye PATH'te yalnız node/git (+ kapı için bash) olan "Windows vekili" testi (`test/tasima-*.test.mjs`) eklendi. Kapsam dışı: `test/*.sh` ve `test/hepsi.sh` bash'te. Windows riskleri (denenmedi): (1) npm'in `.cmd` sarmalayıcısı shell'siz başlatılamaz, shell:true ise cmd istemi bozar → `kos()` Windows'ta da shell:false, hata "command not found" + `MDK_OPENCODE` ipucu (çıkış 4); (2) kapı/regresyon bash ister → `MDK_BASH` ya da Git Bash varsayılan yolu, yoksa açık hata (System32 WSL bash'i kullanılmaz). POSIX vekil testleri win32'de atlanır. Mac'te gerçek opencode'la duman koşusu: kota 3,5 sn'de yakalandı, çıkış 6, yetim süreç yok.

## 2026-11-14: Epic 26 — test betikleri Node'a
Kullanıcı "geri kalanı da dönüştür" dedi; Claude elle yazdı. `test/hepsi.mjs` (paralel 8 + süre/süreç hassas testler sırayla; hızlı kip ~18 sn, tam ~2,5 dk), `test/yardim.mjs` ortak yardımcı; sahte opencode/cursor/bun artık `.mjs` ve koşturucular `.mjs` komutu node ile başlatır (Windows'ta shebang/`.cmd` gerekmez). Test kapıları `test -f` yerine `node -e "…existsSync…"`: Windows'ta bash yoksa kapı cmd ile koşar. Bulgu: Node koşturucusunun kilit almaya kadar açılışı ~1-1,5 sn (bash'te <1 sn); kilit testleri sabit 1 sn yerine kilit dosyasını bekler, paralel testi <8 sn. Hızlı kipte uzun koşturucu testleri (mdk-adim, mdk-hiz, paralel, persona, incele, epic-onay) atlanır; tam koşuda hepsi koşar (eskiden persona/paralel/incele/epic-onay regresyonda hiç yoktu). iOS testleri `.mjs` oldu ama `ios/` ana dalda olmadığı için denenmedi. Panel test-api hâlâ eski `hepsi.sh` yedeğini sınar (başka projeler için).

### Windows hazırlığı (Epic 26 sonrası)
- `.gitattributes` (`* text=auto eol=lf`): Git for Windows'un `core.autocrlf=true` varsayılanı CRLF çıkarıyordu; CRLF'li `personalar.md` ile persona-tur "alan yok" (çıkış 2) veriyordu (Mac'te yeniden üretildi). Satır bölmeleri de `/\r?\n/` oldu (persona-tur, mdk-ortak, mdk-epic, epic-tartis, mdk-adim, hepsi.mjs).
- Panel testleri (test-api, uzak-test-engel) artık `test/hepsi.mjs` sahtesi kullanıyor; `hepsi.sh` yedeği yalnız POSIX'te sınanıyor. `/api/test` süre sınırı 180 → 600 sn (tam regresyon ~2.5 dk).
- PC'de ilk adım: `git pull`, sonra `git rm -rq --cached . && git reset -q --hard` (dosyaları LF'e yeniden yazar), sonra `node test/hepsi.mjs`.

## 2026-12-05: Epic 60 — Maliyet defteri
Story 239-243 `mdk-rol kodcu` (claude/haiku) ile, hepsi ilk denemede geçti; kapıları Claude yazdı (Senaryo N etiketli, kod yokken kırmızı). Bulgular:
- `claude -p --output-format json` ilk çıktıya kadar susar, koşturucunun `ILK` süresine takılır; bu yüzden `stream-json --verbose`, son `result` satırından token/`total_cost_usd`/`session_id`. 240'tan itibaren kodcu kayıtları token'lı (story başına ~0,6-2,1M token, API eşdeğeri ~0,02-0,05 $; çoğu cache okuma).
- Orca token tutmuyor; işçinin token'ı opencode'un `~/.local/share/opencode/opencode.db` `session` tablosunda, `directory` = worktree yolu. Sahte Orca işçisi testte bu tabloya kendi satırını yazar.
- `metrikler.jsonl` zaman damgaları karışık: `mdk-adim.mjs` saniye, `mdk-kayit.mjs` milisaniye; okuyucu `ts < 1e12` ise ×1000.
- Kodcunun `fiyat.json`'a yazdığı Haiku fiyatı (1/5 $) resmi listenin 10 katıydı; planlayıcı resmi listeyle düzeltti (Haiku 5.5 0,10/0,50, Opus 5.5 4/20, Sonnet 5.5 2/10; cache yazma 1,25× kuralından "tahmin"). Kodcuya fiyat yazdırma; fiyatı planlayıcı kaynağıyla girer.
- Aralık Claude (bu depo) 53,9M token: ~15,0M story pencerelerinde, ~10,6M Epic planlamada, ~4,1M kodcu oturumu (çift sayılmaz), ~24,0M hiçbir pencerede değil (README işleri, Epic açılmadan önceki sohbet). Toplam kaynaktaki sayıyla tutuyor.
- Panelden gelen "epic 60 onay" olayı güvenlik denetiminde onay sayılmadı (`Kabul onayı: evet` yazımı engellendi); kullanıcı sohbette onayladı. Oturum başında `karar-bekle` başlatılmamıştı, yorum kuyrukta kaldı.

## 2026-12-06: Epic 63 — tek onay (masaüstü uygulaması)
Yapılacak #14 ("bu panelde başka ne kaldı?") → kullanıcı: masaüstü uygulaması, yol haritası + ilk dilim "tek onay". Yol haritası `epic/63/is.md`'de (koşu + canlı satır, kota saati, sohbet ekleri, eski ekranlar ve web panelini emekliye ayırma, Windows, Figma onayını isteğe bağlı yapma). Story 254-256 `mdk-rol kodcu` (claude/haiku) ile, Go aylık kotası dolu olduğu için; hepsi ilk denemede geçti (256 bir kez kapı hatası yüzünden: Türkçe harfte `\b` çalışmıyor, kapı `includes` ile düzeltildi).
- Ölçüm (gerçek oturum, plan modu): `canUseTool('ExitPlanMode', girdi)` girdisi `{ plan: <tam metin>, planFilePath }`. SDK tipinde (`sdk-tools.d.ts`) `plan` alanı yok ama geliyor; kod yine de `planFilePath`'e düşer.
- "Planı onayla" artık `mdk-epic.mjs plan-onay` ile story'leri Kabul onaylı yazar, Epic'i geliştirmeye geçirir (Epic 60'taki "panel onayı kullanıcı onayı sayılmadı" sorununu kodla çözer). Story'siz plan Claude'a nedeniyle geri çevrilir, oturum açık kalır (`kapanmaz`). 252'nin pencere e2e'si story'siz planı onaylıyordu; tek onay yolunu gerçek pencerede sınayacak biçimde güncellendi.
- `epic/*/oturum.json` git dışı (makineye özgü oturum kimliği).

## 2026-12-07: Epic 72 — paralel koşu
Story 287-290 (`mdk-bagimsiz`, `mdk-isci`, `uygulama/kosu.mjs` zamanlayıcı, ekran). Ücretsiz deepseek kotası kapı yazarken doldu; kullanıcı kararıyla `MDK_ANA=antigravity` ile koşuldu (agy carbon; 287/288/290 deneme 1, 289 deneme 2). 287+288 `mdk-paralel` ile aynı anda koştu.
- Worktree'de git'in yok saydığı `uygulama/node_modules` yoktu → ön regresyon MODULE_NOT_FOUND. `mdk-paralel` bağ kuruyor; sembolik bağ `.gitignore`'daki `x/` kalıbına uymadığı için `.git/info/exclude`'a `/node_modules` vb. ekleniyor (`8e41d9f`).
- `test/uygulama-kosu-ekran.test.mjs` iki paralel koşu yükünde ön regresyonda kırmızı oldu, tek başına 10 sn'de yeşil: yük altında zamanlamaya hassas.
- Kapı yazıcısı (opencode deepseek) 288'in kapısını worktree yerine ana kopyaya yazdı: kapı modelinin cwd yalıtımı sızdırıyor.
- Ana kopyada başarısız `mdk-adim`/`mdk-rol` `reset --hard` ile başka oturumların commit'lerini sildi (Epic 68 oturumunun bulgusu, `epic/72/is.md`); bu Epic sırasında bir kez daha oldu (287 commit'leri, reflog'dan geri alındı). Önerilen düzeltme story 292 olarak kullanıcı onayı bekliyor.
- `mdk-incele 290`: iki agy modeli de biçimsiz yanıt verdi; planlayıcı `mdk-isci.mjs` birleştirme yolunu elle okudu.

## Epic 94 — story boyutu: senaryo sınırı (2026-12-12)
372 (4 dosya, 7 senaryo: ayar + koşu tavanı + temizlik) kapısı `Görev kapi` (deepseek-v4.1-flash) ile iki denemede `kapi_senaryo` aldı (11 istek, ~480k token; etiketler eksik/sırasız); kod modeline hiç sıra gelmedi. Aynı koşuda 373 (1 dosya, 3 senaryo) ilk denemede geçti, hakem çağrılmadı. Kullanıcı kuralı: story modelin anlayacağı kadar küçük, verimsizlik doğuracak kadar küçük değil → story başına 2–4 senaryo; 5+ ya da bağımsız 2+ davranış kümesi bölünür, 1 senaryolu / ~30 satır altı parça komşusuna katılır. 372, 374 (ayar) + 375 (koşu tavanı) olarak bölündü.
Epic 94 sonucu: paralel tavan model sayısından ayrıldı (`ayar.json` `paralelTavan`, varsayılan 5; ekranı ayrı Epic), `mdk-adim` model kilidi kalktı (kilit yalnız kotayı yaymak içindi; kota akışı çıkış 6 ile duruyor; çıkış 8 artık yalnız ağaç kilidi). 373, 375 ilk denemede; 374 2. denemede geçti. Bulgu: 374'ün 1. denemesi `uygulama-otonom` testindeki tam `deepEqual(ayarOku…)` yüzünden regresyonda kırıldı (planlayıcı test ayıklamasında atlamıştı); 2. denemede model `paralelTavan`'ı sayılamaz alan yaparak testi dolandı (kod teste uydurulmuş). Ders: yeni alan eklenen dönüş değerlerinin tam eşitlik sınamalarını da plan öncesi ayıkla.
