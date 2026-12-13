# Epic 93 — Plan onayı tırnaksız Kapı satırını reddetsin

## Bağlam
`planStoryleri` tırnaksız Kapı satırını kabul ediyor, ama koşturucu (`mdk-adim.mjs:97`) yalnız ters tırnaklı komutu okuyor. Epic 80'deki onaylı plan bu yüzden koşamadı. Kural tek yerde olsun: plan gönderimi ve plan onayı, koşturucuyla aynı regex'i kullanıp tırnaksız satırı reddetsin.

## Senaryolar
1. Verilen tırnaksız Kapı satırlı plan, olunca plan gönderilir, beklenen çıkış 1 ve "Kapı komutu ters tırnak içinde olmalı".
2. Verilen ters tırnaklı Kapı satırlı plan, olunca plan gönderilir, beklenen çıkış 0.

## Story'ler

- [ ] 378. Plan gönderimi ve onayı tırnaksız Kapı'yı reddeder
  - Kabul: Verilen Kapı satırı tırnaksız `node test/a.test.mjs` olan story'li plan, olunca mdk-epic plan-gonder koşar, beklenen çıkış 1 ve stderr'de "Kapı komutu ters tırnak içinde olmalı"; Verilen aynı tırnaksız plan, olunca mdk-epic onay komutu dosyayla koşar, beklenen çıkış 1 ve PLAN.md değişmez; Verilen Kapı komutu ters tırnak içinde olan plan, olunca mdk-epic plan-gonder koşar, beklenen çıkış 0; Verilen tırnaksız Kapı satırlı blok, olunca kapiKomutlari çağrılır, beklenen boş dizi; Verilen iki ters tırnaklı Kapı satırlı blok, olunca kapiKomutlari çağrılır, beklenen iki komut.
  - Ne:
    - `mdk-plan-onay.mjs:1-45`: `kapiKomutlari(blok)` dışa aktarılır. Regex `mdk-adim.mjs:97` ile aynıdır: `/^\s*- Kapı: \x60([^\x60]+)/gm` (\x60 = ters tırnak).
    - `mdk-epic.mjs:340-345` (plan gönderme ve onay story döngüsü): `!s.kapi` denetiminden sonra `kapiKomutlari(s.blok).length === 0` ise şu hata verilir: `story ${s.no}: Kapı komutu ters tırnak içinde olmalı`.
  - Kapı: `node test/kapi-tirnak.test.mjs`

## Hazır çözüm
- **Ne arandı:** plan doğrulamasında Kapı biçimi denetimi.
- **Ne bulundu:** `mdk-epic.mjs` yalnız Kapı satırının var olup olmadığına bakıyor. Koşturucunun ters tırnak regex'i `mdk-adim.mjs:97`'de.
- **Neden yetmedi:** iki taraf farklı kural uyguluyor, bu yüzden biçim hatası ancak koşuda görülüyor.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
- Kod: dosya 2, satır ~25, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: yeni kural yok; koşturucunun kuralı onay anına taşınır.
