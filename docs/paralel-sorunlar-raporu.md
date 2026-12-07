# Paralel çalışmada çıkan sorunlar — rapor (Epic 72 sonrası, 2026-12-07)

Amaç: sistemi daha deterministik ve oturumlardan bağımsız yapacak yeni Epic'e girdi. Kaynak: Epic 72 koşuları (story 287-290, 292), aynı kopyada eşzamanlı çalışan Epic 68/69/70/73 oturumları, `metrikler.jsonl`, `git reflog`.

## Epic 72'nin çözdüğü (bugünkü durum)
- Uygulama, `Ne:` yolları çakışmayan story'leri (farklı Epic'lerden de) aynı anda koşturur (`mdk-bagimsiz.mjs`, `uygulama/kosu.mjs`). Tavan = `Görev kod` ∪ `Görev eskale` model sayısı.
- Yolu olan story `mdk-isci.mjs` ile kendi worktree'sinde koşar. Ana kopyaya yalnız `cherry-pick` + `-- PLAN.md` commit'i yazılır; çakışan kirli iş varsa dokunulmaz (çıkış 10, `node mdk-isci.mjs birlestir`).
- Başarısız deneme, koşu sırasında gelen başka commit'leri silmez (`denemeyiGeriAl`, story 292).
- Ekran aynı anda koşan story'leri ve birleşme bekleyenleri gösterir.

Çözülmeyen: **planlama** paralel değil, **ana kopya** hâlâ ortak alan, **araç seçimi ve kota** elle.

## Sorunlar (gözlem → kök neden → kanıt)

### A. Planlama ve numaralama
1. **Story numarası çakışması.** İki oturum aynı anda plan yazınca ikisi de "en büyük + 1"den başlıyor; ilk onaylanan numaraları alıyor. İkinci onay `mdk-epic.mjs plan-onay` tarafından reddediliyor (`mdk-epic.mjs:275`, "story numarası çakışıyor"). Planlayıcı elle kaydırıyor, kullanıcı yeniden onaylıyor.
   - Kanıt: Epic 72 283→287 (Epic 69 aldı), Epic 73 293→298 (Epic 70 aldı).
   - Kök: numara planlama anında yerelde hesaplanıyor; merkezi ayırma (rezervasyon) yok, onayda otomatik kaydırma yok.
2. **Onay sırasında kural değişiyor.** Epic 72 planı onaylanırken başka oturumun Epic 68'i "## Sadelik öngörüsü" bölümünü zorunlu yaptı; onay kancası planı ikinci kez reddetti.
   - Kök: plan biçimi/kancası sürümsüz; çalışan planlar yeni kurala karşı denetleniyor.
3. **Onayın PLAN.md'ye yazılması oturum izinlerine bağlı.** Epic 73 oturumunda `node mdk-epic.mjs plan-onay …` otomatik izinden geçmedi; kullanıcı komutu elle çalıştırmak zorunda.
4. **Epic'ler arası bağımlılık elle.** Epic 73'ün 298'i Epic 70'in 293/294'üne, 306'sı 295'e bağlı (`- Bağlı:`). Bağımlılık yalnız planlayıcı fark ederse yazılıyor; `mdk-bagimsiz` yalnız `Ne:` yollarına bakıyor.
5. **Test dosyaları bağımsızlık hesabında yok.** İki story aynı test dosyasını değiştirebilir (Epic 73 306 ↔ Epic 70 295) ama `Ne:` yalnız kod dosyalarını listeliyor; kapı/test dosyaları çakışma hesabına girmiyor. Üstelik yürütücü var olan testi değiştiremediği için planlayıcı bunu plan commit'inde elle yapmak zorunda.

### B. Ana kopya ortak alan
6. **Başarısız koşu başkalarının commit'lerini sildi** (`reset --hard CP`). 3 kez: `mdk-adim 281` 3 commit, `mdk-adim 283` 2 commit, 289 sırasında 287'nin commit'leri. Hepsi reflog'dan elle kurtarıldı. 292 ile commit'ler korunuyor, **commit edilmemiş başka iş hâlâ siliniyor** (`reset --hard HEAD` + `clean -fdq`).
7. **Kilitlenme: commit edilmemiş tek satır iki oturumu durdurdu.** Uygulama PLAN.md'ye "Kabul onayı: evet" yazdı ama commit etmedi; hem Epic 69 oturumu hem Epic 72 "temiz ağaç" bekledi. Planlayıcı başkasının değişikliğini commit ederek çözdü.
   - Kök: PLAN.md tek ortak dosya; yazanlar (uygulama, mdk-epic, mdk-adim, mdk-isci, planlayıcılar) commit sorumluluğunu paylaşmıyor.
8. **Ana kopyada doğrudan koşu hâlâ mümkün ve ağaç kilidi tutuyor.** `mdk-adim.mjs` ana kopyada `agacKilidi` alıyor; diğer oturumlar bekliyor (çıkış 8) ya da `pgrep` döngüsüyle sıra bekliyor (oturumlar kendi bekleme betiklerini yazdı).
9. **Birden fazla oturum aynı `main` kopyasına commit atıyor.** Commit'ler iç içe geçiyor; kimin neyi geri aldığı reflog okumadan anlaşılmıyor.

### C. Worktree / yalıtım
10. **Worktree'de git'in yok saydığı bağımlılıklar yok.** `uygulama/node_modules` eksikti → ön regresyon `MODULE_NOT_FOUND` (çıkış 4). Düzeltme `8e41d9f`: sembolik bağ + `.git/info/exclude`. Liste (`node_modules`, `uygulama/node_modules`, `graphify-out`) iki yerde elle yazılı (`mdk-paralel.mjs`, `mdk-isci.mjs:12`); yeni yok sayılan bağımlılık eklenince yine kırılır.
11. **Kapı yazıcısı worktree dışına yazdı.** opencode deepseek 288'in kapısını (`test/mdk-isci.test.mjs`) worktree yerine ana kopyaya bıraktı. Yürütücünün cwd yalıtımı sızdırıyor; kurcalama tespiti ana kopyayı denetlemiyor.
12. **Üç ayrı birleştirme yolu.** `mdk-isci.mjs` (uygulama), `mdk-paralel.mjs` (CLI: kendi worktree mantığı, kirli ana ağacı reddeder, `git add PLAN.md`), `mdk-dagit.mjs` (Epic kiralama). Davranışları farklı; tek doğruluk kaynağı yok.
13. **Yarıda kalan koşu sahipsiz kalıyor.** Oturum kapanınca 292'nin koşusu öldü; `.mdk-wt/mdk-292` worktree'si ve `mdk/292` dalı kaldı, hiçbir kayıt "yarıda kaldı" demedi. Devam ettirme yok, sonraki koşu sıfırdan başladı.

### D. Ortak kaynaklar (kota, model, durum)
14. **Ücretsiz kota ortak ve paralelde çabuk biter.** 287/288 kapı yazarken deepseek kotası doldu (`kota`, `kapi_eksik`). Yürütücü değişimi (`MDK_ANA=antigravity`) elle ve ortam değişkeniyle; PLAN'a/metriğe karar olarak yazılmıyor → aynı story'nin hangi yürütücüyle koşacağı deterministik değil.
15. **Model kilidi küresel** (`~/.cache/mdk/kilit`). Tavanı aşan koşu 30 sn aralıkla 600 sn bekleyip çıkış 8 veriyor; zamanlayıcı ve diğer oturumlar bunu bilmiyor.
16. **Tek `durum.json`.** Paralel koşularda son yazan kazanıyordu; Epic 72 `.mdk-log/durum/<no>.json` ekledi ama `durum.json` hâlâ yazılıyor ve bazı okuyucular onu kullanıyor.

### E. Testler ve kalite kapıları
17. **Yük altında kırmızı test.** `test/uygulama-kosu-ekran.test.mjs` iki paralel ön regresyon sırasında kırmızı; tek başına 10 sn'de yeşil. Sabit port kullanan test de var (`test/uygulama-kopru.test.mjs` 4747). Paralel N regresyon = yanlış kırmızı riski.
18. **İnceleme ve hakem güvenilmez.** `mdk-incele 290`: iki agy modeli de biçimsiz yanıt verdi, inceleme yapılamadı. Hakem 290'da "hüküm alınamadı" (süre harcandı, sonuç yok).

### F. Hız (Antigravity)
19. Story başına 17-37 dk (287: 1108 sn, 288: 1083, 289: 2202, 290: 1084, 292: 1039). Deneme başına medyan:

| Model | Kod | Kapı | Kod token |
|---|---|---|---|
| agy gemini-4-carbon-medium | 533 sn (n=17) | 565 sn (n=10) | ~286k |
| agy gemini-3.8-flash-medium | 255 sn (n=30) | 227 sn (n=9) | ~121k |
| opencode deepseek-v4.1-flash-free | 129 sn (n=52) | 233 sn (n=22) | ~327k |
| claude haiku | 72 sn (n=23) | – | ~672k |

Carbon daha çok token harcamıyor, ~4 kat yavaş. Her story'de yavaş model 3 kez çağrılıyor (kapı + kod + hakem); başarısız deneme +1.

## Deterministik ve bağımsız sistem için öneriler
1. **Merkezi numara ayırma:** `mdk-epic` story numaralarını kilitli bir sayaçtan verir (plan yazılırken rezerve) ya da `plan-onay` çakışmada reddetmek yerine ilk boş numaralara kaydırır; `Bağlı:` ve metin içi atıflar birlikte güncellenir, eşleme tablosu basılır.
2. **Ana kopyada hiçbir koşu yok:** `mdk-adim`/`mdk-rol` doğrudan çağrılsa da her zaman worktree'de koşar (bugünkü `mdk-isci` yolu tek yol olur). Ana kopya yalnız insan ve planlayıcının; koşturucu oraya yalnız atomik birleştirme yapar.
3. **Tek birleştirici:** `mdk-paralel` ve `mdk-dagit` birleştirmeyi `mdk-isci`'ye devreder; ortak kilit, ortak kurallar, ortak bekleme kaydı.
4. **PLAN.md'ye yazan her şey kendi commit'ini atar** (uygulama dahil), tek bir yazma kilidiyle. Commit edilmemiş PLAN.md durumu sistemde var olmamalı.
5. **Planlayıcı oturumları da worktree'de:** her Claude oturumu kendi dalında çalışır, `main`'e yalnız birleştirici yazar.
6. **Yürütücü seçimi deklaratif:** kota dolunca hangi yürütücüye düşüleceği PLAN/`yurutuculer.json`'da sıralı liste; seçim metriğe ve story'ye yazılır. `MDK_ANA` elle verilmez.
7. **Yok sayılan bağımlılıklar tek listede:** worktree bağları yapılandırmadan (ör. `.mdk-bagla`), iki betikte kopya liste yok.
8. **Yalıtım denetimi:** koşu sonunda ana kopyada beklenmeyen değişiklik varsa koşu "sızıntı" olarak işaretlenir (kurcalama tespitinin ana kopyaya genişletilmesi).
9. **Bağımsızlık hesabına test/kapı dosyaları ve Epic'ler arası bağımlılık:** `Ne:` + `Kapı:` dosyaları birlikte; `Bağlı:` çapraz Epic'te otomatik önerilir.
10. **Devam ettirilebilir koşu:** her koşu `.mdk-log/kosu/<no>.json` kaydı tutar (aşama, worktree, dal); yarıda kalan koşu sonraki başlatmada tespit edilir, temizlenir ya da sürdürülür.
11. **Paralel güvenli testler:** sabit port yerine `listen(0)`, zamanlama beklemeleri koşul tabanlı; hızlı regresyon paralel koşularda bir kez ve paylaşımlı çalışabilir.
12. **Kural sürümü:** plan biçimi/kanca kuralları sürümlü; onay, planın yazıldığı sürüme göre denetlenir ya da yeni kural eksikliği tek komutla tamamlanır.
13. **Hız:** Antigravity'de `gemini-3.8-flash-medium` öne (önce `node karsilastir.mjs` ile geçme oranı), hakem yalnız `İncele: evet` story'de, kapı+kod tek çağrı seçeneği.

## İlgili dosyalar
- `mdk-epic.mjs:256-300` (plan-onay, numara denetimi), `mdk-plan-kanca.mjs`
- `mdk-adim.mjs:111-120` (ağaç kilidi, temiz ağaç, `sifirla`), `mdk-rol.mjs:115-150`, `mdk-ortak.mjs` (`agacKilidi`, `denemeyiGeriAl`, `kilitAl`, `denemeWorktreeAc`)
- `mdk-isci.mjs`, `mdk-paralel.mjs`, `mdk-dagit.mjs`, `mdk-bagimsiz.mjs`, `uygulama/kosu.mjs`
- `yurutuculer.json`, `metrikler.jsonl`, `docs/gunluk.md` (2026-12-07 Epic 72 notu), `epic/72/is.md` (Epic 68 oturumunun bulgusu)
