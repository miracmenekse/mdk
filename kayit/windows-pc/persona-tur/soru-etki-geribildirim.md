# Soru: Panelin Etki sekmesinden taslağa onay/red/yorum vermek

Bağlam: opencode-akis yerel bir web panelidir (node http sunucusu, şu an yalnız GET, 127.0.0.1). Etki sekmesi her plan adımının "önce/sonra" gri krokisini (etki/<ad>.html) gösterir. Bir adımın taslağı onaylanmadan op-adim.sh o adımı çalıştırmaz (PLAN.md'de adımın altında "- Onay: evet" satırı aranır). Bugün kullanıcı taslağı panelde görür ama onay/red/yorumu Claude Code CLI sohbetine yazmak zorundadır.

İstek: kullanıcı kararını panelden girsin; karar otomatik olarak Claude Code CLI oturumuna ulaşsın ve iş devam etsin (onay → adım yürütülür; red/yorum → Claude taslağı düzeltir, yeni taslak yine panelde görünür).

Kısıtlar: tek kullanıcı, VM içinde, panel VS Code port yönlendirmesiyle açılır; Claude Code oturumu VS Code eklentisinde açık olabilir ya da olmayabilir; ücretli servis yok; Claude token'ı az harcanmalı.

Sorular: Hangi akış en az adımla güvenilir çalışır? Claude oturumu kapalıyken karar ne olmalı? Yorum ile red ayrı mı olmalı? Hangi hata/boş durumları kullanıcı görmeli?
