# Epic ekranındaki karar alanları uçtan uca çalışsın; Epic iptal edilebilsin

Kullanıcı Epic ekranındaki karar kutusundan (Onayla, Reddet (not), Yorum, Figma'da çiz) girdiği kararların etkisini göremiyor:
- Red ve yorum yalnız `karar-bekle` izleyicisi açık bir Claude oturumuna metin olarak düşüyor. Ekranda ne olduğu görünmüyor, `epic/<no>/is.md`'ye yazılmıyor, oturum izlemiyorsa kayboluyor (Epic 77'deki yorum böyle kaçtı).
- Epic iptal etmenin yolu yok: durum makinesinde (`mdk-fsm.mjs`) story için `iptal` var, Epic için yok. Epic 78'deki "red ediyorum, bu epic'i sil" kararı uygulanamadı.

İstenen:
- Ekrandaki her karar alanı bir motor olayı üretsin, sonucu ekranda görünsün (karar geçmişi), notu `epic/<no>/is.md`'ye eklensin.
- Claude oturumu açıkken karar oturuma iletilsin; kapalıyken bekleyen karar olarak Epic ekranında dursun.
- "Epic'i iptal et": onay isteyerek Epic'i `iptal` durumuna alır, bekleyen story'leri iptal eder, Epic listede soluk/arşivde görünür.

Kaynak: Epic 77 yorumu (uygulamadan, 2026-12-11).
