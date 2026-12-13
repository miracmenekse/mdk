# Yürütücüye proje kuralları: AGENTS.md'ye bağlı kalmadan her kullanıcıya ve her yürütücüye ulaşsın

## Sorun
Story 385 iki kez aynı nedenle düştü: koşturucu modülleri donmuş kopya dışındaki bir dosyayı import edince 13 regresyon testi kırıldı. Bu bilgiyi planlayıcı, kök dizindeki `AGENTS.md`'ye yazarak yürütücüye iletti (commit 313fccb, d9715c6). Üçüncü koşu geçti.

Ama bu yol MDK'nın bir özelliği değil, tesadüfen çalışan bir kanal:
- `AGENTS.md`'yi yalnız opencode kendiliğinden okuyor. Cursor, Antigravity ve `kodcu` (Claude) yürütücülerinin okuyacağının garantisi yok. Yürütücü değişince kural sessizce kaybolur.
- MDK'yı kendi projesinde kullanan biri bu mekanizmadan habersiz. Planlayıcı onun projesinde bir tuzak bulduğunda kuralı nereye yazacağı ve yürütücüye nasıl ulaşacağı tanımlı değil.
- Kuralın yürütücüye gerçekten ulaştığını doğrulayan bir şey yok: istemde görünmüyor, metrikte de iz bırakmıyor.
- Uygulama bu kuralları göstermiyor, kullanıcı düzenleyemiyor.

Bugün yürütücüye bilgi götüren kanallar dağınık:
- `yurutucu-kurallar.md`: MDK'nın genel kuralları; koşturucu isteme ekliyor.
- PLAN.md başındaki `Kurallar` bloğu (`mdk-adim.mjs:238` `PROJE_KURAL`): isteme giriyor, ama PLAN.md'de duruyor. Uygulama oturumunda koruma kancası PLAN.md'yi düzenletmiyor.
- `esit/AGENTS.md`: `mdk-esitle` ile `~/.config/opencode`'a kuruluyor; yalnız opencode için ve makine geneli.
- Kök `AGENTS.md`: projeye özgü; yalnız opencode okuyor.
- Epic 101 story 386 ile gelecek `esit/mdk-kapi|mdk-kod.SKILL.md` rehberleri: MDK geneli, isteme giriyor.

## İstenen
Projeye özgü yürütücü kuralları MDK'nın birinci sınıf bir parçası olsun:
1. Her projede tek ve belli bir yerde dursun.
2. Koşturucu, yürütücü fark etmeksizin (opencode, cursor, agy, kodcu) bu kuralları isteme kendisi eklesin.
3. Planlayıcı uygulama oturumunda da bu kuralları yazabilsin; kullanıcı uygulamada görüp düzenleyebilsin.
4. Kök `AGENTS.md`'de bugün bulunan iki kural (donmuş kopya ve import yönü; yeni modülün `MODULLER`'e eklenip dinamik import edilmesi) yeni yere taşınsın.
5. Kuralların isteme girdiği doğrulanabilsin (örneğin metrikte ya da istem kaydında iz).

## Değerlendirilecek sorular
- Kaynak dosya ne olsun: kök `AGENTS.md`'yi kaynak kabul edip her yürütücüye istemle mi verelim, yoksa PLAN.md `Kurallar` bloğu ya da yeni bir dosya mı (ör. `.mdk/kurallar.md`)?
- `Kurallar` bloğu ile proje kuralları birleşsin mi, ayrı mı kalsın?
- Bağlam bütçesi: kurallar büyüdükçe istem şişer. Bir tavan mı konsun, yoksa yalnız story'nin `Ne:` dosyalarına ilişkin kurallar mı seçilsin?
- MDK'nın kendi geliştirme kuralları (bu depo) ile MDK'yı kullanan projelerin kuralları nasıl ayrılsın?

## Hazır çözüm
- Aranan: projeye özgü kuralları her yürütücüye ileten mevcut düzenek.
- Bulunan: PLAN.md `Kurallar` bloğu her isteme giriyor (`mdk-adim.mjs:238`, `:367`; kapı istemine `projeKural`). Kök `AGENTS.md`'yi yalnız opencode okuyor. `esit/` + `mdk-esitle` makine geneli kurulum yapıyor.
- Neden yetmedi: `Kurallar` bloğu PLAN.md içinde ve uygulama oturumunda düzenlenemiyor. `AGENTS.md` yürütücüye bağlı. `esit/` projeye özgü değil.
