# Archify (tt-a1i/archify) teknik inceleme

Tarih: 2026-12-05. Kaynak: depo README'si, `package.json` ve `archify/SKILL.md`. İlk inceleme kurulumsuz yapıldı; aynı gün CLI geçici bir klondan çalıştırılarak README diyagramları üretildi (`docs/diyagram/`, bkz. 7. bölüm). MDK tarafındaki göndermeler depo taramasına dayanır.

**Sonuç:** Archify MDK'daki hiçbir işi bozmaz ve hiçbirinin yerini almaz. Orca adaptörüne etkisi yok. Etki krokisinin yerine geçemez. Planlayıcı tarafında, elle tetiklenen **ek** bir görselleştirme aracı olarak değerli. Varsayılan akışa konmamalı, çünkü her diyagram Claude token'ı harcar.

## 1) Depo ne yapıyor?
- Bir Agent Skill (`archify/SKILL.md`) ve bağımlılıksız bir Node CLI (`bin/archify.mjs`, Node ≥18). MCP sunucusu, uygulama ya da npm paketi değil (`package.json` `private`); `npx skills add https://archify.si …` ya da zip ile dağıtılıyor.
- Akış: ajan tipli bir JSON IR yazar → paketle gelen doğrulayıcılar hatayı makinenin okuyabileceği JSON olarak döndürür → isteğe bağlı loopback önizleme → yalnız doğrulamayı geçen çıktı hedefe atomik olarak yazılır.
- Çıktı tek dosya etkileşimli HTML (PNG/PDF/video da var). 10 diyagram türü var: mimari, akış, sıra, veri akışı, yaşam döngüsü, ERD, sınıf, ağaç, zaman çizelgesi, şelale. Ayrıca:
  - "Architecture Diagnosis": bağlaşıklık, döngü ve sıcak noktaları bulur (JS/TS, Python, Java, Go, Rust, C/C++).
  - "Architecture Delta": `compare architecture base.json head.json`.
  - `archify-pr`: PR'ı anlatan diyagram üretir.
- Claude Code, Codex, opencode, Cursor ve Copilot'a kurulur. Kendi modeli yok: diyagramı ana ajan çizer, token da ona yazılır.
- Durum: ~104k yıldız, v3.3.4 (2026-12-01), aktif.

## 2) MDK işleriyle eşleşme

| MDK işi | Etki | Gerekçe |
|---|---|---|
| Orca adaptörü (`mdk-orca.mjs`, Epic 59) | **Yok** | Orca koşu, worktree ve canlı izleme katmanı (6). Archify görselleştirme yapar. Adaptör görsel çıktı üretmiyor, değişmesi gerekmez. |
| Etki krokisi (`etki/*.html`) | **Yerini alamaz** | Kroki bir UI tel çerçevesi (`svg#once`/`svg#sonra`, `degisen`). Archify UI çizmez. `etki/ornek.test.mjs` 6000 bayttan küçük ve `<script>` içermeyen dosya istiyor; panel (`panel/sunucu.mjs` `/dosya?…&goster=once|sonra`, `panel/ciz.mjs` "UI/UX ETKİSİ") yalnız SVG'yi kesip gösteriyor. Archify HTML'i bu ikisini de bozar. |
| graphify (Epic 40, `mdk-ortak.mjs` `grafDilimi`) | **Örtüşme az** | graphify yürütücünün istemine bağlam verir (makine için). Archify insana görsel üretir. |
| Figma akışı (`mdk-figma.mjs`) | **Yok** | Figma panel tasarımı içindir. Archify Figma'ya dokunmaz. |
| Bağlam diyeti (Epic 56) / maliyet defteri | **Risk** | Skill planlayıcı Claude'un bağlamına girer ve her diyagram Claude token'ı harcar. Yalnız elle tetiklenmeli. |
| Panel (DONDUR) / masaüstü uygulama (Epic 61) | **Yok** | Yeni ekran gerektirmez. |
| Yürütücüler (opencode/Cursor) | **Yok** | `OPENCODE_DISABLE_CLAUDE_CODE=1` yüzünden skill görmüyorlar; kurallar istemle gidiyor. |

## 3) Katman kontrolü
Archify 10. katmana ("görünürlük/bağlam"), insana anlatım tarafına düşüyor. MDK'da kod analizi, PR anlatımı ya da diyagram üreten kod yok; README'deki Mermaid diyagramları ve etki SVG'leri elle yazılıyor. Bu yüzden kendimiz yazacağımız bir şeyin yerini almıyor, "Hazır çözüm" kuralına uygun **ek** bir araç.

## 4) Öneri
1. **Hemen alınabilir:** README'deki Mermaid akış/sıra diyagramlarını (`README.md` flowchart ve Orca sequenceDiagram) Archify HTML'ine çevirip yanına bağlantı vermek. Bu bir sunum kazancı.
2. **Deneme:** Epic sonunda "Architecture Delta" ile "mimaride ne değişti" krokisi üretmek. Non-teknik kullanıcıya düşük bilişsel yük hedefine uyuyor. Bir Epic'te elle denenmeli.
3. **Mantığını almak:** "IR → doğrulayıcı → yalnız geçen çıktı yazılır" deseni etki krokisine uygulanabilir. Claude'un elle SVG yazmasının hata ve token maliyeti azalır. Bu ileride ayrı bir Epic adayı olur.
4. **Yapılmayacak:** krokinin yerine koymak, yürütücülere kurmak, varsayılan akışa sokmak.

Kurulum (onaylanırsa): `npx -y skills@latest add https://archify.si --skill archify --agent claude-code` ve ortamda `ARCHIFY_UPDATE_CHECK_DISABLED=1`.

## 5) Dikkat edilecekler
- Güncelleme denetimi dışarıya GET isteği atar (IP ve saat görünür); `ARCHIFY_UPDATE_CHECK_DISABLED=1` ya da `--no-update-notice` ile kapanır. Kendiliğinden güncelleme yapmaz.
- README'de sponsor ve API aktarıcı reklamları var; bunlar Archify'nin parçası değil.
- Claude.ai'de kullanmak için sandbox'ta Node gerekir.

## 6) Lisans
Apache-2.0 (güncel kaynak); eski MIT izinleri geçerli (`NOTICE`, `LICENSE-MIT`). Kod alınırsa lisans ve telif bildirimi korunmalı.

## 7) Uygulama (2026-12-05)
Kullanıcı kararı: GitHub'daki tanıtım görselleri Archify ile yönetilecek.
- Üç diyagram, TR ve EN: `mimari` (architecture), `akis` (sequence), `story-durum` (lifecycle). Kaynak JSON + etkileşimli HTML + README'ye gömülü SVG, `docs/diyagram/`.
- Her kutu koddaki satırlara bağlı (`--repo-root`, push edilmiş commit'e sabitli); `finalize` bağlantıları doğruladı.
- Skill olarak global kurulum yapılmadı (`~/.claude/skills`'e yazma izni verilmedi); CLI geçici klondan koşturuldu, `ARCHIFY_UPDATE_CHECK_DISABLED=1`.
- Bulgular: Türkçe Viewer kataloğu yok (arayüz düğmeleri İngilizce kalır; lejant etiketleri elle Türkçeleştirildi). Sıra diyagramı kendine mesajı desteklemiyor, bu yüzden eski ayrıntılı Mermaid README'de katlanır bölümde duruyor. Her HTML ~950 KB.
