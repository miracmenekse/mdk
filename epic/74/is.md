# sistemi determinisitik bir siteme geçirmek. ve bunuda ayrıca sistemin…

sistemi determinisitik bir siteme geçirmek. ve bunuda ayrıca sistemin geliştirilmesi yapılırken, veya MDK ile bir uygulama geliştirilirken, orada bunu gözetebilecek bir yapı kurmalıyız. bilişsel yükte olduğu gibi. ama aynı yönlemle olmak zorunda değil. plan.md'ler bir story'nin veya epic'in aşamaları. veya pano'nun güncellenmesi gibi şeyler sistemde otomatik olmalı. olabildiğince az YZ olmalıki sistem pürüzsüz şekilde aksın.

Kaynak: yapılacaklar #22 (panelden).

## Hazır çözüm
Hazır bir aracı kurmak yerine, üretimde kanıtlanmış deseni bağımlılıksız Node ile uygularız:
- **Deterministik blueprint ve YZ düğümleri** (Stripe Minions): https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2
- **Kontrol akışının sahibi uygulama, durum indirgeyici** (12-Factor Agents): https://github.com/humanlayer/12-factor-agents
- **Sabit hat; YZ sonraki adımı seçmez** (Agentless): https://arxiv.org/abs/2407.01489
- **Ajan salt okunur, yan etkiler ayrı izinli adımda** (GitHub Agentic Workflows): https://github.github.com/gh-aw/introduction/architecture/
- **Workflow ile agent ayrımı** (Anthropic): https://www.anthropic.com/research/building-effective-agents
- **Kademeli geçiş** (Strangler Fig): https://martinfowler.com/bliki/StranglerFigApplication.html
- Olay günlüğü + projeksiyon fikri ESAA ve Bernstein'da da geçiyor; bunlar doğrulanmadı, yalnız fikir olarak alınır.
- **Spec Kit, OpenSpec, BMAD, Task Master alınmadı:** ya bağımlılık getiriyor ya da durum tutarlılığını YZ'ye bırakıyor.

Yeniden kullanılacak mevcut kod:
- `panel/plan.mjs`: `parse`, `epicDurum`
- `mdk-ortak.mjs`: `kilitAl`/`kilitBirak`, `adimBlogu`, `denemeyiGeriAl`
- `mdk-arsiv.mjs`
- `mdk-senaryo.mjs`: `senaryolar`, `kapsamDenetle`
- `mdk-plan-onay.mjs`: `planStoryleri`, `planiUygula`
- `mdk-sadelik.mjs`: `epicSonu`
- `mdk-isci.mjs`: birleştirme
- `uygulama/terminal.mjs`: `kancaAyarYaz`

## Sadelik öngörüsü
Sadelik öngörüsü: yüksek · kullanıcıya yeni 5 · kod ~3700 satır, +12 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 3, durum 1 (adlar: "Otomatik koşu" ayarı; terimler olay günlüğü, bekçi, YZ payı; durum "onay bekliyor")
- Kod: dosya 27, satır ~3700, yeni dosya 12, yeni bağımlılık 0
- Sadeleştirme: Yeni kavramlar kullanıcıya görünmez; ekranda yalnız bir "deterministiklik" satırı ve bir ayar eklenir. Altı ayrı PLAN/pano yazıcısı tek `uygula`'ya, üç birleştirme yolu tek `mdk-isci`'ye, düzyazı süreç kuralları koda iner. 331'de iki `BAGLAR` kopyası, 330'da doğrudan `[x]` yazımları, 340'tan sonra CLAUDE.md süreç kuralları silinir; net süreç yüzeyi küçülür.

## Sadelik raporu
Sadelik raporu: öngörü yüksek → gerçek kod yüksek · dosya 27→35, satır ~3700→2539, yeni dosya 12→11, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 1, terim 3, durum 1 (adlar: "Otomatik koşu" ayarı; terimler olay günlüğü, bekçi, YZ payı; durum "onay bekliyor")
- Büyüyen dosya: mdk-adim.mjs, panel/sunucu.mjs, .mdk/olaylar.jsonl
