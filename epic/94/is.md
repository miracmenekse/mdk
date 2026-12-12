# paralel koşularını sınırı model seçimi ile ilgil olmamalı eğer paralel…

paralel koşularını sınırı model seçimi ile ilgil olmamalı eğer paralel yapılabiliyorsa paralel yapacak, eğer pararlel yapamıyorsa yok. modellerde seçtiğim şey 1.model fail alırsa hangi modele geçeceği. bunu düzeltiyoruz şimdi

Kaynak: yapılacaklar #41 (panelden).

## Kararlar
- 2026-12-12 23:29 · onay

## Hazır çözüm
- **Onaydan sonra, koşudan önce planlayıcının yapacakları:** Eski davranışı sınayan testleri, koddan önce ve sonra yeşil kalacak biçimde ayıklarım. Bunu `gelistir` öncesi ayrı bir commit'te yaparım.
  - `test/mdk-bagimsiz.test.mjs:163-178`: `paralelTavan` vakası ve içe aktarımı silinir. Kalmazsa 372 sonrası hızlı regresyon kırmızı olur.
  - `kosuYoneticisi(...)` çağrıları: her birine, planının bugünkü model sayısına eşit açık bir `tavan: () => N` eklenir. N, `Görev kod` ∪ `eskale` sayısıdır; o yoksa `Modeller`, o da yoksa 1. Şimdi bilinmeyen parametre yok sayılır, 372'den sonra aynı sınır açıkça verilir; iki hâlde de yeşil kalır.
    - Dosyalar: `test/uygulama-kosu-paralel.test.mjs` (185, 296, 382, 426, 503, 595, 658; Senaryo 1'deki tavan=2 sınaması böylece korunur), `test/uygulama-kosu.test.mjs` (195-496 arası 10 çağrı), `test/kosu-durdur-no.test.mjs` (88, 142), `test/mdk-uzlas.test.mjs:88`, `test/uygulama-otonom.test.mjs:50` (`olusur`).
    - `test/uygulama-kosu-paralel-ekran.test.mjs` ve `test/ana-kopya-kosu-yok.test.mjs`: tavana bağımlılık var mı, okunup gerekirse aynı yolla sabitlenir.
    - Commit'ten önce bu dosyalar tek tek koşulur, yeşil olmalı.
  - `test/mdk-adim.test.mjs:190-206`: `kilit_bekle`, `kilit_ikinci`, `kilit_tavan` vakaları ve varsayılan listedeki adları silinir. Yavaş testtir, tam `hepsi.mjs`'te kırılırdı.
- **Örnek kod (372):**
  ```js
  // uygulama/ayar.mjs
  const t = Number(veri?.paralelTavan);
  paralelTavan: Number.isInteger(t) && t > 0 ? t : 5,
  // uygulama/kosu.mjs — parametre: tavan = () => 5,
  const sinir = Number(tavan()) || 5;
  const secilenler = baslatilabilir(plan, sira, [...calisanlar.keys()], sinir);
  ```
- **Örnek kod (373, mdk-adim.mjs):** `while (aday.length) { for (const m of aday) { …deneme… if (durdu === 'sorun') break; } if (!eskaleDenendi && !SAGLAYICI && durdu !== 'sorun' && ESKALE.length) { …aday = ESKALE; continue; } break; }`. İç deneme gövdesi (357-547) aynen kalır, yalnız `kilitBirak` satırları gider.
- **Koşu:** `node mdk-epic.mjs gelistir 94` → `node mdk-paralel.mjs 372 373`.
- **Epic sonunda planlayıcı:**
  - `CLAUDE.md` "Paralel" maddesindeki "tavan = Görev kod ∪ Görev eskale model sayısı" ifadesi "tavan = ayar.json `paralelTavan` (varsayılan 5)" olur.
  - Çıkış kodlarından 8 kalkar.
  - `docs/gunluk.md`'ye gerekçe notu yazılır: kilit kotayı yaymak içindi, kota akışı çıkış 6 ile duruyor.
  - `uygulama/kosu.mjs`'deki çıkış 8 işleme dalı zararsızdır, ayrı sadeleştirmeye bırakılır.
- **Doğrulama:**
  - Kapılar ve `HEPSI_HIZLI=1 node test/hepsi.mjs` koşturucu içinde koşar.
  - Push öncesi tam `node test/hepsi.mjs` yeşil olmalı.
  - Elle deneme: masaüstü uygulamasında tek modelli planla 3 bağımsız story koşturulur; üçünün aynı anda "koşuyor" göründüğü izlenir.
- **Kapsam dışı:** Ayarlar ekranı (kullanıcının ayrı Epic'i). `paralelTavan` şimdilik yalnız `ayar.json`'dan değişir.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~65 satır, +0 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: ayar.json `paralelTavan` alanı, ekransız)
- Kod: dosya 5, satır ~65, yeni dosya 0, yeni bağımlılık 0 (`uygulama/ayar.mjs`, `uygulama/kosu.mjs`, `uygulama/ana.mjs`, `mdk-bagimsiz.mjs`, `mdk-adim.mjs`; ~20 eklenen, ~45 silinen)
- Sadeleştirme: model kilidi bekleme döngüsü ve çıkış 8 yolu kalkar; paralellik tek kurala (bağımsızlık + sabit tavan) iner.
