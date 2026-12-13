# Epic 98 — Onay kancası ExitPlanMode planı yerine bekleyen gönderilmiş planı yazıyor

## Bağlam
Epic 93'te ExitPlanMode'da onaylanan plan (4 dosya, 4 senaryo) yerine bir gün önce `mdk_plan_gonder` ile gönderilmiş başka bir plan PLAN.md'ye yazıldı; kanca "1 story yazıldı" deyip sessizce başarılı döndü. Kök neden `mdk-plan-kanca.mjs:65-88`: `gonderimBekliyor()` Epic'te `planOzet` görünce ExitPlanMode metnini hiç okumadan `mdk-epic.mjs plan-onay <no>`'yu dosyasız çağırıyor. Bunun yanında satır 50, plan metni yoksa gönderim beklese de çıkış 2 veriyor.

Kararlar (kullanıcıyla):
- "Aynı plan" ölçütü **story bloklarıdır**: iki plandaki `planStoryleri()` (`mdk-plan-onay.mjs:10`) blokları boşlukları sıkıştırılarak, sırayla karşılaştırılır. Açıklama metnindeki farklar onayı engellemez, farklı story'ler engeller.
- Yeni geri-çekme komutu yok. Ret iletisi iki yol söyler: ExitPlanMode planını `mdk_plan_gonder` ile yeniden göndermek (FSM `onay_bekliyor → onay_bekliyor`'a izin veriyor) ya da gönderilmiş planı uygulamada "Planı onayla" ile onaylamak.
- ExitPlanMode planında story yoksa ya da plan boşsa "boş" sayılır ve gönderilmiş plan yazılır (bugünkü davranış). Bu sayede `test/plan-gonder.test.mjs` Senaryo 3 ve 4 değişmeden yeşil kalır, çünkü oradaki ExitPlanMode metninde story yok.

Epic 93'ün eksik kalan parçaları (`mdk-adim.mjs:97` ortak `kapiKomutlari` ve `panel/plan-yapi.mjs` tırnaksız Kapı uyarısı) Epic 99'da ayrı ele alınıyor; bu Epic'in kapsamında değil.

## Senaryolar
1. Verilen Epic 8'de bekleyen gönderilmiş plan A (story 13), olunca ExitPlanMode farklı story'li plan B ile onaylanır, beklenen kanca çıkış 2, PLAN.md değişmez, Epic hâlâ `onay_bekliyor`, stderr'de "farklı" geçer, ayrıca `mdk_plan_gonder` ve "Planı onayla" seçenekleri yazar.
2. Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode aynı story'leri içeren (açıklama ve boşluk farkı olan) planla onaylanır, beklenen çıkış 0, A'nın story'si PLAN.md'ye yazılır, additionalContext'te "gönderilmiş plan" geçer.
3. Verilen bekleyen gönderim yok, olunca ExitPlanMode plan B ile onaylanır, beklenen çıkış 0, B yazılır, additionalContext'te "ExitPlanMode planı" geçer.
4. Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode'un planı boş ya da story'siz gelir, beklenen çıkış 0 ve A yazılır (bugünkü davranış).

## Story'ler

- [ ] 381. Onay kancası gönderilmiş planla ExitPlanMode planı farklıysa reddeder ve kaynağı söyler
  - Kabul: Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode story'leri farklı plan B ile onaylanır, beklenen çıkış 2, PLAN.md değişmez, iletide "farklı", "mdk_plan_gonder" ve "Planı onayla" geçer; Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode aynı story'li (açıklaması farklı) planla onaylanır, beklenen çıkış 0, A yazılır ve iletide "gönderilmiş plan" geçer; Verilen bekleyen gönderim yok, olunca ExitPlanMode plan B ile onaylanır, beklenen çıkış 0, B yazılır ve iletide "ExitPlanMode planı" geçer; Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode planı boş ya da story'siz gelir, beklenen çıkış 0 ve A yazılır
  - Ne: `mdk-plan-kanca.mjs:49-104`. Taslak kipi (satır 53-63) değişmez. Kalıcı kipte satır 50'deki "plan yok → çıkış 2" kontrolü gönderim kontrolünün arkasına taşınır: gönderim bekliyorsa boş plan da kabul edilir. Gönderim bekliyorsa `epic/<no>/plan-gonderilen.md` okunur ve iki planın story blokları `planStoryleri()` (`mdk-plan-onay.mjs`) ile karşılaştırılır: her `blok` için `replace(/\s+/g,' ').trim()`, sonra sırayla eşitlik. Dosya okunamazsa karşılaştırma atlanır ve bugünkü dosyasız `plan-onay` hatayı kendisi bildirir. ExitPlanMode planında story varsa ve bloklar farklıysa `mdk-epic.mjs` çağrılmadan `bitir(2, …)` ile çıkılır. İleti "farklı" der, iki planın story numaralarını verir ve iki yol sunar: ExitPlanMode planını mdk_plan_gonder ile (ya da `node mdk-epic.mjs plan-gonder <no> epic/<no>/plan-taslak.md`) yeniden gönder, ya da gönderilmiş planı uygulamada "Planı onayla" ile onayla. Bloklar aynıysa ya da ExitPlanMode planı boşsa ya da story'sizse bugünkü dosyasız `plan-onay` çağrısı yapılır. Başarı iletisi kaynağı söyler: `Plan onaylandı (gönderilmiş plan): …` ya da `Plan onaylandı (ExitPlanMode planı): …`; "1 story" ve "yeniden yazma" ifadeleri kalır. Satır 65'teki yorum güncellenir. Mevcut `test/plan-gonder` ve `test/uygulama-plan-kanca` testleri değişmeden yeşil kalmalı. Kapı için kalıp: `test/uygulama-plan-kanca` testindeki `depo`/`commit`/`oku`/kanca girdisi; gönderim için geçici depoda `node <KOK>/mdk-epic.mjs plan-gonder 8 <dosya>` doğrudan koşulur (MCP gerekmez, `test/plan-gonder` testindeki `kur()` gibi yalın depo yeter).
  - Kapı: `node test/plan-kanca-fark.test.mjs` (Kabul senaryolarının hepsi denetlenir)

## Hazır çözüm
- Aranan: depoda plan metinlerini story düzeyinde karşılaştıran bir yardımcı. Bulunan: `planStoryleri()` (`mdk-plan-onay.mjs:10`) her story'nin `blok`unu veriyor; `mdk-epic.mjs:314`'teki `ozetAl` sha256'sı ise tam metin üzerinde çalışıyor. Neden yetmedi: özet tam metne bağlı olduğundan, açıklama farkını story farkından ayıramaz. `planStoryleri` + boşluk normalize eşitlik yeterli; yeni bağımlılık gerekmiyor.
- Aranan: gönderimi geri çekme komutu. Bulunan: yok; yeniden gönderim (`plan_gonderildi` `onay_bekliyor → onay_bekliyor`, `mdk-fsm.mjs:66`) zaten çalışıyor. Neden yetmedi: gerekmiyor, ileti bu yola yönlendiriyor (kullanıcı kararı).

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 1, satır ~35, yeni dosya 1, yeni bağımlılık 0
