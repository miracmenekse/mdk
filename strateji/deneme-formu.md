# Aday araç deneme formu (G3)

**Orca kurulumu:** `brew install --cask stablyai/orca/orca`. Çıplak `brew install orca` başka bir ürün kurar, kullanma. Ya da https://orca.dev/download. Sonra Orca'da Ayarlar → General → Orca CLI ile `orca` komutunu kaydet.

Amaç: masa başı araştırmanın göremediğini görmek: araç gerçekten MDK'nın bir katmanının yerine geçer mi? Süre: araç başına **en çok 1 saat**. Aynı küçük iş her araçta yapılır ki karşılaştırma adil olsun.

**Deneme işi (sabit):** aşağıdaki "Deneme story'si". Aynı iş önce MDK'da (`node mdk-adim.mjs`), sonra Orca'da yapılır. Böylece iki araç doğrudan karşılaştırılır.

| Soru | Araç 1: | Araç 2: |
|---|---|---|
| Kurulum süresi (dk), terminal gerekti mi? | | |
| İşi hangi ajan/model yaptı, aboneliğimle mi çalıştı? | | |
| İş baştan sona kaç dakikada bitti? | | |
| Kabul şartını kontrol edebildi mi (test koştu mu, ben mi baktım)? | | |
| Bozulunca ne oldu: kendi düzeltti mi, kota yaktı mı? | | |
| Paralel iki iş verdim: çakıştı mı? | | |
| Ne kadar şey öğrenmem gerekti (1 az – 5 çok)? | | |
| MDK'da yapamadığım, bunda kolay olan ne? | | |
| Bunda olmayan, MDK'da olan ne (kapı, maliyet kaydı, Epic/Story)? | | |
| Tek cümlelik his: | | |

### Orca'ya özgü sorular (katmanlar.md'deki 6. ve 7. katman kararı bunlara bağlı)
| Soru | Sonuç |
|---|---|
| `orca orchestration worker-start` arayüz (GUI) kapalıyken de çalışıyor mu? (Belgeye göre hayır. Ama kurulu 1.4.273 CLI'ında `orca serve` = "headless Orca runtime server" var: uygulama kapalıyken `orca serve` + `orca status` ile `runtimeReachable: true` oluyor mu, worker-start çalışıyor mu? doğrula) | |
| `--agent opencode` (ve model seçimi) seçtiğim modeli gerçekten kullandı mı? | |
| İşçi `worker_done` dedikten sonra MDK kapısını (aşağıdaki kapı komutunu) Orca'ya dokunmadan koşabildim mi? | |
| Kullanım ekranı aboneliklerimi (Claude, Antigravity, OpenCode Go) gösterdi mi? | |

## Deneme story'si (gerçek, açık kusur)
- **Ne:** `mdk-hata.mjs`: `kota` sınıfında hata metni Go aylık kotasından geliyorsa (`go usage limit`, `gousagelimiterror`) ileti "Ücretsiz modelin bugünkü kullanım hakkı doldu" yerine aylık Go kotasının dolduğunu söylesin ve öneri "kota yenilenene kadar abonelik modellerine (Claude/Antigravity) geç" olsun. Ücretsiz günlük kota iletisi (`free usage limit`) aynen kalsın.
- **Kabul:** Go kota hatasında kullanıcı "bugünkü" değil "aylık Go kotası" iletisini görür; ücretsiz kota hatasında eski ileti değişmez; mevcut `test/mdk-hata*.test.mjs` testleri yeşil kalır.
- **Kapı:** `node --test test/mdk-hata.test.mjs test/mdk-hata-retry.test.mjs` + Go/ücretsiz ayrımını sınayan yeni vaka (MDK'da kapı modeli yazar; Orca'da aynı vakayı elle ekle).
- Not: Claude story'yi PLAN.md'ye ancak sen "denemeye başlıyorum" deyince ekler (temiz ağaç ve numara için).

Doldurduktan sonra Claude'a "deneme formu doldu" demen yeterli.

## Sonuç (2026-12-03, Claude kendi denedi; kullanıcı denemeyi devretti)
Orca 1.4.273 üzerinde, geçici bir git deposunda, gerçek bir opencode işçisiyle denendi.

| Soru | Yanıt (kanıtlı) |
|---|---|
| Arayüz kapalıyken çalışıyor mu? | **Evet.** `orca serve` arayüzsüz çalışma zamanını açar. `orca status` → `runtimeReachable: true`, `runtimeState: ready`. |
| `--agent opencode` seçilen modele uyuyor mu? | **Evet, ama yalnız var olan worktree'de.** `--worktree new-child --model …` reddedilir (`capability_unsupported: OpenCode model selection requires an existing worktree`). Doğru sıra: (1) `orca repo add --path <depo>` (bir kez); (2) `orca worktree create --name <ad> --repo path:<depo> --setup skip --no-parent --json` → `result.worktree.path`, dal `t/<ad>`; (3) `orca orchestration worker-start --spec … --worktree path:<yol> --agent opencode --model <id> --json` → `dispatchId`, `runId`. İşçi kaydında "DeepSeek V4.1 Flash Free" görüldü. |
| `worker_done` sonrası MDK kapısı koşabilir mi? | **Evet.** `orca orchestration check --run <runId> --all --json` mesajı `type: worker_done` ve `payload.outcome: succeeded`, `payload.filesModified: ["ok.txt"]` döndürür. Dosya worktree yolunda; kapı orada `cwd` ile koşturulabilir. `worker-show` → `state: succeeded`. |
| Kullanım ekranı abonelikleri gösteriyor mu? | Denenmedi (arayüz işi). |

Not: `--effort` bayrağı var, MDK bunu hiç vermez (effort hep varsayılan). Kurulu ajanlar: claude, claude-agent-teams, opencode, antigravity, copilot.
