# geri kalan işlerin tamamını bitirelim.



Kaynak: yapılacaklar #15 (panelden).

## Hazır çözüm
- **Aranan:** masaüstü uygulamasından CLI işçisi koşturup canlı durumunu gösteren, kota dolunca açılış saatine kadar bekletip kendiliğinden sürdüren hazır bir iş sırası; eski web ekranlarını uygulamaya taşımak için hazır bileşenler.
- **Bulunanlar:**
  - Koşu: Orca (`mdk-orca.mjs`) işçiyi yönetiyor ama kota bitince durdurup çıkış 6 dönüyor, sırası ve kendiliğinden sürmesi yok. `mdk-adim.mjs` zaten tek koşu birimi, `durum.json` ve SSE `/olay` canlı veriyi taşıyor.
  - Kota: `mdk-hata.mjs` `yenilenme` açılış saatini zaten çıkarıyor.
  - Ekranlar: `panel/ciz.mjs` HTML'i saf işlevlerle üretiyor ve API'ler hazır.
  - Genel kuyruk kütüphaneleri (BullMQ, p-queue) bağımlılık getiriyor; proje kuralı yalnız Node yerleşik modüllerine izin veriyor.
- **Neden yetmedi:** eksik olan bağlama kodu. Gerekenler: (1) saati zaman olarak saklamak, (2) uygulama içinde tek koşulu sıralı bir yönetici, (3) var olan API ve HTML üreticilerinin uygulama ekranlarına bağlanması. Var olan parçalar yeniden kullanılır, yalnız köprüler yazılır.
