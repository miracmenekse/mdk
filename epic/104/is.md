# Epic sonu sadelik raporu commit edilmeden stage'de kalıyor

## Sorun
Bir Epic'in son story'si geçince motor (`mdk-motor.mjs` `epicSonuIsle`, ~satır 197-235) sadelik raporunu `epic/<no>/is.md`'ye yazar ve `git add` eder. Sahne kipinde (`sahne` doğru) commit'i çağırana bırakır. Paralel/işçi akışında bu dosya commit'e girmeden ana kopyada stage'de kalıyor.

## Etkisi
`mdk-isci.mjs` `anaKirliEngelVarMi` (~satır 100) ana kopyada stage'de herhangi bir değişiklik görünce birleştirmeyi durdurur (çıkış 10). Epic 101 ve Epic 103 bitince sıradaki story'lerin birleştirmesi bu yüzden iki kez durdu; rapor elle commit edildi.

## Beklenen
- Epic sonu raporu, onu üreten olayın commit'ine (ya da hemen ardından ayrı bir commit'e) girer; ana kopyada stage'de iş bırakılmaz.
- Ayrıca değerlendirilecek: `anaKirliEngelVarMi` yalnız birleşecek dalın dokunduğu yollarla çakışan stage'li değişikliklerde mi engellemeli (başka oturumun ilgisiz stage'li dosyası da aynı engeli yaratıyor).

## Kararlar
- 2026-12-14 18:44 · onay
- 2026-12-14 18:52 · onay
- 2026-12-14 18:53 · onay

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
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~75 satır, +2 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; çıkış 10 iletisine bir bilgi satırı eklenir)
- Kod: dosya 2, satır ~75, yeni dosya 2, yeni bağımlılık 0
- Sadeleştirme: tanı ayrı story değil esnetmeye katıldı; yeni kip/bayrak yok; motor dönüşü tek alanla (`yollar`) genişler, sabit yol listesi işçide kalır.

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 2→2, satır ~75→114, yeni dosya 2→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; çıkış 10 iletisine bir bilgi satırı eklenir)
- Büyüyen dosya: .mdk/olaylar.jsonl
