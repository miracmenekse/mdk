# Senaryo kapısı (strateji sırası 1)

## Amaç
Kapı (test), kullanıcının sade dille onayladığı davranış senaryolarından türesin. Model kapıyı kendi kafasına göre yazmasın. Kanıt: TDFlow'da testleri insan yazınca ajan başarısı %94,3, ajan kendisi yazınca %69,8 (`strateji/katmanlar.md`).

## Kapsam
1. Story'nin `- Kabul:` satırındaki her `;` parçası bir senaryodur. Biçimi "Verilen …, olunca …, beklenen …" olur; spec-kit'in Acceptance Scenarios alanına ve Gherkin'in Given/When/Then kalıbına eşlenebilir.
2. PLAN başında `Kabul onayı: zorunlu` varsa:
   - Onaylanmamış story koşmaz; bu zaten `mdk-adim`'de vardı, artık `mdk-rol kodcu`'da da olacak.
   - Kapı dosyası her senaryo için `Senaryo N` etiketli en az bir vaka içermek zorunda; senaryo dışı numara olamaz. Kapsamayan kapıyla story koşmaz.
   - Kapıyı model üretiyorsa, istemine numaralı senaryolar girer ve kapsamayan kapı reddedilir (`kapi_senaryo`).
3. Onay yolları:
   - Panelde story kartındaki "Kabul onayla" düğmesi (zaten var).
   - Kullanıcı sohbette onaylarsa planlayıcı `- Kabul onayı: evet` yazar. Kullanıcı onaylamadan planlayıcı bunu kendi yazamaz.

Sınır: etiket denetimi yalnız her senaryonun bir test vakası olduğunu gösterir. Vakanın davranışı gerçekten sınayıp sınamadığını göstermez; o iş hakemin ve incelemenin.

## Hazır çözüm
- Aranan: kabul senaryosu biçimi ve senaryodan test türetme.
- Bulunanlar:
  - spec-kit "Acceptance Scenarios" (Given/When/Then)
  - Gherkin/Cucumber
  - TDFlow (insan testleri)
  - MDK'nın kendi `Kabul onayı: zorunlu` düzeni ve panel onay düğmesi (Epic 4x, hazır)
- Neden yetmedi: spec-kit ve Gherkin biçimi verir, ama koşturucuya bağlı bir onay ve kapsama denetimi vermez. Cucumber ise ayrı bir çalışma zamanı ve bağımlılık ister. Biçim spec-kit'ten alındı; onay MDK'da zaten vardı; eksik olan yalnız kapsama denetimi ve kodcu yolunda zorlama.
