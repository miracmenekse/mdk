# MDK proje bilgisi (yürütücü için)

## Koşturucu modülleri ve donmuş kopya
- `mdk-adim.mjs` kendini `.mdk-log/donmus/` altına kopyalayıp oradan koşar. Yalnız `mdk-adim.mjs:25` `MODULLER` listesindeki dosyalar kopyalanır; `test/mdk-adim.test.mjs` (donmus vakası) ise yalnız `mdk-adim.mjs`, `mdk-ortak.mjs`, `mdk-adim-kapi.mjs`, `mdk-senaryo.mjs` dosyalarını geçici depoya kopyalar.
- Bu yüzden `mdk-adim-kapi.mjs` ve `mdk-senaryo.mjs` bu dört dosya dışında proje dosyası **statik import etmez** (ör. `kapi-denetle.mjs`, `panel/plan.mjs`). Aksi hâlde her koşu import hatasıyla çöker ve onlarca regresyon testi kırılır.
- Koşturucu ile bir CLI betiğinin (ör. `kapi-denetle.mjs`) paylaştığı işlev koşturucu modülüne (`mdk-adim-kapi.mjs`) konur ve oradan dışa aktarılır; CLI betiği onu import eder ve gerekirse yeniden dışa aktarır (`export { f } from './mdk-adim-kapi.mjs'`). Tersi yapılmaz.
