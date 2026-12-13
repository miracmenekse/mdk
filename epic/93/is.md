# Plan onayı tırnaksız Kapı satırını reddetsin

`mdk-plan-onay.mjs planStoryleri` Kapı satırını `- Kapı: <herhangi metin>` olarak kabul ediyor; koşturucu `mdk-adim.mjs:97` ise yalnız ters tırnak içindeki komutu (`- Kapı: \`…\``) okuyor. Epic 80'de tırnaksız plan onaylandı, "Koştur" 367–369'u başlattı ve hepsi "adım N için Kapı yok" ile çıkış 4 verdi; düzeltme onay sonrası PLAN.md elle düzenlemesi gerektirdi.

İstenen: plan-gonder ve plan-onay, komutu ters tırnak içinde olmayan Kapı satırını açık bir iletiyle reddetsin (koşturucuyla aynı kural, tek yerde).

Kaynak: Epic 80 koşu hatası (2026-12-12).

## Hazır çözüm
- **Ne arandı:** plan doğrulamasında Kapı biçimi denetimi.
- **Ne bulundu:** `mdk-epic.mjs` yalnız Kapı satırının var olup olmadığına bakıyor. Koşturucunun ters tırnak regex'i `mdk-adim.mjs:97`'de.
- **Neden yetmedi:** iki taraf farklı kural uyguluyor, bu yüzden biçim hatası ancak koşuda görülüyor.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~25 satır, +0 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok)
- Kod: dosya 2, satır ~25, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: yeni kural yok; koşturucunun kuralı onay anına taşınır.
