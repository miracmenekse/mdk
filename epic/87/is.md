# bir epic açıldı, ancak işlem yapılmadı sonradan girdim. termianl kapalı…

bir epic açıldı, ancak işlem yapılmadı sonradan girdim. termianl kapalı durumda, epic'leri veya story'i koştur diyorum hiç bir şey olmuyor. bunu çözeceğiz. yada oluyor ancak ben anlamıyorum. gerekli bir şey ise burayı düzeltmeliyiz

Kaynak: yapılacaklar #38 (panelden).

## Hazır çözüm
- **Ne arandı:** Depoda düğme seçimi (`epic.mjs` `epicSagHtml`), açılış istemi (`ekran.mjs` `ilkIstem`, `oturumBaslat`), oturum kaydı ve resume (`terminal.mjs` `ac`, `kayitliKimlik`, `epic/<no>/oturum.json`), Epic aşaması (`epicAyrinti` → `epicAsamasi`, `/api/epic` `taslak`/`onayli`). Dışarıda: Claude Code CLI'da `--resume <id> "<istem>"` ile sürdürülen oturuma yeni ileti verilebilir, `--permission-mode` isteğe bağlıdır. Bu standart bir kullanım, ek kütüphane gerekmiyor.
- **Ne bulundu ve kullanılacak:** `epicAyrinti` (aşama ve story listesi), `/api/epic` yanıtındaki `taslak`/`onayli` (zaten `oturumBaslat`'ta çekiliyor), `terminal.ac`'ın mevcut argüman kurulumu, bekleyen karar ekleme akışı (değişmez).
- **Neden yetmedi:** İstem ve izin kipi aşamadan bağımsız ve sabit. Devam et Claude'a yeni bilgi vermiyor. Düğme yalnız oturum dosyasına bakıyor ve ne yapacağını söylemiyor.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 2 · kod ~150 satır, +0 dosya, +0 bağımlılık
Sadelik öngörüsü: düşük · kullanıcıya yeni 2 (yalnız durum) · kod ~150 satır, +0 dosya (2 kapı testi hariç), +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 2 (adlar: mevcut düğmenin aşamaya göre adı "Planla" / "Planlamaya devam et" / "Claude'a sor" / "Planı gözden geçir" ve altındaki tek satırlık açıklama)
- Kod: dosya 4 (`ekran.mjs`, `terminal.mjs`, `ana.mjs`, `epic.mjs`), satır ~150, yeni dosya 0, yeni bağımlılık 0.
- Sadeleştirme: aşama kararı iki saf işlevde (`oturumIstemi`, `oturumDugmesiHtml`), yeni sunucu ucu ya da olay yok. Panel dondurma kuralına uyar (hata düzeltme).
- Doğrulama: her story kapısı, Epic sonunda tam `node test/hepsi.mjs`, gerçek uygulamada Epic 79 (story'li) ve Epic 87 (Analiz) ekranlarında düğme ve açılış istemi ekran görüntüsüyle.
