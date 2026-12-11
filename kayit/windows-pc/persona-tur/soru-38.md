Bağlam: Ücretsiz modeller plan adımlarını yapar; adım, kapı komutları 0 ile çıkarsa geçer. Model kapıyı geçemezse ya da token bütçesini (adım başına 300k) aşarsa sıradaki modele, hepsi kalırsa ücretli yedek ajana (kodcu) devredilir. Plan yazılırken bir adımın "çok büyük, bölünmeli" olduğunu önceden söyleyen basit bir ölçüt aranıyor.
Veri (kota sessizliği çıkarıldı; 9-30 arası adımlarda ücretsiz model hiç gerçekten çalışmadı, bu yüzden zorluk sinyali taşımazlar):
adım | gerçek başarısız deneme | token (bin) | "Ne" metni karakter | adımda adı geçen dosya | kapı sayısı | kodcuya devir
4 | 1 | 139 | 589 | 1 | 1 | -
7 | 0 | 730 | 427 | 2 | 1 | -
31 | 0 | 587 | 2051 | 2 | 2 | -
40 | 1 | 620 | 1160 | 5 | 3 | evet
41 | 1 | 696 | 1397 | 3 | 3 | evet
42 | 0 | 607 | 988 | 4 | 3 | -
43 | 2 | 1136 | 406 | 2 | 2 | -
44 | 1 | 1040 | 1994 | 6 | 2 | evet
47 | 0 | 3055 | 2708 | 5 | 3 | -
48 | 1 | 1179 | 3716 | 6 | 2 | evet
49-52 | 0 | 145-258 | 308-562 | 1-2 | 1 | -
53 | 0 | 631 | 693 | 3 | 1 | -
54 | 0 | 995 | 1006 | 2 | 1 | -
55-56 | 0 | 293-416 | 457-861 | 2 | 1 | -
57 | 0 | 757 | 736 | 2 | 2 | -
58 | 5 | 1322 | 2066 | 2 | 2 | evet
Karar: hangi tek ölçüt (ya da iki ölçütün birleşimi) ve hangi eşik, adımı yazarken "böl" uyarısı versin? Plan yazarken elde olan yalnız Ne metni, dosya sayısı ve kapı sayısıdır (token ve deneme sonradan ölçülür). Seçeneklerde "Tık/adım sayısı" yerine eşiği yaz; eşiği yukarıdaki veriye uygulayınca kaç sorunlu adımı yakaladığını ve kaç yanlış alarm verdiğini yaz.
