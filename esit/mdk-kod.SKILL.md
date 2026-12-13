---
name: mdk-kod
description: MDK kod görevinde (story uygulama) yükle. Nereyi okuyacağın, kapıyı nasıl geçeceğin, ne zaman durup SORUN.md yazacağın.
---

# MDK kod yazma rehberi

Görevin: istemdeki tek story'yi uygulamak ve `- Kapı:` komutunu yeşile çevirmek.

## Çalışma sırası
1. **Önce kapıyı oku.** Kapı test dosyası story'nin gerçek tanımıdır: hangi işlevi, hangi adla, hangi argümanlarla çağırdığına ve hangi metni/çıkış kodunu beklediğine bak. `Senaryo N:` mesajları her senaryonun beklenenini söyler.
2. **Yalnız `Ne:` satırındaki `dosya:satır-aralığı`nı oku.** Dosyanın tamamını, `test/yardim.mjs`'yi ya da depo genelini tarama; gerekirse `grep -n` ile tek bir adı ara.
3. Değişikliği yap: küçük, okunur, mevcut ad ve biçime uyan kod; yeni bağımlılık yok.
4. **Yalnız kapı komutunu** çalıştır. Kırmızıysa çıktıdaki ilk `Senaryo N:` mesajına bak, onu düzelt, yeniden çalıştır.
5. Yeşil olunca dur. Regresyonu koşturucu kendisi koşar.

## Yapma
- `PLAN.md`, `test/`, `kapi/`, `*.test.*` dosyalarına dokunma; kodu teste uydurmak için testi değiştirme.
- `test/hepsi.mjs`, tam `test/mdk-adim.test.mjs`, `git push`, `git stash`, `sudo` çalıştırma.
- Kapsam dışı dosyayı "toparlamak" için değiştirme. Kod standardı dosya başına satır tavanı koyar (`standart.json`); büyük dosyaya ekleme yapıyorsan kısa tut.

## Kapı ile plan çelişirse
Tahmin yürütme. Proje köküne `SORUN.md` yaz ve dur: en çok 10 satır, çelişen iki beklenti `dosya:satır` ile ve senin önerdiğin karar.

## Önceki deneme
İstemde önceki denemenin çıktısı varsa ilk iş o hatayı düzelt; dosyalar o denemeden kalmış olabilir, baştan yazma.
