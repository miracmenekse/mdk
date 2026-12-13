# Onay kancası, ExitPlanMode'daki planı değil bekleyen gönderilmiş planı yazıyor

Belirti: Epic 93'te kullanıcı ExitPlanMode'da 4 dosyalık, 4 senaryolu bir planı onayladı (story 378). PLAN.md'ye ise bir gün önce `mdk_plan_gonder` ile gönderilmiş, 2 dosyalık, 5 senaryolu farklı bir plan yazıldı. Kanca "1 story yazıldı" diyerek başarılı döndü, uyarı vermedi.

Kanıt (Epic 93):
- 033b81b epic 93: plan gönderildi (olay seq 1494 plan_gonderildi, planOzet 5cb5965d…)
- 089362c epic 93: plan onayı (olay seq 1632 plan_onaylandi { storyler: [378] })
- epic/93/plan.md = gönderilmiş eski plan (yazılan bu); epic/93/plan-taslak.md = ExitPlanMode'da onaylanan plan (yazılmayan bu).

Kök neden (doğrulandı): `mdk-plan-kanca.mjs:78-80`. `gonderimBekliyor()` Epic'te `planOzet` görürse ExitPlanMode metnini okumadan `mdk-epic.mjs`'in onay komutunu dosyasız çağırıyor. Başarı iletisi hangi planın yazıldığını söylemiyor.

İstenen:
- Bekleyen gönderim varken ExitPlanMode metni de varsa ve ikisi farklıysa kanca onayı reddetsin (çıkış 2), PLAN.md değişmesin. İleti iki planın farklı olduğunu söylesin ve seçenek sunsun: planı yeniden göndermek ya da gönderimi geri çekmek.
- Metinler aynıysa (ya da ExitPlanMode boşsa) bugünkü davranış sürsün.
- Başarı iletisi kaynağı söylesin ("gönderilmiş plan" / "ExitPlanMode planı").

Senaryolar:
1. Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode farklı plan B ile onaylanır, beklenen çıkış 2, PLAN.md değişmez, iletide "farklı" geçer.
2. Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode aynı plan A ile onaylanır, beklenen çıkış 0 ve A yazılır.
3. Verilen bekleyen gönderim yok, olunca ExitPlanMode plan B ile onaylanır, beklenen çıkış 0 ve B yazılır.

Dosyalar: `mdk-plan-kanca.mjs:64-90`. Test kalıbı: `test/uygulama-plan-kanca` ve `test/plan-gonder` testleri.

Epic 93'e etkisi: story 378 eski planla koştu. Onaylanan plandaki iki parça eksik kalabilir: `mdk-adim.mjs:97`'nin ortak `kapiKomutlari`'yı kullanması ve `panel/plan-yapi.mjs`'deki tırnaksız Kapı uyarısı. Bu Epic bittikten sonra Epic 93'e ek story olarak bakılmalı.

Kaynak: başka bir oturumda görüldü, Epic 87 oturumunda kullanıcı iletti (2026-12-13).

## Hazır çözüm
- Aranan: depoda plan metinlerini story düzeyinde karşılaştıran bir yardımcı. Bulunan: `planStoryleri()` (`mdk-plan-onay.mjs:10`) her story'nin `blok`unu veriyor; `mdk-epic.mjs:314`'teki `ozetAl` sha256'sı ise tam metin üzerinde çalışıyor. Neden yetmedi: özet tam metne bağlı olduğundan, açıklama farkını story farkından ayıramaz. `planStoryleri` + boşluk normalize eşitlik yeterli; yeni bağımlılık gerekmiyor.
- Aranan: gönderimi geri çekme komutu. Bulunan: yok; yeniden gönderim (`plan_gonderildi` `onay_bekliyor → onay_bekliyor`, `mdk-fsm.mjs:66`) zaten çalışıyor. Neden yetmedi: gerekmiyor, ileti bu yola yönlendiriyor (kullanıcı kararı).

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~35 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 1, satır ~35, yeni dosya 1, yeni bağımlılık 0
