# Ana yürütücü Antigravity olamasnda sağlayacağız

Ana yürütücü Antigravity olamasnda sağlayacağız

Antigravity ile story koşuları çok uzun sürüyor (Epic 72'de story başına 17–37 dk). Hızlandırmak istiyorum.

Ölçüm (metrikler.jsonl, deneme başına medyan süre):
- agy gemini-4-carbon-medium: kod 533 sn (n=17), kapı 565 sn (n=10), kod token ~286k
- agy gemini-3.8-flash-medium: kod 255 sn (n=30), kapı 227 sn (n=9), kod token ~121k
- opencode deepseek-v4.1-flash-free: kod 129 sn (n=52), kapı 233 sn (n=22), kod token ~327k
- claude haiku: kod 72 sn (n=23)
Carbon, deepseek'ten daha fazla token harcamıyor ama ~4 kat yavaş: sebep modelin kendi hızı ve agy CLI yükü.

Bir story'nin süresi neden uzuyor (her aşamada yavaş model yeniden çağrılıyor):
1. Ön regresyon (HEPSI_HIZLI, ~20 sn; paralel yükte daha uzun)
2. Kapı yazdırma (carbon ile 5–9 dk)
3. Kod yazdırma (carbon ile 7–12 dk; 289'da ilk deneme regresyonu bozdu, ikinci deneme +12 dk)
4. Kapı ve hızlı regresyon
5. Hakem: bir agy çağrısı daha. 287–290'ın dördünde de çağrıldı; 290'da hüküm alınamadı, süre boşa gitti.
Epic 72 toplamları: 287 1108 sn, 288 1083 sn, 289 2202 sn, 290 1084 sn, 292 1039 sn.

Seçenekler:
- Antigravity'de gemini-3.8-flash-medium'u carbon'un önüne almak (ölçüme göre ~2 kat hızlı). Önce geçme oranları node karsilastir.mjs ile karşılaştırılmalı.
- Antigravity koşularında hakemi kapatmak ya da yalnız İncele: evet olan story'de çalıştırmak.
- OpenCode ücretsiz kotası açılınca deepseek'e dönmek; kota dolunca kendiliğinden agy'ye düşmek.
- Kapı ile kodu tek agy çağrısında yazdırmak (story başına bir model çağrısı az).

Model sırası yurutuculer.json'daki antigravity girdisinde. Model adlarını kural dosyalarına yazma; PLAN.md Görev satırları ya da yurutuculer.json tek kaynak.

Kaynak: yapılacaklar #23 (panelden).
