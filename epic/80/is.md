# Persona tartışmasını uygulamada uçtan uca deneyimleyebilmek

Kullanıcı persona tartışmasını hiç deneyimleyemedi. `mdk-epic.mjs tartis` ve `persona/takim.json` var, Epic belgesinde "Tartışma" bölümü çiziliyor, ama uygulamadan başlatma, izleme ve sonucuna karar verme akışı denenmedi.

İstenen:
- Epic ekranından ya da Pano'dan bir Epic için persona tartışması başlatılabilsin (persona seçimi ve gerekçesiyle).
- Tartışma turları canlı izlenebilsin; bitince çözüm özeti ve tahmini story listesi belgede görünsün.
- Onay / red / yorum kararları tartışmanın sonucuna bağlansın (onay gelmeden story yazılmaz).
- İlk gerçek deneme bu Epic'in kendisi üzerinde yapılabilir.

Kaynak: Epic 77 yorumu (uygulamadan, 2026-12-11).

## Hazır çözüm
- **Ne arandı:** depoda tartışma başlatma, izleme ve ağırlık için var olan parçalar.
- **Ne bulundu:**
  - `epic-tartis.mjs` (3 tur, ilerledikçe json yazar, `--odak` ×3 ağırlık ve emniyet kuralı).
  - `mdk-epic tartis` ve `karar`.
  - `panel/sunucu.mjs` `planOnayAl` ve `altSurec`: alt süreçle mdk-epic koşturma kalıbı. Yeni uçlar bunu kopyalar.
  - `/api/karar` → is.md `## Kararlar`. Yeniden tartışmada not, personalara is.md üzerinden kendiliğinden ulaşır.
  - `plan-gorunum.mjs` `tartismaHtml` (balonlar) ve `epic.mjs` `cozumAyristir` / `epicKararHtml` (özet, story'ler, onay düğmeleri).
  - Persona listesi `/api/durum` `personaTakim`.
- **Neden yetmedi:**
  - Başlatma ucu ve formu yok.
  - Canlı okuma PLAN alanına bağlı, alan ise sonradan yazılıyor.
  - Ağırlık tek personaya ×3 ile sınırlı.
  - Onay kararı `karar` komutuna bağlanmıyor ve `plan-gonder` onayı denetlemiyor.
  - FSM yeniden tartışmaya izin vermiyor.
  - Çıktı biçimi uzun.
- **Dış araç yok;** yeni bağımlılık eklenmez.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 5 · kod ~700 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 3, terim 1, durum 1 (adlar: −/+ çarpan düğmeleri, Personalarla tartıştır / Yeniden tartıştır; terim: çarpan; durum: tartışma sürüyor)
- Kod: dosya 9, satır ~700, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: persona seçimi ayrı onay kutusu değil, ×0 çarpanı. `--persona` ve `--odak` ağırlığa çevrilir, tek kavram kalır. Sonuç beş başlıktan üç ana bölüme iner. Yüzde hesabı epic-tartis'te ve tartis-form'da küçük bir kopya olarak kalır (tarayıcı modülü kökten içe aktaramaz).
