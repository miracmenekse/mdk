# Kapı kuralı koşturucuda ve plan görünümünde ortak (Epic 99'un yeniden açılışı)

Epic 93, `mdk-plan-onay.mjs`'e `kapiKomutlari(blok)` ekledi; plan gönderimi ve onayı tırnaksız Kapı'yı reddediyor. İki parça hâlâ eksik:

- `mdk-adim.mjs:97` Kapı'yı kendi satır içi regex kopyasıyla okuyor; kural iki yerde. Tırnaksız Kapı'da yanıltıcı "adım N için Kapı yok" diyor.
- Uygulamanın plan görünümü (`panel/plan-yapi.mjs` `uyarilar`) tırnaksız Kapı için uyarı göstermiyor.

İstenen: `mdk-adim.mjs` `kapiKomutlari`'yı kullansın (donmuş kopya modülü bulsun diye MODULLER'e `mdk-plan-onay.mjs` eklenir); `planYapisi` tırnaksız Kapı'lı story için "story N: Kapı komutu ters tırnak içinde olmalı" uyarısı versin (mdk-epic.mjs ile aynı ileti).

Kullanıcı kararı (2026-12-13): mdk-adim'de Kapı satırı var ama tırnaksızsa ileti "adım N: Kapı komutu ters tırnak içinde olmalı" (çıkış 4); hiç Kapı satırı yoksa "adım N için Kapı yok" kalır.

Neden yeniden açıldı: Epic 99'a onaylanan plan yerine daha önce gönderilmiş plan yazıldı (Epic 98 hatası); story 382 bu kararı içermiyordu ve MODULLER eksikti. Epic 99 kullanıcı tarafından iptal edildi.
