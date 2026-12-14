# Paralel tavan: aynı anda koşan story sayısı makine yüküne göre sınırlanmalı

## Sorun
Her story kendi worktree'sinde ön regresyon (`HEPSI_HIZLI=1 node test/hepsi.mjs`) ve kapı sonrası regresyon koşar. 7 story aynı anda koşunca (`mdk-paralel.mjs`, tavanı yok) yükten dolayı kararsız testler (`tasima-figma`, Electron e2e) zaman aşımına düştü ve hepsi çıkış 4 (ön koşul) verdi. 3'erli partilerde sorun çıkmadı.

## Mevcut
- Uygulama: `ayar.json` `paralelTavan`, varsayılan 5.
- CLI `mdk-paralel.mjs`: tavan yok, verilen bütün story'leri aynı anda başlatır.

## Değerlendirilecek
- Varsayılanı düşürmek (ör. 3) ya da çekirdek sayısına göre hesaplamak.
- `mdk-paralel.mjs`'e de aynı tavanı uygulamak (ortam değişkeni ya da ayar).
- Ön regresyonun yük altında düşmesi: çıkış 4'ü "kararsız test" ile "gerçek kırmızı"yı ayırarak raporlamak ya da regresyonu story'ler arasında paylaşmak.
