# Kapı kuralı koşturucuda ve plan görünümünde ortak (Epic 99'un yeniden açılışı)

Epic 93, `mdk-plan-onay.mjs`'e `kapiKomutlari(blok)` ekledi; plan gönderimi ve onayı tırnaksız Kapı'yı reddediyor. İki parça hâlâ eksik:

- `mdk-adim.mjs:97` Kapı'yı kendi satır içi regex kopyasıyla okuyor; kural iki yerde. Tırnaksız Kapı'da yanıltıcı "adım N için Kapı yok" diyor.
- Uygulamanın plan görünümü (`panel/plan-yapi.mjs` `uyarilar`) tırnaksız Kapı için uyarı göstermiyor.

İstenen: `mdk-adim.mjs` `kapiKomutlari`'yı kullansın (donmuş kopya modülü bulsun diye MODULLER'e `mdk-plan-onay.mjs` eklenir); `planYapisi` tırnaksız Kapı'lı story için "story N: Kapı komutu ters tırnak içinde olmalı" uyarısı versin (mdk-epic.mjs ile aynı ileti).

Kullanıcı kararı (2026-12-13): mdk-adim'de Kapı satırı var ama tırnaksızsa ileti "adım N: Kapı komutu ters tırnak içinde olmalı" (çıkış 4); hiç Kapı satırı yoksa "adım N için Kapı yok" kalır.

Neden yeniden açıldı: Epic 99'a onaylanan plan yerine daha önce gönderilmiş plan yazıldı (Epic 98 hatası); story 382 bu kararı içermiyordu ve MODULLER eksikti. Epic 99 kullanıcı tarafından iptal edildi.

## Hazır çözüm
- Aranan: Kapı komutu çıkarımı için ortak işlev; bulunan: `mdk-plan-onay.mjs:44` `kapiKomutlari(blok)` (Epic 93, `test/kapi-tirnak.test.mjs` ile sınanmış), `mdk-epic.mjs:343` hazır ileti metni. Yeni işlev yazılmaz, yalnız iki tüketici ona bağlanır.
- Aranan: plan görünümünde uyarı gösterimi; bulunan: `planKartlariHtml` `uyarilar` dizisini zaten çiziyor (`test/uygulama-plan-gorunum.test.mjs:84`); arayüz değişikliği gerekmez.
- Aranan: donmuş kopyada bağımlılıklar; bulunan: `mdk-plan-onay.mjs`'in bağımlılıkları (`mdk-senaryo.mjs`, `mdk-fsm.mjs`) MODULLER'de zaten var; yalnız modülün kendisi eklenir.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~10 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; plan görünümünde yeni bir uyarı metni)
- Kod: dosya 2, satır ~10, yeni dosya 1 (kapı testi), yeni bağımlılık 0
- Sadeleştirme: mdk-adim.mjs:97 regex kopyası kaldırılır; Kapı kuralı tek yerde (kapiKomutlari)

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 2→1, satır ~10→8, yeni dosya 1→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; plan görünümünde yeni bir uyarı metni)
- Büyüyen dosya: mdk-adim.mjs
