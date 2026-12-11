# Persona turu

Alan: proje-gelistirme

Soru:
# Soru: Panelin Etki sekmesinden taslağa onay/red/yorum vermek

Bağlam: opencode-akis yerel bir web panelidir (node http sunucusu, şu an yalnız GET, 127.0.0.1). Etki sekmesi her plan adımının "önce/sonra" gri krokisini (etki/<ad>.html) gösterir. Bir adımın taslağı onaylanmadan op-adim.sh o adımı çalıştırmaz (PLAN.md'de adımın altında "- Onay: evet" satırı aranır). Bugün kullanıcı taslağı panelde görür ama onay/red/yorumu Claude Code CLI sohbetine yazmak zorundadır.

İstek: kullanıcı kararını panelden girsin; karar otomatik olarak Claude Code CLI oturumuna ulaşsın ve iş devam etsin (onay → adım yürütülür; red/yorum → Claude taslağı düzeltir, yeni taslak yine panelde görünür).

Kısıtlar: tek kullanıcı, VM içinde, panel VS Code port yönlendirmesiyle açılır; Claude Code oturumu VS Code eklentisinde açık olabilir ya da olmayabilir; ücretli servis yok; Claude token'ı az harcanmalı.

Sorular: Hangi akış en az adımla güvenilir çalışır? Claude oturumu kapalıyken karar ne olmalı? Yorum ile red ayrı mı olmalı? Hangi hata/boş durumları kullanıcı görmeli?

- Minimalist ürün tasarımcısı · opencode/deepseek-v4.1-flash-free · gecerli · 19585 token
- Dikkati dağınık kullanıcı · opencode/glm-5.3-flash-free · gecerli · 22072 token
- Denetçi / güvenlik · opencode/beam-free · gecerli · 17930 token

## Minimalist ürün tasarımcısı

Seçenek A — Tek eylem, yorum redde saklı: Panelde yalnız "Onayla" düğmesi durur; red ve yorum tek bir "Düzelt" bağlantısının arkasına, yalnız reddederken açılan kutuya taşınır. Karar `karar.json`a yazılır, Claude oturumu açıkken dosyayı görüp devam eder, kapalıyken karar "bekliyor" olarak durur ve açılışta okunur. Onay tek tık, red iki tık. Tık/adım sayısı: 1 (onay), 2 (red). Kullanıcıya değer: ekranda tek net eylem kalır, yorum zorunluluğu hissi kalkar. Risk: reddin nedenini gizlediği için kullanıcı yorum yazmayı atlar, Claude aynı taslağı tekrar üretir.

Seçenek B — Karar arayüzünü kaldır, taslağı "çalıştır" ile başlat: Onay/red düğmeleri ve yorum alanı tamamen çıkar; panelde yalnız taslak kroki ve "Yürüt" düğmesi kalır, basılınca onay satırı otomatik yazılır, itiraz CLI sohbetinde söylenir. Oturum kapalıysa düğme pasif ve "Claude oturumu kapalı" uyarısı görünür. Tık/adım sayısı: 1. Kullanıcıya değer: panel yalnız bakma ve başlatma yüzeyi olur, en az öğe. Risk: gerçekten gerekli inceleme kapısını da keser; kullanıcı kötü taslağı fark etmeden yürütür.

## Dikkati dağınık kullanıcı

Seçenek A — Karar şeridi: Etki sekmesinin en üstüne sabit renkli şerit koy: "42. adım taslakta" yazsın, yanında Onayla / Reddet / Yorum üç büyük buton dursun. Yorum yazılırsa panel "Bu yorum red sayılsın mı?" diye sorsun; red ve yorum ayrı kalır ama tek menüde, tıklamada karışmaz. Claude oturumu kapalıysa karar kaybolmaz: şerit sarıya döner, "Kararın kuyrukta, oturum açılınca işlenecek" der.
Tık/adım sayısı: 1-2.
Kullanıcıya değer: 10 saniyede ne olduğunu ve ne yapacağımı anlarım, kararım sessizce gitmez.
Risk: Körlüğüm gereği uzmanın hız ve ayrıntı ihtiyacına görmezden geliyorum; şerit ayrıntıyı saklar, uzman kısayolsuzluğa sızlanır.

Seçenek B — Boş ve hata durumları yazılı taslak: Aktif taslak yokken sekme boş kalmaz: "Bekleyen taslak yok; son karar: 42. adım onaylandı (14:02)". Taslak beklerken sayfanın köşesinde tek satır durum dursun: yeşil "karar bekliyor", kırmızı "red geldi — düzeltiliyor". Karar gönderilince kısa "Ulaştı / Ulaşamadı" onayı gösterilsin; hatada çözümü ekran yazsın: "Ulaşamadı — Tekrar dene" butonu.
Tık/adım sayısı: 2.
Kullanıcıya değer: boş ve hata durumunda ne yapacağım tahmin değil, ekranın yazısı olur.
Risk: yine uzman hızına körüm; her karar için adım satırını bulup açmak uzmanı yavaşlatır, ben bunu fark etmem.

## Denetçi / güvenlik

Seçenek A — dosya tabanlı onay kuyruğu: panel kararları `.akis/onay/<ad>.json`'a atomik yazar; Claude oturumu açıkça polling ile okur; her kayıt zaman damgası ve kullanıcı kimliği taşır ve dosya silinerek geri alınır. Tık/adım sayısı: 2. Kullanıcıya değer: tek yerden güvenilir karar. Risk: körlük gereği her kararda onay penceresi ve dosya kilidi sürtünmesi eklenir; Claude oturumu kapalıyken kuyruk birikir ve kullanıcı görmezden gelirse adım sessizce bekler.
Seçenek B — PLAN.md satırı: panel doğrudan "- Onay: evet" ya da "- Red: <yorum>" satırını ekler; git diff ile izlenir; geri alma commit revert ile yapılır. Tık/adım sayısı: 1. Kullanıcıya değer: mevcut mekanizma değişmeden çalışır. Risk: çoklu yazıcı çakışması ve Claude oturumu kapalıyken sessiz stale durum; körlük gereği her değişiklikte yedek commit sürtünmesi.
