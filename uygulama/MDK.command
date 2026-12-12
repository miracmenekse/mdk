#!/bin/zsh -l
# MDK masaüstü uygulamasını açar. Önce GitHub'dan son hali çeker:
# güncelse dokunmaz; gerideyse yalnız ileri sarar (fast-forward), sonra açar.
# Kurulum (Mac): ln -s ~/mdk/uygulama/MDK.command ~/Desktop/MDK.command
# Uygulama açık kaldıkça bu Terminal penceresi de açık kalmalı.

KOK="${MDK_KOK:-$HOME/mdk}"
cd "$KOK" || { echo "MDK klasörü yok: $KOK"; read -k1 "?Kapatmak için bir tuşa bas"; exit 1; }

echo "GitHub'dan son hal kontrol ediliyor..."
if ! git fetch -q 2>/dev/null; then
  echo "UYARI: GitHub'a ulaşılamadı; güncelleme atlandı, mevcut halle açılıyor."
else
  YEREL=$(git rev-parse HEAD)
  UZAK=$(git rev-parse '@{u}' 2>/dev/null)
  TABAN=$(git merge-base HEAD '@{u}' 2>/dev/null)
  if [[ -z "$UZAK" ]]; then
    echo "UYARI: bu dalın GitHub karşılığı yok; güncelleme atlandı."
  elif [[ "$YEREL" == "$UZAK" ]]; then
    echo "Güncel."
  elif [[ "$UZAK" == "$TABAN" ]]; then
    echo "Güncel (yerelde GitHub'a gönderilmemiş commit'ler var)."
  elif [[ "$YEREL" == "$TABAN" ]]; then
    echo "Güncelleniyor..."
    if git merge -q --ff-only '@{u}'; then
      if git diff --quiet "$YEREL" HEAD -- uygulama/package.json uygulama/package-lock.json; then :; else
        echo "Bağımlılıklar değişmiş, npm install çalışıyor..."
        (cd uygulama && npm install --no-fund --no-audit) || echo "UYARI: npm install başarısız."
      fi
      echo "Güncellendi: $(git log -1 --format='%h %s')"
    else
      echo "UYARI: güncellenemedi (commit edilmemiş değişiklikler çakışıyor olabilir); mevcut halle açılıyor."
    fi
  else
    echo "UYARI: yerel ve GitHub ayrışmış; otomatik güncellenmedi. Elle birleştir. Mevcut halle açılıyor."
  fi
fi

cd "$KOK/uygulama" || exit 1
npm start
