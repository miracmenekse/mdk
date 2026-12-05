# bu panelde geliştirilecek başka ne kaldı?

Kaynak: yapılacaklar #14 (panelden).

## Kullanıcı kararları (2026-12-05)
- "Panel" = masaüstü uygulaması (Electron, Epic 61-62). Eski web paneli donduruldu; yalnız emekliye ayırma adayı.
- Çıktı: yol haritası + ilk dilim. İlk dilim **Tek onay**.
- Plan ve senaryolu story taslağı sohbette onaylandı (story 254-256).

## Sorun
Sohbette "Planı onayla" yalnız `ExitPlanMode`'a izin veriyor. Story'leri sonra Claude PLAN.md'ye yazıyor, `Kabul onayı: evet` ayrı bir onay ister. Epic 60'ta güvenlik denetimi panelden gelen onayı kullanıcı onayı saymadı, yazım engellendi. Tek onayda kullanıcının tek tıkı, onaylanan plan metnini kodla (`mdk-epic.mjs plan-onay`) PLAN.md'ye yazar: story'ler Kabul onaylı girer, Epic geliştirmeye geçer.

**Bilinçli kural değişikliği:** "adımları yalnız Claude yazar" kuralına istisna: onaylanan planı kelimesi kelimesine `plan-onay` yazar (CLAUDE.md story 256'da güncellenir).

**Risk:** SDK `ExitPlanModeInput` tipinde `plan` alanı yok (`sdk-tools.d.ts:844`), plan bir dosyada (`ExitPlanModeOutput.filePath`). 255'ten önce gerçek oturumla `canUseTool` girdisi kaydedilir; 255 plan metnini `girdi.plan` ya da `girdi.planFilePath`'ten alır.

## Yol haritası (sıralı; 2 ve sonrası ayrı Epic adayı)
1. Tek onay (bu Epic, story 254-256).
2. Koşu + canlı satır: story uygulamadan koşturulur; Epic ekranında işçinin anlık durumu, kapı sonucu ve story maliyeti ("niyet doğrulama" ekranının devamı).
3. Kota ve yenilenme saati: durum çubuğunda "şu saatte açılıyor", iş sırada bekler, kota açılınca kendiliğinden sürer (Orca A/B).
4. Sohbet ekleri: model seçici, proje değiştirme (şimdi tek proje, `ayar.mjs`), oturum geçmişi.
5. Eski ekranlar (Modeller, Depo, Araştırma, Personalar) uygulamaya taşınır ya da bağlantıyla açılır; ardından web paneli küçültülür ve emekliye ayrılır.
6. Windows'ta ilk gerçek koşu (kullanıcı elle); sonra imzalama ve otomatik güncelleme.
7. Figma onayı isteğe bağlı; kullanıcıya hiç çıkış kodu gösterilmez.

## Hazır çözüm
- Aranan: ajan planını onaylatıp iş takibine (story/issue) dönüştüren hazır akış; plan onayını yakalama.
- Bulunanlar: Claude Agent SDK `canUseTool` plan onayını zaten yakalıyor (story 251, `uygulama/oturum.mjs`); `mdk-epic.mjs` Epic akışının sahibi ve PLAN yazımını kodla yapıyor; `mdk-senaryo.mjs` senaryo ayrıştırıyor. Orca ve Claude masaüstü planı onaylatıyor ama bir iş listesine yazmıyor.
- Neden yetmedi: eksik olan tek parça "onaylanan plan metni → PLAN.md story'leri" köprüsü; MDK'nın story/senaryo biçimi bize özgü, hazır araç bunu bilmiyor. Var olan parçalar yeniden kullanılır, yalnız köprü yazılır.
