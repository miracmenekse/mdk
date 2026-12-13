# Kapı kuralı koşturucuda ve plan görünümünde de ortak olsun

Epic 93, `mdk-plan-onay.mjs`'e `kapiKomutlari(blok)` ekledi; plan gönderimi ve onayı tırnaksız Kapı'yı artık reddediyor. Ama Epic 93'te onaylanan iki parça, onay kancası hatası yüzünden (bkz. Epic 98) koşan story'ye girmedi:

- `mdk-adim.mjs:97` Kapı'yı hâlâ kendi satır içi regex kopyasıyla okuyor; kural iki yerde.
- Uygulamanın plan görünümü (`panel/plan-yapi.mjs` `uyarilar`) tırnaksız Kapı için uyarı göstermiyor; kullanıcı sorunu ancak gönderim reddedilince görüyor.

İstenen: `mdk-adim.mjs` `kapiKomutlari`'yı kullansın; `planYapisi` tırnaksız Kapı'lı story için "story N: Kapı komutu ters tırnak içinde olmalı" uyarısı versin (mdk-epic.mjs ile aynı ileti).

Kaynak: Epic 93 kapanışı (2026-12-13).

## Hazır çözüm
- Aranan: Kapı komutunu okuyan ortak fonksiyon. Bulunan: Epic 93'te eklenen `mdk-plan-onay.mjs` `kapiKomutlari`. Yeni kod yok; var olan fonksiyon iki yerde daha kullanılır.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~10 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 2, satır ~10, yeni dosya 1, yeni bağımlılık 0
