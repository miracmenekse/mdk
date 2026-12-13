# Epic 100 — Kapı kuralı koşturucuda ve plan görünümünde ortak

## Bağlam
Epic 93, `mdk-plan-onay.mjs:44` içine `kapiKomutlari(blok)` ekledi; `mdk-epic.mjs:343` plan gönderimi/onayında tırnaksız Kapı'yı "story N: Kapı komutu ters tırnak içinde olmalı" iletisiyle reddediyor. Onaylanan iki parça koşan story'ye girmedi:
- `mdk-adim.mjs:97` Kapı'yı hâlâ kendi satır içi regex kopyasıyla okuyor (kural iki yerde). Tırnaksız Kapı'da da yanıltıcı "adım N için Kapı yok" diyor.
- `panel/plan-yapi.mjs` `planYapisi` yalnız "Kapı eksik" uyarısı veriyor; tırnaksız Kapı'yı kullanıcı ancak gönderim reddedilince görüyor. (Uyarılar arayüzde zaten `planKartlariHtml` ile gösteriliyor; arayüz kodu değişmez.)

Kullanıcı kararı (2026-12-13): mdk-adim'de Kapı satırı var ama tırnaksızsa ileti ortak kurala uyar: "adım N: Kapı komutu ters tırnak içinde olmalı" (çıkış 4 aynı). Hiç Kapı satırı yoksa "adım N için Kapı yok" kalır.

Tek story: iki değişiklik de birkaç satır (~30 satırdan küçük parça komşusuna katılır kuralı), aynı kuralın iki tüketicisi, tek kapı.

## Senaryolar
1. Verilen Kapı satırı ters tırnaksız olan story içeren plan metni, olunca `planYapisi` çağrılır, beklenen `uyarilar` "story N: Kapı komutu ters tırnak içinde olmalı" içerir ve o story için "Kapı eksik" içermez.
2. Verilen biri Kapı satırı hiç olmayan, biri ters tırnaklı Kapı'lı iki story, olunca `planYapisi` çağrılır, beklenen yalnız ilk story için "story N: Kapı eksik" uyarısı, ikinci story için hiç uyarı yok.
3. Verilen geçici depoda PLAN.md'de tırnaksız Kapı'lı açık story (Yürütücü: opencode), olunca `MDK_ANA_KOPYA=1 node mdk-adim.mjs N` koşulur, beklenen çıkış 4, çıktıda "adım N: Kapı komutu ters tırnak içinde olmalı", donmuş kopyada (`.mdk-log/donmus/mdk-plan-onay.mjs`) modül bulunur ve model çağrılmaz.

## Story'ler

- [ ] 383. Kapı kuralı mdk-adim ve plan görünümünde kapiKomutlari ile ortak
  - Kabul: Verilen Kapı satırı ters tırnaksız story içeren plan metni, olunca planYapisi çağrılır, beklenen uyarilar "story N: Kapı komutu ters tırnak içinde olmalı" içerir ve o story için "Kapı eksik" içermez; Verilen biri Kapı satırı olmayan biri ters tırnaklı Kapı'lı iki story, olunca planYapisi çağrılır, beklenen yalnız ilk story için "story N: Kapı eksik", ikincisi için uyarı yok; Verilen geçici depoda tırnaksız Kapı'lı açık story, olunca MDK_ANA_KOPYA=1 ile mdk-adim.mjs N koşulur, beklenen çıkış 4, çıktıda "adım N: Kapı komutu ters tırnak içinde olmalı" ve .mdk-log/donmus/mdk-plan-onay.mjs var
  - Ne: `mdk-adim.mjs:22-24` MODULLER listesine `mdk-plan-onay.mjs` eklenir (donmuş kopya modülü bulsun); `mdk-adim.mjs:36-38` yanına `const { kapiKomutlari } = await import('./mdk-plan-onay.mjs');`; `mdk-adim.mjs:97-98` satır içi regex yerine `const KAPILAR = kapiKomutlari(blok);`, boşsa: blokta `/^\s*- Kapı:/m` satırı varsa `adım ${N}: Kapı komutu ters tırnak içinde olmalı`, yoksa `adım ${N} için Kapı yok`; ikisi de çıkış 4. `panel/plan-yapi.mjs:3` importa `kapiKomutlari` eklenir; `panel/plan-yapi.mjs:46-53` `planYapisi` uyarı döngüsü `planStoryleri` sonucunun `blok`'unu kullanır: Kapı satırı yoksa `story N: Kapı eksik`, varsa ve `kapiKomutlari(blok)` boşsa `story N: Kapı komutu ters tırnak içinde olmalı` (mdk-epic.mjs:343 ile aynı ileti). Dönen yapının diğer alanları değişmez.
  - Kapı: `node test/kapi-ortak.test.mjs`

## Hazır çözüm
- Aranan: Kapı komutu çıkarımı için ortak işlev; bulunan: `mdk-plan-onay.mjs:44` `kapiKomutlari(blok)` (Epic 93, `test/kapi-tirnak.test.mjs` ile sınanmış), `mdk-epic.mjs:343` hazır ileti metni. Yeni işlev yazılmaz, yalnız iki tüketici ona bağlanır.
- Aranan: plan görünümünde uyarı gösterimi; bulunan: `planKartlariHtml` `uyarilar` dizisini zaten çiziyor (`test/uygulama-plan-gorunum.test.mjs:84`); arayüz değişikliği gerekmez.
- Aranan: donmuş kopyada bağımlılıklar; bulunan: `mdk-plan-onay.mjs`'in bağımlılıkları (`mdk-senaryo.mjs`, `mdk-fsm.mjs`) MODULLER'de zaten var; yalnız modülün kendisi eklenir.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; plan görünümünde yeni bir uyarı metni)
- Kod: dosya 2, satır ~10, yeni dosya 1 (kapı testi), yeni bağımlılık 0
- Sadeleştirme: mdk-adim.mjs:97 regex kopyası kaldırılır; Kapı kuralı tek yerde (kapiKomutlari)

## Doğrulama
- `node test/kapi-ortak.test.mjs` (kapı), `node test/plan-yapi.test.mjs`, `node test/kapi-tirnak.test.mjs` yeşil kalır (koşturucu hızlı regresyonla da sınar).
- Push öncesi tam `node test/hepsi.mjs`.
