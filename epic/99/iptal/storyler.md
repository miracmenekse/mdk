# Epic 99 — iptal edilen story'ler

- [ ] 382. Koşturucu ve plan görünümü Kapı'yı ortak kuralla okur
  - Kabul: Verilen Kapı satırı tırnaksız story'li plan metni, olunca planYapisi çağrılır, beklenen uyarilar "story 20: Kapı komutu ters tırnak içinde olmalı" içerir; Verilen Kapı'sı ters tırnaklı story'li plan metni, olunca planYapisi çağrılır, beklenen uyarilar boş; Verilen Kapı satırı tırnaksız story'li PLAN.md, olunca mdk-adim.mjs koşulur, beklenen çıkış 4 ve "Kapı yok", mdk-adim.mjs kapiKomutlari'yı mdk-plan-onay.mjs'ten içe aktarır ve satır içi Kapı regex'i kalmaz
  - Kabul onayı: evet
  - Ne: `panel/plan-yapi.mjs:1-55`: `kapiKomutlari` içe aktarılır; `planYapisi` her story için Kapı satırı var ama `kapiKomutlari(blok)` boşsa `story N: Kapı komutu ters tırnak içinde olmalı` uyarısı ekler (Kapı eksik uyarısı aynen kalır). `mdk-adim.mjs:1-20,97`: `import { kapiKomutlari } from './mdk-plan-onay.mjs'`; `const KAPILAR = kapiKomutlari(blok)` ("Kapı yok" / çıkış 4 davranışı aynı).
  - Kapı: `node test/kapi-ortak.test.mjs`

