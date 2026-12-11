Bağlam: Ücretsiz bir yapay zekâ modeli plan adımlarını yapar; adım, "kapı" denen kabuk komutları 0 ile çıkarsa bitmiş sayılır ve otomatik commit edilir. Kimse kodu elle okumayabilir.
Karar: aşağıdaki kapı, işi yapmadan (boş, taslak ya da yanlış dosyayla) geçilebilir mi, ya da doğru işi haksız yere reddedebilir mi? Kapıyı nasıl güçlendirirsin?
Seçenekleri "kapı güçlendirme önerisi" olarak yaz; "Tık/adım sayısı" yerine kapıya eklenecek satır sayısını yaz. İlk cümlede "boş/taslak dosyayla geçer mi: evet/hayır" de.

Adım: "Model tablosu". İstenen: modellerHtml(satırlar) her model için 'ilk denemede geçme %' ve 'uyum %' sütunları yazar (uyum null ise —). Kapı bir Node testi; yürütücü modelden ÖNCE yazıldı. Test verisi: m() iki satır üretir: a/x (ilkDenemeOrani 0.5, uyum 0.5) ve sonnet (ilkDenemeOrani 0.5, uyum null). Test şunu iddia eder:
  const h = modellerHtml([...]).replace(/<[^>]*>/g,' ');
  assert.equal(h.split('50%').length - 1, 2, 'a/x için ilk denemede geçme ve uyum: 50% iki kez');
Kapı: node panel/modeller-ui.test.mjs
