# Maliyet politikası (strateji sırası 1b)

## Amaç
Kullanılamazlığın ana nedeni ücretsiz kotaya dayanmak (`strateji/kullanilamazlik.md`, a1-a3, a5). Kullanıcı kararı (2026-12-03): ücretsiz modeller bu kurulumun ana akışından çıkar; ücretsiz modeller Orca üzerinden kullanılır.

## Kapsam
1. Model politikası, planlayıcı ayarı olarak. `Görev` satırlarında yalnız abonelik modelleri olur (opencode-go, agy, claude). Kod, kapı ve hakem farklı model ailelerinden seçilir. Bunu bir ayar testi (`test/model-politikasi.test.mjs`) korur.
2. Story başına sabit model. Tek model en çok 2 deneme alır; olmazsa güçlü model 1 kez dener; o da olmazsa iş kodcuya devredilir.
3. Kota iletileri. Go aylık kotası için kendi iletisi olur, kotanın yenilenme saati de gösterilir. Bu, Orca'nın (B) mantığından alındı: kota iletisindeki saat ayrıştırılır.

## Hazır çözüm
- Aranan: model yönlendirme ve yedek model (LiteLLM, OpenRouter, claude-code-router), kota bekleme (Orca `bot-item-usage-limit-wait.ts`, `claude-usage-limits.ts`).
- Bulunanlar: OpenRouter ve LiteLLM yönlendirme verir. claude-code-router Retry-After'ı zaten verdi (story 222). Orca kota saatini ayrıştırır.
- Neden yetmedi:
  - Yönlendiricilerin hiçbiri MDK'nın "kapı geçmezse güçlü modele" kuralını bilmiyor. Bu kural koşturucudaki birkaç satırlık bir döngü.
  - OpenRouter ayrı bir ücretli hesap ister, oysa abonelikler zaten var.
  - Orca'nın kota mantığı TypeScript ve uygulamanın içinde; yalnız ayrıştırma fikri alındı.

## Sonuç (2026-12-04)
- Bitti: story 234 (sabit model) ve 235 (Go kota iletisi + yenilenme saati), `mdk-rol kodcu` ile.
- Kullanıcı onayıyla `Görev` satırları yalnız OpenCode Go: kod `deepseek-v4.1-flash`, kapı `qwen3.8-flash`, inceleme/hakem/karar `minimax-m3.1-flash`, eskale `glm-5.4`. Plan başında `Model politikası: sabit` açık.
- **Engel:** 2026-12-04'te OpenCode Go aylık kotası dolu ("3 gün 11 saat sonra yenilenir", ~2026-12-07). Yenilenene kadar story'ler `mdk-rol kodcu` ile ya da Orca üzerinden ücretsiz modelle koşar.
