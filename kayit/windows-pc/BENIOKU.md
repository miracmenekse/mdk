# Windows PC kayıt ve ölçüm kopyası (2026-12-11)

Git dışında tutulan MDK kayıt/ölçüm dosyalarının bu makinedeki anlık kopyası.
Asıl dosyalar git'e alınmadı: `mdk-ortak.mjs` `temizGeriAl()` başarısız denemede
`git reset --hard` yapıyor, izlenen ölçüm dosyaları geri sarılırdı. Kalıcı çözüm: Epic 86.

Diğer makinede uygulamanın görmesi için (var olanların üzerine yazmaz):

    cd ~/mdk && cp -rn kayit/windows-pc/. .

Kopyayı tazelemek için kök .gitignore kuralları bu klasörü de kapsadığından `git add -f kayit` gerekir.

`epic/<no>/plan-taslak.md` = onaylanmamış plan taslakları (Epic 78'in yalnız taslağı var).
