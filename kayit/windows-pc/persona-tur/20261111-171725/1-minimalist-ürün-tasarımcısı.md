# Minimalist ürün tasarımcısı

Model: opencode/inkling-2-small-free
Token: 134536
Durum: gecerli

Seçenek A — Akış kartına rozet + alt metin değişimi: Yeni kart eklenmez; "Akış" sekme-kartının rozeti karar bekleyen adım sayısı olur (0'da gizli), beklerken alt metin "karar bekliyor"ya dönüşür, tıklanınca Akış açılır. Hiyerarşi sabit kalır, şerit 5 kartta şişmez, öğrenilecek yeni öğe yok. Tık sayısı: 2 (kart → adım → çekmecedeki Etki kartı). Kullanıcıya değer: tek bakışta karar beklendiği görülür, boşta hiçbir şey değişmez. Risk: rozet artık iki anlam taşır (sorunlu adım / karar) ve neye onay verildiği ayrıntısı kesilir; gerekli ayrıntı drawer'a itilir — "gerekli ayrıntıyı kesme" körlüğüm bu seçenekte de geçerli.

Seçenek B — Koşullu karar şeridi: Kalıcı öğe yok; yalnız bekleyen karar varken sayfa başında tek satır ("2 adım karar bekliyor →"), tıklayınca bekleyen ilk adımın çekmecesini doğrudan açar. 0'da hiç çizilmez, 6. kart asla doğmaz. Tık sayısı: 1. Kullanıcıya değer: karar anında en yüksek görünürlük, boşta sıfır gürültü. Risk: şerit yalnız sayı + link gösterir; Figma farkı, not gibi bağlam kesilir ve kullanıcı içeriği görmeden şeride güvenip onaylayabilir — yine gerekli ayrıntıyı kesen körlüğüm.
