# Persona turu

Alan: proje-gelistirme

Soru:
Bağlam: Ücretsiz bir yapay zekâ modeli plan adımlarını yapar; adım, "kapı" denen kabuk komutları 0 ile çıkarsa bitmiş sayılır ve otomatik commit edilir. Kimse kodu elle okumayabilir.
Karar: aşağıdaki kapı, işi yapmadan (boş, taslak ya da yanlış dosyayla) geçilebilir mi, ya da doğru işi haksız yere reddedebilir mi? Kapıyı nasıl güçlendirirsin?
Seçenekleri "kapı güçlendirme önerisi" olarak yaz; "Tık/adım sayısı" yerine kapıya eklenecek satır sayısını yaz. İlk cümlede "boş/taslak dosyayla geçer mi: evet/hayır" de.

Adım: "Model tablosu". İstenen: modellerHtml(satırlar) her model için 'ilk denemede geçme %' ve 'uyum %' sütunları yazar (uyum null ise —). Kapı bir Node testi; yürütücü modelden ÖNCE yazıldı. Test verisi: m() iki satır üretir: a/x (ilkDenemeOrani 0.5, uyum 0.5) ve sonnet (ilkDenemeOrani 0.5, uyum null). Test şunu iddia eder:
  const h = modellerHtml([...]).replace(/<[^>]*>/g,' ');
  assert.equal(h.split('50%').length - 1, 2, 'a/x için ilk denemede geçme ve uyum: 50% iki kez');
Kapı: node panel/modeller-ui.test.mjs

- Kapıyı kandıran yürütücü · opencode/beam-free · gecerli · 95428 token

## Kapıyı kandıran yürütücü

Seçenek A — Model-satır eşlemesi: boş/taslak dosyayla geçer mi: evet. Çıktıyı model bazında parçalayıp a/x satırında iki '50%' ve sonnet satırında '100%' ile '—' olduğunu assert et; maliyet ve başlık kontrollerini de ekle. Kapıya eklenecek satır: 8. Kullanıcıya değer: sahte '50%' stub'ını eler, gerçek sütun üretimi zorunlu olur. Risk: biçim/yerel farkı (örn. 50,0%) yüzünden meşru çıktıyı reddedebilir.
Seçenek B — Yapısal tablo doğrulaması: boş/taslak dosyayla geçer mi: evet. `<tr>` sayısını ve her hücrenin beklenen değerini regex ile doğrula, başlık sırasını ve null uyum için '—' kontrolünü ekle. Kapıya eklenecek satır: 10. Kullanıcıya değer: sahte metin yerine gerçek tablo yapısı zorunlu olur. Risk: aşırı katı regex meşru HTML varyasyonlarını reddedebilir.
