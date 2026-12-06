# panoya bir bilgi girerken sınır istiyor, ben böyle bir şey istemiyorum. buradan YZ'ye girebileceğimiz her şeyin girilebilmesini istiyorum.persona tartıştır.



Kaynak: yapılacaklar #17 (panelden).

## Hazır çözüm
- **Ne arandı:** Depoda var olan geniş giriş desenleri, tarayıcı ve Electron'un dosya alma yolları, Epic 67 ile gelen Web Awesome bileşenleri.
- **Ne bulundu:**
  - Panel "Yeni iş" formunda Epic 45 / adım 211 ile gelen `not` textarea'sı ve 10.000 karakter sınırı var.
  - Web Awesome `wa-textarea resize="auto"` yazdıkça büyüyen kutuyu hazır veriyor.
  - Standart `DataTransfer`/`ClipboardEvent.clipboardData.files` ve `FileReader.readAsDataURL` ile yapıştırma, sürükle-bırak ve dosya seçme ek kütüphane gerektirmiyor.
  - Electron `ipcRenderer.invoke` büyük JSON gövdelerini sorunsuz taşıyor.
  - Claude Code dosya yolundan görsel okuyabiliyor; bu yüzden eki depo içinde bir yola yazmak yetiyor.
- **Neden yetmedi:**
  - Mevcut textarea yalnız panelde ve ayrı bir "not" alanı. Başlık hâlâ 300 karakterle sınırlı ve PLAN.md başlığına gidiyor, çok satırlı metin PLAN'ı bozar.
  - Pano'da ek desteği hiç yok, sunucu gövdeleri 2–64 KB'ta kesiliyor.
  - Bu yüzden ilk satırdan başlık çıkarma, ekleri depoya yazma ve sunucu sınırlarını kaldırma işleri yeni kod gerektiriyor; hazır bir paket bunları karşılamıyor.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 2 · kod ~450 satır, +0 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 1, durum 0 (adlar: "Dosya ekle" düğmesi, "ek" çipi)
- Kod: dosya 10, satır ~450, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: başlık ve not alanı kullanıcı için tek kutuda birleşir (başlığı sistem çıkarır); sınır uyarıları ve sayaçlar tümüyle kalkar; ekler ayrı bir ekran yerine kutunun altında çip olarak durur

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod orta · dosya 10→11, satır ~450→387, yeni dosya 0→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 1, terim 1, durum 0 (adlar: "Dosya ekle" düğmesi, "ek" çipi)
- Büyüyen dosya: panel/sunucu.mjs, panel/index.html, uygulama/ekran/ekran.mjs
