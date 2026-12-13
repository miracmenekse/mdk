# Kapı kuralı koşturucuda ve plan görünümünde de ortak olsun

Epic 93, `mdk-plan-onay.mjs`'e `kapiKomutlari(blok)` ekledi; plan gönderimi ve onayı tırnaksız Kapı'yı artık reddediyor. Ama Epic 93'te onaylanan iki parça, onay kancası hatası yüzünden (bkz. Epic 98) koşan story'ye girmedi:

- `mdk-adim.mjs:97` Kapı'yı hâlâ kendi satır içi regex kopyasıyla okuyor; kural iki yerde.
- Uygulamanın plan görünümü (`panel/plan-yapi.mjs` `uyarilar`) tırnaksız Kapı için uyarı göstermiyor; kullanıcı sorunu ancak gönderim reddedilince görüyor.

İstenen: `mdk-adim.mjs` `kapiKomutlari`'yı kullansın; `planYapisi` tırnaksız Kapı'lı story için "story N: Kapı komutu ters tırnak içinde olmalı" uyarısı versin (mdk-epic.mjs ile aynı ileti).

Kaynak: Epic 93 kapanışı (2026-12-13).
