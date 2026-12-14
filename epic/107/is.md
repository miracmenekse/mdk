İptal edilen Epic, `node mdk-epic.mjs durum` çıktısında hâlâ açık iş gibi görünüyor (Epic 99: "gelistirme · sıradaki: story koştur (382)"). Planlayıcı bu çıktıya bakıp iptal edilmiş story'yi koşturmaya yönlenebilir.

Kök neden: `panel/plan.mjs:84` ayrıştırıcı `- Durum:` değeri olarak yalnız `analiz | tasarim | gelistirme` kabul ediyor; `iptal` null'a düşüyor. Bu yüzden `epicDurum` içindeki iptal dalı (`panel/plan.mjs:166`) hiç çalışmıyor. `panel/sunucu.mjs:234-241` bu açığı ham metinden ayrıca okuyarak kapatıyor; `mdk-epic.mjs:496` durum süzgeci ise yalnız 'tamamlandi'yı dışarıda bırakıyor.

İstenen:
- Ayrıştırıcı `- Durum: iptal` satırını tanısın; `epicDurum` iptal Epic için 'iptal' dönsün.
- `mdk-epic.mjs durum` iptal Epic'leri listelemesin (`durum <no>` ile tek Epic istenirse "iptal" yazsın).
- Diğer durumlar (analiz, tasarim, gelistirme, tamamlandi) değişmesin.

Önerilen story (tek story, ~10 satır):
- Kabul: Verilen "- Durum: iptal" satırlı ve açık story'li Epic, olunca parse + epicDurum çağrılır, beklenen 'iptal'; Verilen aynı PLAN.md, olunca node mdk-epic.mjs durum koşulur, beklenen çıktıda o Epic yok; Verilen "- Durum: tasarim" satırlı Epic, olunca epicDurum çağrılır, beklenen 'tasarim'
- Ne: `panel/plan.mjs:84` kabul edilen Durum değerlerine 'iptal' eklenir. `mdk-epic.mjs:496` durum süzgeci 'iptal' Epic'leri de dışarıda bırakır.
- Kapı: `node test/epic-durum-iptal.test.mjs`
