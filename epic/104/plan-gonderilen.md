# Epic 104 — Epic sonu sadelik raporu stage'de kalıp birleştirmeyi kilitliyor

## Bağlam
- **Kök neden:** `mdk-isci.mjs:148` motoru `storySonucu(ANA, no, […], { sahne: true })` ile çağırıyor. Bu çağrı Epic sonunda `epic/<no>/is.md`'yi yazıp `git add` ediyor. Ama `storySonucu` (`mdk-motor.mjs:298-308`) yalnız `{ ok, raporlar }` döndürüyor. Ardından işçi yalnız sabit 4 yolu commit ediyor (`PLAN.md`, `.mdk/olaylar.jsonl`, `yapilacaklar.json`, `PLAN-gecmis.md`, `mdk-isci.mjs:150-156`). Rapor stage'de kalıyor. Sonraki birleştirmede `anaKirliEngelVarMi` (`mdk-isci.mjs:100-111`) her stage'li değişikliği engel sayıyor ve çıkış 10 veriyor.
- **Diğer çağıranlarda sorun yok:** `mdk-adim` ve `mdk-rol` motor çağrısından sonra `git add -A` yapıyor. `mdk-geri-al` de öyle. `mdk-uzlas` sahnesiz çalışıyor.
- **Mevcut test hatayı görmüyor:** `test/isci-motor.test.mjs` Senaryo 4'ün fikstüründe `epic/9/is.md` yok. Bu yüzden rapor hiç üretilmiyor.
- **Kararlar** (kullanıcı, 2026-12-14):
  - Rapor `adım N: [x] işaretlendi (paralel)` commit'ine girer.
  - Stage esnetmesi "index'i sakla, geri yükle" yoluyla yapılır. Gerekçe: `git cherry-pick`, index HEAD'den farklıysa reddeder.
  - Çıkış 10 tanısı yalnız CLI çıktısında ve `birlesim-bekliyor.json` `engel` alanında görünür. `uygulama/kosu.mjs` `cikisIletisi(10)` değişmez.
- **Tartışmadan alınanlar** (epic/104/tartisma.json):
  - Rapor otomatik commit edilir. İlgisiz stage'li dosya commit'e girmez.
  - Çakışmayan kirli dosya akışı durdurmaz, tek satır uyarı basılır.
  - Çıkış 10 olduğunda engelleyen dosya ve çözüm tek satırda yazılır.
  - Tanı parçası küçük (~20 satır) ve aynı fonksiyonu yeniden yazıyor. Bu yüzden esnetme story'sine katıldı. Sonuç 2 story.

## Senaryolar
1. **Verilen:** Epic 9'un son story'si işçiyle koşuyor ve `epic/9/is.md` var. **Olunca:** `node mdk-isci.mjs <no>`. **Beklenen:** çıkış 0, `git status --porcelain` boş, HEAD (`[x]` commit'i) dosyaları arasında `epic/9/is.md` var ve içinde sadelik raporu yazılı.
2. **Verilen:** Epic 9 bitmiş, rapor commit'lenmiş. **Olunca:** başka Epic'in story'si işçiyle birleşir. **Beklenen:** çıkış 0 (artık 10 değil).
3. **Verilen:** Epic'in son story'si olmayan bir story. **Olunca:** birleşir. **Beklenen:** `epic/<n>/is.md` değişmez, ağaç temiz.
4. **Verilen:** ana kopyada dalla ilgisiz bir stage'li dosya var. **Olunca:** işçi birleştirir. **Beklenen:**
   - çıkış 0, dal commit'leri HEAD'de, ilgisiz dosya hiçbir yeni commit'te yok
   - dosya aynı blob'la hâlâ stage'de
   - çıktıda tek satır `UYARI: ana kopyada ilgisiz commit edilmemiş iş var (…), dokunulmadı`
5. **Verilen:** dalın dokunduğu dosya ya da üstveri yolu (`PLAN.md` vb.) stage'li ya da kirli. **Olunca:** birleştirilir. **Beklenen:**
   - çıkış 10, çıktıda engelleyen dosya ve tek satır çözüm
   - `birlesim-bekliyor.json` kaydında `engel: [...]`
   - ana kopya bayt bayt aynı
6. **Verilen:** stage'de silme ve yeni dosya var. **Olunca:** birleştirme biter. **Beklenen:** iki kayıt da (D ve A) aynen geri yüklenir.

## Story'ler

- [ ] 391. İşçi birleştirmesi Epic sonu sadelik raporunu [x] commit'ine alır, ana kopyada stage'de iş bırakmaz
  - Kabul: Verilen `epic/9/is.md` (`## Sadelik öngörüsü` bloklu) ve Epic 9'un tek açık story'si 7, olunca `node mdk-isci.mjs 7` (sahte adım betiği), beklenen çıkış 0, `git status --porcelain` boş, HEAD konusu `adım 7: [x] işaretlendi (paralel)` ve HEAD dosyalarında `epic/9/is.md` var, dosyada sadelik raporu satırı yazılı; Verilen bu durumdan sonra Epic 10'un story'si 8 için ikinci işçi koşusu, olunca `node mdk-isci.mjs 8`, beklenen çıkış 0 ve `[x] 8` işaretli; Verilen Epic 9'da iki açık story (7, 8) ve `epic/9/is.md`, olunca yalnız 7 birleşir, beklenen `epic/9/is.md` bayt bayt aynı, ağaç temiz; Verilen motor `storySonucu(kok, n, ['story_basladi','story_birlesti'], { sahne: true })` Epic'i tamamlıyor, olunca dönüş okunur, beklenen `yollar` dizisi `epic/9/is.md` ve `.mdk/olaylar.jsonl` içerir
  - Ne: `mdk-motor.mjs:298-308`: `storySonucu` son olayın `r.yollar`'ını (önceki olayların `sahnelenen`'i `ekYollar` ile zaten içinde) `{ ok: true, raporlar, yollar }` olarak döndürür; geriye uyumlu, diğer çağıranlar etkilenmez. `mdk-isci.mjs:148-157`: `[x]` commit'inin yol listesi `[...new Set([...sabit4, ...(m.yollar || [])])]` (diskte ya da git'te var olanlar) olur; commit `-- <yollar>` biçiminde kalır, ilgisiz stage'li iş commit'e girmez; `m.raporlar` satırları `yaz()` ile basılır. Kapı testi fikstürü `test/isci-motor.test.mjs` kalıbıyla kurulur (`depo`, `commit`, `kos`, sahte adım betiği, `MDK_KILIT`), `epic/<n>/is.md` `## Sadelik öngörüsü` blokludur (`test/epic-sonu-motor.test.mjs`'deki `IS` kalıbı), `MDK_INCELE_OTO=0` verilir.
  - Kapı: `node test/isci-rapor-commit.test.mjs` (Kabul senaryolarının hepsi denetlenir)

- [ ] 392. İşçi birleştirmesi yalnız çakışan kirli yollarda durur, ilgisiz stage'li işi saklayıp geri yükler ve çıkış 10'da engeli tek satırda söyler
  - Bağlı: 391
  - Kabul: Verilen ana kopyada dalla ilgisiz `baska.txt` değişikliği stage'li, olunca `node mdk-isci.mjs 7`, beklenen çıkış 0, dalın `yeni.txt`'i HEAD'de, yeni commit'lerin hiçbirinde `baska.txt` yok, `git diff --cached --name-only` hâlâ `baska.txt` verir ve stage'deki blob koşu öncesiyle aynı, çıktıda tek satır `UYARI: ana kopyada ilgisiz commit edilmemiş iş var (baska.txt), dokunulmadı`; Verilen dalın değiştirdiği `yeni.txt` ana kopyada stage'li, olunca işçi koşar, beklenen çıkış 10, çıktıda `yeni.txt` adı ve `commit et ya da geri al, sonra: node mdk-isci.mjs birlestir 7` çözümü tek satırda, `.mdk-log/birlesim-bekliyor.json` 7 kaydında `engel` `["yeni.txt"]`, ana kopya dosyaları bayt bayt aynı; Verilen stage'li ya da kirli `PLAN.md` (dal dokunmasa da), olunca işçi koşar, beklenen çıkış 10 ve `engel` `PLAN.md` içerir; Verilen stage'de silinmiş izlenen `eski.txt` ve stage'e eklenmiş yeni `taslak.txt` (ikisi de dalla ilgisiz), olunca işçi birleştirir, beklenen çıkış 0, `git diff --cached --name-status` koşu öncesiyle aynı (`D eski.txt`, `A taslak.txt`), `taslak.txt` içeriği korunur
  - Ne: `mdk-isci.mjs:74-80`: `bekleyenEkle(no, dal, engel = [])` kayda `engel` yazar. `mdk-isci.mjs:100-111`: `anaKirliEngelVarMi` yerine `anaKirliDurumu(anaHead, dal, epicNo)` → `{ engel, ilgisiz }`; kirli küme = stage'li (`git diff --cached --name-only -z`) ∪ izlenen kirli ∪ izlenmeyen; engel = dal dosyalarıyla çakışanlar (bugünkü önek kuralı) ∪ üstveri yolları (`PLAN.md`, `.mdk/olaylar.jsonl`, `yapilacaklar.json`, `PLAN-gecmis.md`, `epic/<epicNo>/`; `epicNo` `epicBlogu(plan, no)` (`mdk-ortak.mjs:27`) başlığından); kalanı ilgisiz. `mdk-isci.mjs:137-162` (`birlestirDeneme`): engel doluysa `adım N: ana kopya meşgul, birleştirmeye hazır (dal)` ve `engel: a, b — commit et ya da geri al, sonra: node mdk-isci.mjs birlestir N` basılır, `bekleyenEkle(no, dal, engel)`, çıkış 10; değilse stage'li ilgisiz kayıtlar `stageSakla()` ile saklanır, cherry-pick + motor + `[x]` commit'inden sonra `finally` içinde `stageGeriYukle()` (çıkış 9 ve hata yolları dahil), kirli ilgisiz dosya varsa tek satır `UYARI` basılır. Yeni yardımcılar aynı dosyada (~40 satır): `stageSakla()` `git diff-index --cached -z HEAD` ham çıktısından kayıt çıkarır, sonra `git reset -q -- <yollar>`; `stageGeriYukle(kayit)` A/M için `yeniMod yeniSha\tyol`, D için `0 0000…\tyol` satırlarını `git update-index --index-info` stdin'ine verir. `uygulama/kosu.mjs`'e dokunulmaz; mevcut `test/mdk-isci.test.mjs` Senaryo 3 (izlenmeyen kirli `yeni.txt` dalla çakışır → 10) geçmeye devam eder.
  - Kapı: `node test/isci-stage-esnek.test.mjs` (Kabul senaryolarının hepsi denetlenir)

## Hazır çözüm

**391, `mdk-motor.mjs` `storySonucu`:**
```js
const raporlar = [];
const sahnelenen = [];
let yollar = [];
for (let i = 0; i < turler.length; i++) {
  // … mevcut gövde …
  const r = await uygula(kok, olay, sonOlay ? { ...secenek, ekYollar: [...(secenek.ekYollar || []), ...sahnelenen] } : { sahne: true });
  raporlar.push(...(r?.raporlar || []));
  sahnelenen.push(...(r?.yollar || []));
  if (sonOlay) yollar = [...new Set([...(r?.yollar || []), ...sahnelenen])];
}
return { ok: true, raporlar, yollar };
```

**391, `mdk-isci.mjs` `[x]` commit'i:**
```js
const m = await storySonucu(ANA, no, ['story_basladi', 'story_birlesti'], { sahne: true });
if (m.hata) yaz(`UYARI: motor: ${m.hata}`);
for (const r of m.raporlar || []) yaz(r);
const yollar = [...new Set(['PLAN.md', '.mdk/olaylar.jsonl', 'yapilacaklar.json', 'PLAN-gecmis.md', ...(m.yollar || [])])]
  .filter((y) => existsSync(join(ANA, y)));
// add + `commit -- ...yollar` aynen kalır
```

**392, sakla ve geri yükle:**
```js
function stageSakla(yollar) {
  if (!yollar.length) return [];
  const p = git(ANA, 'diff-index', '--cached', '-z', 'HEAD', '--', ...yollar).stdout.split('\0');
  const kayit = [];
  for (let i = 0; i + 1 < p.length; i += 2) {
    const [, , yeniMod, , yeniSha, d] = p[i].split(/[: ]/);
    kayit.push({ yol: p[i + 1], d: d[0], mod: yeniMod, sha: yeniSha });
  }
  git(ANA, 'reset', '-q', '--', ...yollar);
  return kayit;
}
function stageGeriYukle(kayit) {
  if (!kayit.length) return;
  const satir = kayit.map((k) => (k.d === 'D' ? `0 ${'0'.repeat(40)}\t${k.yol}` : `${k.mod} ${k.sha}\t${k.yol}`)).join('\n') + '\n';
  spawnSync('git', ['update-index', '--index-info'], { cwd: ANA, input: satir });
}
```
- Engel kümesi: `META = ['PLAN.md', '.mdk/olaylar.jsonl', 'yapilacaklar.json', 'PLAN-gecmis.md', `epic/${epicNo}/`]`.
- Çakışma kuralı bugünkü önek karşılaştırmasıyla aynı kalır.
- `git` yardımcısının `input` desteklemesi gerekmiyor, doğrudan `spawnSync` yeterli.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; çıkış 10 iletisine bir bilgi satırı eklenir)
- Kod: dosya 2, satır ~75, yeni dosya 2, yeni bağımlılık 0
- Sadeleştirme: tanı ayrı story değil esnetmeye katıldı; yeni kip/bayrak yok; motor dönüşü tek alanla (`yollar`) genişler, sabit yol listesi işçide kalır.

## Doğrulama
- Story kapıları `mdk-adim` ile koşar, ardından hızlı regresyon çalışır (`test/mdk-isci.test.mjs`, `test/isci-motor.test.mjs`, `test/tek-birlestirici.test.mjs`, `test/epic-sonu-motor.test.mjs` yeşil kalmalı).
- Canlı denetim: Epic 104'ün son story'si (392) birleşince ana kopyada `git status --porcelain` içinde `epic/104/is.md` görünmemeli. Rapor `adım 392: [x] işaretlendi` commit'inde olmalı (391 önce geçtiği için 392 düzeltilmiş işçiyle birleşir).
- Push öncesi tam `node test/hepsi.mjs` yeşil olmalı.
