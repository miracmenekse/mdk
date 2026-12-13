# Epic 99 — Kapı kuralı koşturucuda ve plan görünümünde de ortak olsun

## Bağlam
Epic 93 `mdk-plan-onay.mjs`'e `kapiKomutlari(blok)` ekledi; plan gönderimi ve onayı tırnaksız Kapı'yı reddediyor. Onaylanan iki parça koşan story'ye girmedi (onay kancası hatası, Epic 98): `mdk-adim.mjs:97` Kapı'yı hâlâ satır içi regex kopyasıyla okuyor, plan görünümü (`panel/plan-yapi.mjs`) tırnaksız Kapı için uyarı vermiyor. Bu Epic ikisini tamamlar; ileti `mdk-epic.mjs` ile aynıdır.

## Senaryolar
1. Verilen Kapı satırı tırnaksız story'li plan metni, olunca `planYapisi(metin)` çağrılır, beklenen `uyarilar` "story 20: Kapı komutu ters tırnak içinde olmalı" içerir.
2. Verilen Kapı'sı ters tırnaklı story'li plan metni, olunca `planYapisi(metin)` çağrılır, beklenen `uyarilar` boş.
3. Verilen Kapı satırı tırnaksız story'li PLAN.md, olunca `mdk-adim.mjs <no>` koşulur, beklenen çıkış 4 ve "Kapı yok"; `mdk-adim.mjs` Kapı'yı `mdk-plan-onay.mjs`'teki `kapiKomutlari` ile okur (satır içi Kapı regex'i kalmaz).

## Story'ler

- [ ] 381. Koşturucu ve plan görünümü Kapı'yı ortak kuralla okur
  - Kabul: Verilen Kapı satırı tırnaksız story'li plan metni, olunca planYapisi çağrılır, beklenen uyarilar "story 20: Kapı komutu ters tırnak içinde olmalı" içerir; Verilen Kapı'sı ters tırnaklı story'li plan metni, olunca planYapisi çağrılır, beklenen uyarilar boş; Verilen Kapı satırı tırnaksız story'li PLAN.md, olunca mdk-adim.mjs koşulur, beklenen çıkış 4 ve "Kapı yok", mdk-adim.mjs kapiKomutlari'yı mdk-plan-onay.mjs'ten içe aktarır ve satır içi Kapı regex'i kalmaz
  - Ne: `panel/plan-yapi.mjs:1-55`: `kapiKomutlari` içe aktarılır; `planYapisi` her story için Kapı satırı var ama `kapiKomutlari(blok)` boşsa `story N: Kapı komutu ters tırnak içinde olmalı` uyarısı ekler (Kapı eksik uyarısı aynen kalır). `mdk-adim.mjs:1-20,97`: `import { kapiKomutlari } from './mdk-plan-onay.mjs'`; `const KAPILAR = kapiKomutlari(blok)` ("Kapı yok" / çıkış 4 davranışı aynı).
  - Kapı: `node test/kapi-ortak.test.mjs`

## Hazır çözüm
- Aranan: Kapı komutunu okuyan ortak fonksiyon. Bulunan: Epic 93'te eklenen `mdk-plan-onay.mjs` `kapiKomutlari`. Yeni kod yok; var olan fonksiyon iki yerde daha kullanılır.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 2, satır ~10, yeni dosya 1, yeni bağımlılık 0
