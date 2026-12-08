# UI'ın değiştirilmesi. bu konuyu derinlemesine araştıracağız. Eski panelde kurduğumuz yapıp artık kullanımıyoruz. bunu güncel ile değiştirmemiz lazım.



Kaynak: yapılacaklar #21 (panelden).

## Hazır çözüm
- **Aranan:** ajan planını aşama aşama (spec → senaryolar → görevler → onay → koşu) gösteren, onay öncesi önizleme sunan hazır arayüz ya da kütüphane.
- **Bulunanlar:**
  - Kiro specs: requirements/design/tasks belgeleri ve aşama kapıları.
  - GitHub Spec Kit: specify → clarify → plan → tasks → analyze, yalnız komut satırı.
  - VS Code Plan agent: "Review Plan" kartı (Implement / Approve only / Feedback / Reject).
  - Plannotator: Claude Code ExitPlanMode kancasıyla tarayıcıda plan inceleme. Apache-2.0, https://github.com/backnotprop/plannotator
  - Factory Missions: kilometre taşları ve Mission Control.
  - BMAD-METHOD: sıralı persona belgeleri.
  - Vibe Kanban: story kanbanı ve diff incelemesi; kapanıyor.
- **Neden yetmedi:**
  - Hiçbiri MDK'nın story/Kabul/Kapı biçimini, persona tartışmasını ve önce/sonra krokisini bilmiyor.
  - Plannotator ayrı bir tarayıcı sekmesi açıyor; uygulamanın sağ bölmesine gömülmüyor.
  - Kancayla plan yakalama fikri Plannotator'dan alındı. Ayrıştırma için var olan `mdk-plan-onay.mjs` ve `mdk-senaryo.mjs` yeniden kullanılıyor; görünüm `panel/ciz.mjs`'deki eski çizimlerden taşınıyor.
  - Yeni yazılan yalnız ince bir köprü (taslak kancası ve yapı) ile görünüm.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 5 · kod ~550 satır, +2 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 1, durum 3 (adlar: teknik ayrıntı açılımı; aşama şeridi; bekliyor / atlandı / tamam)
- Kod: dosya 9, satır ~550, yeni dosya 2, yeni bağımlılık 0
- Sadeleştirme: onay düğmeleri ve "tartıştır" tetikleyicisi bu Epic'e alınmadı; onay terminalde kalıyor. Mevcut ayrıştırıcılar (`mdk-plan-onay.mjs`, `mdk-senaryo.mjs`) ve eski balon çizimi yeniden kullanılıyor.

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 9→9, satır ~550→276, yeni dosya 2→2, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 1, terim 1, durum 3 (adlar: teknik ayrıntı açılımı; aşama şeridi; bekliyor / atlandı / tamam)
- Büyüyen dosya: panel/sunucu.mjs, uygulama/ekran/ekran.mjs
