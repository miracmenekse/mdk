# Epic 76 düzeltmeleri: çekmece, belge ve süreç açıkları

Epic 76 (Epic belgesi ana alanda, Claude sağ çekmecede) sonrası diff incelemesinde kapıların yakalamadığı sorunlar: Planı onayla düğmesi bağlı değil (ekran.mjs gonderilen alanını aktarmıyor), çekmece tutamağı yatay, daraltılınca içerik taşıyor, tartışma özeti iki kez, belge içi Büyüt çekmeceye açılıyor; ayrıca Etki satırını yazan motor komutu yok ve mdk-isci worktree'de üretilen kapıyı kodcu devrinde kaybediyor.

## Hazır çözüm
- **352:** Belge içi "Büyüt" çekmeceye dokunmaz, yalnız `.belge-kroki`'ye sınıf ekler. `uygulama-etki-iframe` e2e testinin kullandığı karar kutusu düğmesi bugünkü gibi `#orta`'yı değiştirmeye devam eder. `epicKararHtml`'in yeni seçeneği varsayılan olarak eski davranışı korur, böylece `uygulama-epic-karar.test.mjs` yeşil kalır.
- **353:** `figma` komutunun kalıbı (`motorHazir` → `setField` → `olayYaz`) olduğu gibi yeniden kullanılır. Koruma kancası yalnız `gelistir|karar|plan-onay`'ı engellediği için `etki` komutu planlayıcı oturumundan çalışabilir. Story geçince ilk iş `node mdk-epic.mjs etki 76 etki/epic-76-cekmece.html` olur.
- **354:** Sorun yalnız kodcu devrinde ortaya çıkıyor, çünkü `mdk-adim` kapıyı her koşuda zaten yeniden üretiyor. Kapı commit'i dalda duruyorsa onu taşımak, kapıyı elle `main`'e almaktan daha temiz bir çözüm.
- **Sıra:** 352 ile 353 farklı dosyalara dokunduğu için `mdk-paralel.mjs 352 353` ile birlikte koşar. 354 en sona kalır, çünkü koşturucunun kendisini değiştiriyor.
- **Doğrulama:** Son story'den sonra tam `node test/hepsi.mjs` koşulur. Ardından uygulama açılıp Epic 76 ekranının görüntüsü alınır: tutamak, daraltma, belge içi Büyüt.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~200 satır, +0 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; Daralt düğmesi yalnız Aç/Daralt etiketi alır)
- Kod: dosya 6, satır ~200, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: Yeni ekran ya da kavram yok. Her düzeltme mevcut bir parçayı yeniden kullanıyor: `figma` komut kalıbı, `epicKararHtml`'in tek bayrağı, CSS sınıfı. Kapıyı elle `main`'e alma ihtiyacı ortadan kalkıyor.

## Karar notları
- 2026-12-11 yorum: bu ekrandaki tüm alanlar çalışsın? red çalışıyor mu? veya epic'i iptal etmek istediğimde nasıl oluyor? ayrıca persona tartışmalarını deneyimlemedim. → Yanıt: red/yorum yalnız izleyen Claude oturumuna metin olarak düşüyor; Epic iptali yok. Bunlar Epic 79'a, persona tartışması Epic 80'e alındı.

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 6→2, satır ~200→33, yeni dosya 0→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; Daralt düğmesi yalnız Aç/Daralt etiketi alır)
- Büyüyen dosya: .mdk/olaylar.jsonl
