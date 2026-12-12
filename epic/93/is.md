# Plan onayı tırnaksız Kapı satırını reddetsin

`mdk-plan-onay.mjs planStoryleri` Kapı satırını `- Kapı: <herhangi metin>` olarak kabul ediyor; koşturucu `mdk-adim.mjs:97` ise yalnız ters tırnak içindeki komutu (`- Kapı: \`…\``) okuyor. Epic 80'de tırnaksız plan onaylandı, "Koştur" 367–369'u başlattı ve hepsi "adım N için Kapı yok" ile çıkış 4 verdi; düzeltme onay sonrası PLAN.md elle düzenlemesi gerektirdi.

İstenen: plan-gonder ve plan-onay, komutu ters tırnak içinde olmayan Kapı satırını açık bir iletiyle reddetsin (koşturucuyla aynı kural, tek yerde).

Kaynak: Epic 80 koşu hatası (2026-12-12).
