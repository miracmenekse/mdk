# Epic 87: Oturum düğmeleri Epic'in aşamasını bilsin, Claude yeniden plan yazmasın

## Bağlam
Kullanıcı Epic'e geri döndüğünde "Oturumu aç" ya da "Devam et" düğmesini görüyor. Hangisinin neden çıktığını ve basınca ne olacağını bilmiyor. Plan ya da story'ler zaten yazılmış olsa bile Claude yeniden plan yapmaya, story yazmaya kalkıyor.

Kök neden (kodda doğrulandı):
- **Hangi düğmenin çıktığı:** `uygulama/ekran/epic.mjs:382-384` yalnız `epic/<no>/oturum.json` var mı diye bakar. Dosya varsa "Devam et" (`claude --resume`), yoksa "Oturumu aç" çıkar. Epic'in aşaması (Analiz / plan onay bekliyor / Geliştirme / Tamamlandı) hesaba katılmaz.
- **Açılış istemi:** `uygulama/ekran/ekran.mjs:55-58` `ilkIstem` her durumda aynı istemi gönderir: "Planlayıcısın… story taslağını sun…". `terminal.mjs:113-115` de yeni oturumu her zaman `--permission-mode plan` ile açar. Bu yüzden story'leri yazılmış bir Epic'te Claude yine plan kipinde baştan planlamaya başlıyor. `durum`u okuyunca "story'ler zaten yazılmış" diyor.
- **Devam et:** Yalnız `--resume` geçer, yeni bilgi vermez. Claude eski konuşmanın son hâlinden, yani çoğu zaman planlama anından sürer ve Epic'in şimdiki aşamasını bilmez.

Bu Epic'te yapılacak:
1. Açılış istemi ve izin kipi Epic'in aşamasına göre seçilsin. Devam et'te de kısa bir "şu anki durum" notu gitsin.
2. Düğmenin adı ve altındaki tek satırlık açıklama, basınca ne olacağını söylesin.

Kapsam dışı: koşu görünürlüğü ve kararların iletimi (Epic 79'da), arka planda terminalsiz planlama.

## Senaryolar
1. Verilen: Analiz aşamasında, planı ve oturumu olmayan bir Epic. Olunca: "Planla" düğmesine basılır. Beklenen: Claude plan kipinde açılır ve bugünkü planlama istemini alır.
2. Verilen: Planı gönderilmiş, onay bekleyen bir Epic. Olunca: oturum açılır ya da sürdürülür. Beklenen: istem "plan onay bekliyor, yeniden plan yazma, geri bildirimi bekle" der.
3. Verilen: Story'leri yazılmış bir Epic (Geliştirme). Olunca: oturum açılır ya da sürdürülür. Beklenen: oturum plan kipinde açılmaz, istem story numaralarını sayar ve "plan ya da story yazma; durumu özetle, kullanıcıyı bekle" der.
4. Verilen: Tamamlanmış bir Epic. Olunca: oturum açılır. Beklenen: istem yalnız özet ister, plan ya da story yazdırmaz.
5. Verilen: Herhangi bir Epic ekranı. Olunca: sağ bölme çizilir. Beklenen: düğme adı aşamaya ve oturuma göre seçilir ("Planla", "Planlamaya devam et", "Claude'a sor"). Altında basınca ne olacağını anlatan tek satır görünür.

## Story'ler

- [ ] 380. Oturum istemi ve kipi Epic aşamasına göre seçilir
  - Kabul: Verilen story'siz ve taslaksız Analiz Epic'i, olunca `oturumIstemi(no, ayrinti, plan)` çağrılır, beklenen `kip` 'plan' ve istem bugünkü `ilkIstem` metnidir; Verilen taslağı gönderilmiş ama onaylanmamış Epic, olunca `oturumIstemi` çağrılır, beklenen `kip` 'plan' ve istem "onay bekliyor" ile "yeniden plan yazma" ifadelerini içerir; Verilen story'leri olan Geliştirme Epic'i, olunca `oturumIstemi` çağrılır, beklenen `kip` 'varsayilan', istem story numaralarını içerir ve planlayıcı istemi içermez ("story taslağını sun" yok); Verilen `terminalYoneticisi` sahte pty ile, olunca `ac({ devam: true, istem, kip: 'varsayilan' })` kayıtlı oturumla çağrılır, beklenen spawn argümanları `--resume <kimlik>` ve istemi içerir, `--permission-mode plan` içermez
  - Ne:
    - `uygulama/ekran/ekran.mjs:55-58`: `ilkIstem` kalır (Analiz istemi). Yanına dışa açık, saf bir `oturumIstemi(no, ayrinti, plan)` eklenir ve `{ istem, kip }` döner:
      - Bitmemiş story yoksa ve hepsi bittiyse: Tamamlandı istemi ("Epic tamamlandı; yalnız sorulanı yanıtla, plan ya da story yazma"), `kip: 'varsayilan'`.
      - Story varsa: Geliştirme istemi (story no'ları ve bitti/bekliyor durumu; "story'ler yazılı, yeniden plan ya da story yazma; `node mdk-epic.mjs durum` ile durumu özetle ve kullanıcıyı bekle"), `kip: 'varsayilan'`.
      - `plan?.taslak` var ve `plan?.onayli` yoksa: "plan gönderildi, onay bekliyor; yeniden plan yazma, kullanıcının geri bildirimini bekle", `kip: 'plan'`.
      - Hiçbiri değilse: `ilkIstem`, `kip: 'plan'`.
    - `uygulama/ekran/ekran.mjs:365-410` `oturumBaslat`: zaten çekilen `detay` (`/api/epic`) ve `ayrinti` ile `oturumIstemi` çağrılır. `istem` ve `kip` `devam` olsa da olmasa da `mdk.terminal.ac`'a geçer. Bekleyen kararların eklenmesi bugünkü gibi kalır.
    - `uygulama/terminal.mjs:89-125` `ac`: `kip` parametresi alır (varsayılan 'plan'). Yeni oturumda `kip === 'plan'` değilse `--permission-mode plan` eklenmez. Devamda `['--resume', kimlik, '--settings', ayar]`'ın sonuna `istem` verilmişse o eklenir. `ana.mjs`'teki `terminal:ac` işleyicisi `kip`'i geçirir (`uygulama/ana.mjs:110-111`).
  - Kapı: `node test/oturum-istem.test.mjs`. Kabul senaryolarının hepsi denetlenir. `ekran.mjs`'ten `oturumIstemi` içe aktarılır. `terminalYoneticisi` sahte pty ve sahte claude yoluyla kurulur. Spawn argümanları kaydedilip doğrulanır.

- [ ] 379. Oturum düğmesi aşamayı söyler ve ne yapacağını açıklar
  - Kabul: Verilen oturumu ve story'si olmayan Analiz Epic'i, olunca `epicSagHtml` çizilir, beklenen düğme metni "Planla", `data-oturum-ac` özniteliği ve "Claude bu Epic'i plan kipinde planlar" açıklamasıdır; Verilen oturumu olan Analiz Epic'i, olunca `epicSagHtml` çizilir, beklenen düğme "Planlamaya devam et", `data-oturum-devam` ve önceki konuşmanın süreceğini söyleyen açıklamadır; Verilen story'leri olan Epic (oturum olsun ya da olmasın), olunca `epicSagHtml` çizilir, beklenen düğme "Claude'a sor" ve açıklama "Story'ler yazılı, Claude yeniden plan yazmaz, durumu özetler" olur, oturum varsa `data-oturum-devam`, yoksa `data-oturum-ac` taşır
  - Ne: `uygulama/ekran/epic.mjs:368-406` `epicSagHtml` içinde `oturumDugme` (bugün 382-384) saf bir `oturumDugmesiHtml(ayrinti, oturum, plan)` yardımcısına taşınır. Bu yardımcı dışa açıktır. Aşamaya göre düğme metnini, aynı `data-oturum-ac` / `data-oturum-devam` özniteliğini ve altında `<p class="oturum-aciklama">` tek satırlık açıklamayı üretir. Taslak onay bekliyorsa metin "Planı gözden geçir", açıklama "Plan onay bekliyor, Claude yeniden plan yazmaz" olur. `ekran.mjs` tıklama işleyicisi değişmez.
  - Kapı: `node test/oturum-dugme.test.mjs`. Kabul senaryolarının hepsi denetlenir. `epicSagHtml` ve `oturumDugmesiHtml` çıktısı metin ve öznitelik üzerinden doğrulanır.

Kabul satırları `mdk-senaryo.mjs senaryolar()` ile denetlendi: 378 → 4, 379 → 3 senaryo.

İki story farklı dosyalara dokunur (378: `ekran.mjs`, `terminal.mjs`, `ana.mjs`; 379: `epic.mjs`), paralel koşabilir.

## Hazır çözüm
- **Ne arandı:** Depoda düğme seçimi (`epic.mjs` `epicSagHtml`), açılış istemi (`ekran.mjs` `ilkIstem`, `oturumBaslat`), oturum kaydı ve resume (`terminal.mjs` `ac`, `kayitliKimlik`, `epic/<no>/oturum.json`), Epic aşaması (`epicAyrinti` → `epicAsamasi`, `/api/epic` `taslak`/`onayli`). Dışarıda: Claude Code CLI'da `--resume <id> "<istem>"` ile sürdürülen oturuma yeni ileti verilebilir, `--permission-mode` isteğe bağlıdır. Bu standart bir kullanım, ek kütüphane gerekmiyor.
- **Ne bulundu ve kullanılacak:** `epicAyrinti` (aşama ve story listesi), `/api/epic` yanıtındaki `taslak`/`onayli` (zaten `oturumBaslat`'ta çekiliyor), `terminal.ac`'ın mevcut argüman kurulumu, bekleyen karar ekleme akışı (değişmez).
- **Neden yetmedi:** İstem ve izin kipi aşamadan bağımsız ve sabit. Devam et Claude'a yeni bilgi vermiyor. Düğme yalnız oturum dosyasına bakıyor ve ne yapacağını söylemiyor.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 2 (yalnız durum) · kod ~150 satır, +0 dosya (2 kapı testi hariç), +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 2 (adlar: mevcut düğmenin aşamaya göre adı "Planla" / "Planlamaya devam et" / "Claude'a sor" / "Planı gözden geçir" ve altındaki tek satırlık açıklama)
- Kod: dosya 4 (`ekran.mjs`, `terminal.mjs`, `ana.mjs`, `epic.mjs`), satır ~150, yeni dosya 0, yeni bağımlılık 0.
- Sadeleştirme: aşama kararı iki saf işlevde (`oturumIstemi`, `oturumDugmesiHtml`), yeni sunucu ucu ya da olay yok. Panel dondurma kuralına uyar (hata düzeltme).
- Doğrulama: her story kapısı, Epic sonunda tam `node test/hepsi.mjs`, gerçek uygulamada Epic 79 (story'li) ve Epic 87 (Analiz) ekranlarında düğme ve açılış istemi ekran görüntüsüyle.
