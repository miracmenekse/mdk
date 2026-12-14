# Epic 105 — Paralel tavan: story'yi değil, ağır işi (regresyonu) sınırla

## Bağlam
7 story aynı anda koşunca her biri kendi worktree'sinde `HEPSI_HIZLI=1 node test/hepsi.mjs` koştu (ön regresyon + kapı sonrası regresyon + `mdk-isci birlestir` rebase regresyonu). Yük altında kararsız testler (tasima-figma, Electron e2e) zaman aşımına düştü, hepsi çıkış 4 verdi. 3'lü partilerde sorun çıkmadı.

Kullanıcı kararı: story sayısını düşürmek yerine **kodlama paralel kalsın, makineyi yoran doğrulama sınırlansın.** Story'lerin çoğu zamanı modelin yanıtını (ağ) beklerken geçer ve bu hafiftir. Ağır olan regresyondur. Bu yüzden makine çapında bir **yük yuvası** (semafor) geliyor: aynı anda en çok K regresyon koşar, sonraki story sırasını bekler. Bekleyen story'nin modeli ise kod yazmayı sürdürebilir.

- Yuva dizini `~/.cache/mdk/yuk/`, `MDK_KILIT` ile değişir. `mdk-isci.mjs:36` `KILIT_DIZIN` ile aynı yer. Makine çapındadır: farklı projeler ve worktree'ler aynı yuvaları paylaşır.
- K = `MDK_YUK_TAVAN`. Yoksa ya da geçersizse `max(1, min(3, floor(çekirdek/2)))`: bu Mac'te (8 çekirdek) 3, yani ölçülmüş güvenli değer.
- Uygulama: `ayar.json` `yukTavan`, koşu yöneticisi tarafından çocuk sürece `MDK_YUK_TAVAN` olarak geçirilir. Ayarlar menüsündeki arayüzü Epic 85'e kalır (Epic 94 notuyla aynı).
- Story tavanı (`paralelTavan`, varsayılan 5) kalır. Artık makineyi değil kotayı korur. CLI `mdk-paralel.mjs` da `MDK_PARALEL_TAVAN` ortam değişkeniyle aynı tavanı alır: kayan havuz, biten story'nin yerine sıradaki başlar.
- **İç içe koşu:** regresyon içindeki testler `mdk-adim`/`mdk-isci` koşturabilir. `regresyonKos` çocuk ortama `MDK_YUK_TUTULU=1` koyar; bunu gören `yukAl` yuva almaz (boş `birak`). Bekleme süreyle sınırlıdır (`MDK_YUK_BEKLE` sn, varsayılan `SURE`=600): süre dolunca açık mesajla kırmızı döner, sonsuza dek asılmaz.
- **Electron e2e:** `hepsi.mjs` pencereleri yalnız kendi koşusunda sıraya sokar. İki story'nin regresyonu aynı anda e2e koşarsa iki pencere çakışır (`hepsi.mjs:66-67`). Bu yüzden regresyon e2e koşacaksa (`HEPSI_HIZLI!=='1'` ya da `HEPSI_YOLLAR`'da `uygulama/` varsa) `regresyonKos` ayrıca tavanı 1 olan `e2e` yuvasını alır. Sıra her zaman önce e2e, sonra genel: iki kilit birbirini kilitleyemez.
- **Kararsız test (3. sorunuz):** ilk kararınızla çelişmiyor, onu tamamlıyor. Yuva yükü düşürür, kararsızlık büyük ölçüde kaybolmalı. Yeniden deneme ise kalan nadir vakalar için emniyet ağı. Regresyon kırmızı çıkarsa yalnız `BAŞARISIZ:` satırındaki test dosyaları yuva içinde bir kez tek tek yeniden koşulur. Hepsi geçerse `KARARSIZ: <test>` basılır ve sonuç yeşil sayılır. Biri yine kırmızıysa gerçek kırmızıdır ve çıkış 4 eskisi gibi kalır. Yeniden koşu `hepsi.mjs:41-42` ile aynı ortamı kullanır (`MDK_INCELE_OTO=0`, `MDK_AB`/`MDK_REHBER`/`MDK_OZDENETIM` silinir). `test/hepsi.mjs`'e story içinde dokunulmaz, çünkü koşturucu kod görevinde `test/*` yazdırmaz ve dosya ortaktır.
- **Planlayıcı işi (story'ler geçtikten sonra, ayrı commit):** yeni kapıları `test/hepsi.mjs`'e kaydet. `yuk-yuva`, `yuk-regresyon` ve `paralel-tavan-cli` zamanlamaya dayalı oldukları için `SIRALI`'ya girer. `paralel-tavan-cli` tam paralel → işçi → adım zincirini koştuğu için ayrıca `YAVAS`'a girer.

## Senaryolar
1. Verilen `MDK_YUK_TAVAN=2` ve iki yuva canlı süreçlerde dolu, üçüncü süreç yuva istemesi olunca, beklenen bekler ve biri bırakınca alır.
2. Verilen bir yuva dosyası ölü PID'ye ait, yuva istemesi olunca, beklenen yuva hemen geri alınır.
3. Verilen `MDK_YUK_TUTULU=1` ve yuvalar dolu, yuva istemesi olunca, beklenen beklemeden boş `birak` döner. Verilen yuvalar dolu ve `MDK_YUK_BEKLE=1`, olunca, beklenen ~1 sn sonra açık hata.
4. Verilen `MDK_YUK_TAVAN` yok, `x` ya da `0`, tavan sorulması olunca, beklenen `max(1, min(3, floor(cpus/2)))`.
5. Verilen tavan 1 ve iki süreç, aynı anda regresyon koşması olunca, beklenen regresyonların zaman aralıkları çakışmaz.
6. Verilen tavan 3 ve iki süreç `HEPSI_YOLLAR=uygulama/x.mjs` ile, aynı anda regresyon koşması olunca, beklenen e2e yuvası yüzünden aralıklar çakışmaz.
7. Verilen hepsi.mjs bir testi düşürüyor ama test tek başına geçiyor, regresyon koşulması olunca, beklenen sonuç ok ve çıktıda `KARARSIZ: <test>`. Verilen test tek başına da kırmızı, olunca, beklenen sonuç kırmızı ve çıktıda `BAŞARISIZ:` var.
8. Verilen `MDK_PARALEL_TAVAN=1` ve iki story, `mdk-paralel.mjs 1 2` koşulması olunca, beklenen koşular üst üste binmez ve ikisi de ana dala alınır. Verilen değer geçersiz, olunca, beklenen tavan 5 ve iki story aynı anda başlar.
9. Verilen `ayar.json` `yukTavan: 2`, uygulamanın story başlatması olunca, beklenen çocuk ortamında `MDK_YUK_TAVAN=2`. Verilen değer yok ya da geçersiz, olunca, beklenen anahtar yok (makine varsayılanı).

## Story'ler

- [ ] 395. Makine çapında yük yuvası: yukTavani, yukAl/birak
  - Kabul: Verilen MDK_YUK_TAVAN=2 ve iki yuva başka canlı süreçlerde dolu, üçüncü sürecin yukAl çağrısı olunca, beklenen biri bırakana kadar bekler sonra alır; Verilen yuva dosyasındaki PID ölü, yukAl çağrısı olunca, beklenen o yuva hemen geri alınır; Verilen MDK_YUK_TUTULU=1 ya da yuvalar dolu ve MDK_YUK_BEKLE=1, yukAl çağrısı olunca, beklenen ilkinde beklemeden boş birak, ikincisinde ~1 sn sonra 'yük yuvası' geçen hata; Verilen MDK_YUK_TAVAN yok/'x'/'0', yukTavani çağrısı olunca, beklenen max(1, min(3, floor(os.cpus().length/2)))
  - Ne: `mdk-yuk.mjs:1-80` yeni modül. `yukTavani(env)`; `yukAl({ ad, dizin, tavan, beklerken })`, eşzamanlı (sync): `<dizin>/<ad>-<i>.pid` dosyasını `wx` bayrağıyla atomik oluşturur. Ölü PID'yi (`process.kill(pid,0)` ESRCH) yeniden okuyup hâlâ aynıysa siler ve yeniden dener. Boş yuva yoksa `Atomics.wait` ile ~300 ms uyuyup dener; `MDK_YUK_BEKLE` (varsayılan `SURE`, o da yoksa 600) sn dolunca hata fırlatır. `MDK_YUK_TUTULU=1` ise boş `birak` döner. `{ birak }` döner, `process.on('exit')` ile de bırakır. `yukDizini(env)` = `MDK_KILIT || ~/.cache/mdk` + `/yuk`.
  - Kapı: `node test/yuk-yuva.test.mjs`

- [ ] 396. Regresyon yük yuvası içinde koşar; kararsız test tek tek yeniden denenir
  - Bağlı: 395
  - Kabul: Verilen MDK_YUK_TAVAN=1 ve iki süreç (sahte hepsi.mjs başlangıç/bitiş zamanını dosyaya yazar), aynı anda regresyonKos çağrısı olunca, beklenen iki aralık çakışmaz; Verilen MDK_YUK_TAVAN=3 ve iki süreç HEPSI_YOLLAR='uygulama/x.mjs' ile, aynı anda regresyonKos çağrısı olunca, beklenen e2e yuvası yüzünden aralıklar çakışmaz; Verilen sahte hepsi.mjs 'BAŞARISIZ: test/a.test.mjs' basıp 1 ile çıkıyor ve test/a.test.mjs tek başına 0 dönüyor, regresyonKos çağrısı olunca, beklenen ok true ve metinde 'KARARSIZ: test/a.test.mjs'; Verilen test/a.test.mjs tek başına da 1 dönüyor, olunca, beklenen ok false ve metinde 'BAŞARISIZ: test/a.test.mjs'
  - Ne: `mdk-yuk.mjs:80-130` `regresyonKos({ kok, hepsi, env, beklerken })`: e2e koşacaksa (`env.HEPSI_HIZLI!=='1'` ya da `HEPSI_YOLLAR`'da `uygulama/`) önce `e2e` yuvasını (tavan 1), sonra genel yuvayı alır. Çocuk ortama `MDK_YUK_TUTULU=1` koyar. `node <hepsi>` koşar; kırmızıysa `BAŞARISIZ: (\S+)` dosyalarını tek tek `node <t>` ile, `hepsi.mjs:41-42` ortamıyla (`MDK_INCELE_OTO=0`, `MDK_AB`/`MDK_REHBER`/`MDK_OZDENETIM` silinmiş) yeniden koşar. `{ ok, metin, kararsiz[] }` döner ve yuvaları ters sırada bırakır. Yuva hatası `{ ok:false, metin: hata }` olur. `mdk-adim.mjs:197-216` `regresyon()` .mjs dalında `regresyonKos`'u kullanır; yuva beklenirken `yazDurum('',0,'yuk_bekliyor')`. `mdk-isci.mjs:168-176` rebase sonrası regresyon da `regresyonKos` ile koşar.
  - Kapı: `node test/yuk-regresyon.test.mjs`

- [ ] 397. CLI mdk-paralel.mjs kayan havuzla MDK_PARALEL_TAVAN'a uyar
  - Kabul: Verilen MDK_PARALEL_TAVAN=1 ve iki ayrı dosyalı story (sahte opencode başlangıç/bitiş zamanını yazar), mdk-paralel.mjs 1 2 koşusu olunca, beklenen iki koşu aralığı çakışmaz, ikisi de ana dala alınır, çıkış 0; Verilen MDK_PARALEL_TAVAN='x', aynı koşu olunca, beklenen iki story aynı anda başlar (aralıklar çakışır), çıkış 0
  - Ne: `mdk-paralel.mjs:25-37` `Promise.all` yerine en çok `tavan` işçi açık tutan kayan havuz; `tavan` = `MDK_PARALEL_TAVAN` pozitif tam sayıysa o, değilse 5. Birleştirme sırası (`:46-56`) değişmez.
  - Kapı: `node test/paralel-tavan-cli.test.mjs`

- [ ] 398. Uygulama ayar.json yukTavan değerini koşulara MDK_YUK_TAVAN olarak geçirir
  - Kabul: Verilen ayar.json {yukTavan:2}, ayarOku çağrısı olunca, beklenen yukTavan 2; Verilen değer yok/0/'x', ayarOku çağrısı olunca, beklenen null ve ayarYaz verilmeyen yukTavan'ı korur; Verilen kosuYoneticisi({ yukTavan: () => 2, spawn: sahte }), story başlatılması olunca, beklenen sahte spawn'a giden env.MDK_YUK_TAVAN '2'; yukTavan null dönerse env'de MDK_YUK_TAVAN anahtarı yok
  - Ne: `uygulama/ayar.mjs:7-38` `yukTavan` alanı (pozitif tam sayı ya da null) okuma/yazma/koruma; `uygulama/kosu.mjs:80-90` `yukTavan = () => null` seçeneği, `:215-222` env'e koşullu `MDK_YUK_TAVAN`; `uygulama/ana.mjs:125-128` `yukTavan: () => ayarOku(ayarDosyasi()).yukTavan`.
  - Kapı: `node test/yuk-tavan-ayar.test.mjs`

Paralellik: 395 → 396 sıralı (Bağlı). 397 ve 398 farklı dosyalarda, 395 ile aynı anda koşabilir.

## Hazır çözüm
`mdk-yuk.mjs` iskeleti (yürütücü için yön; kapı belirleyicidir):

```js
import { mkdirSync, openSync, closeSync, writeSync, readFileSync, unlinkSync } from 'node:fs';
import { cpus, homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

export const yukDizini = (env = process.env) => join(env.MDK_KILIT || join(homedir(), '.cache', 'mdk'), 'yuk');
export function yukTavani(env = process.env) {
  const n = Number(env.MDK_YUK_TAVAN);
  return Number.isInteger(n) && n > 0 ? n : Math.max(1, Math.min(3, Math.floor(cpus().length / 2)));
}
const uyu = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const canli = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

export function yukAl({ ad = 'yuk', dizin = yukDizini(), tavan = yukTavani(), beklerken } = {}) {
  if (process.env.MDK_YUK_TUTULU === '1') return { birak() {} };
  mkdirSync(dizin, { recursive: true });
  const sinirSn = Number(process.env.MDK_YUK_BEKLE || process.env.SURE || 600);
  const t0 = Date.now(); let haber = false;
  const pidOku = (f) => { try { return Number(readFileSync(f, 'utf8').trim()) || 0; } catch { return 0; } };
  for (;;) {
    for (let i = 0; i < tavan; i++) {
      const f = join(dizin, `${ad}-${i}.pid`);
      try {
        const fd = openSync(f, 'wx'); writeSync(fd, String(process.pid)); closeSync(fd);
        let bitti = false; const birak = () => { if (!bitti) { bitti = true; try { unlinkSync(f); } catch {} } };
        process.on('exit', birak); return { birak };
      } catch {
        const pid = pidOku(f);
        if (pid && !canli(pid) && pidOku(f) === pid) { try { unlinkSync(f); } catch {} i--; } // yalnız aynı ölü PID'yi sil
      }
    }
    if (Date.now() - t0 > sinirSn * 1000) throw new Error(`yük yuvası ${sinirSn} sn içinde boşalmadı (${dizin})`);
    if (!haber) { haber = true; beklerken?.(); }
    uyu(300);
  }
}

const e2eKosar = (env) => env.HEPSI_HIZLI !== '1' || String(env.HEPSI_YOLLAR || '').split(',').some((y) => y.trim().replace(/^\.\//, '').startsWith('uygulama/'));
const testOrtami = (env) => { const t = { MDK_INCELE_OTO: '0', ...env }; for (const k of ['MDK_AB', 'MDK_REHBER', 'MDK_OZDENETIM']) delete t[k]; return t; };

export function regresyonKos({ kok, hepsi, env, beklerken }) {
  const tutulan = [];
  try {
    if (e2eKosar(env)) tutulan.push(yukAl({ ad: 'e2e', tavan: 1, beklerken })); // önce e2e, sonra genel: kilit sırası sabit
    tutulan.push(yukAl({ beklerken }));
  } catch (e) { tutulan.reverse().forEach((y) => y.birak()); return { ok: false, metin: String(e.message), kararsiz: [] }; }
  try {
    const cenv = { ...env, MDK_YUK_TUTULU: '1' };
    const r = spawnSync(process.execPath, [hepsi], { cwd: kok, env: cenv, encoding: 'utf8', maxBuffer: 256 << 20 });
    let metin = (r.stdout || '') + (r.stderr || '');
    if (r.status === 0) return { ok: true, metin, kararsiz: [] };
    const dusen = [...metin.matchAll(/^BAŞARISIZ: (\S+)/gm)].map((m) => m[1]);
    if (!dusen.length) return { ok: false, metin, kararsiz: [] };
    const hala = dusen.filter((t) => spawnSync(process.execPath, [t], { cwd: kok, env: testOrtami(cenv), encoding: 'utf8', maxBuffer: 64 << 20 }).status !== 0);
    if (hala.length) return { ok: false, metin, kararsiz: [] };
    metin += dusen.map((t) => `KARARSIZ: ${t}`).join('\n') + '\n';
    return { ok: true, metin, kararsiz: dusen };
  } finally { tutulan.reverse().forEach((y) => y.birak()); }
}
```

- `mdk-adim.mjs` `regresyon()`: `.sh` dalı aynı kalır. `.mjs` dalı `regresyonKos({ kok: process.cwd(), hepsi: HEPSI, env: temizOrtam({...}), beklerken: () => yazDurum('', 0, 'yuk_bekliyor') })` olur. Ön regresyondaki `BAŞARISIZ` filtreli rapor değişmez.
- `mdk-paralel.mjs` havuzu: `let s = 0; const isci = async () => { while (s < NOS.length) await bir(NOS[s++]); }; await Promise.all(Array.from({ length: Math.min(tavan, NOS.length) }, isci));`.
- Testlerde `MDK_KILIT` geçici dizine yönlenir, böylece makinedeki gerçek yuvalara dokunulmaz.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 2, durum 1 (adlar: yük yuvası, KARARSIZ; durum `yuk_bekliyor`; ayar `yukTavan`/`MDK_YUK_TAVAN`, `MDK_PARALEL_TAVAN`)
- Kod: dosya 7, satır ~220, yeni dosya 1 (`mdk-yuk.mjs`), yeni bağımlılık 0
- Sadeleştirme: üç ayrı regresyon çağrısı (ön, kapı sonrası, işçinin rebase sonrası) tek `regresyonKos`'a toplanır; `mdk-isci.mjs`'teki kopya `spawnSync` kalkar. `paralelTavan` anlamını korur, gerekçesi kota olur. `ayarOku` tam şekil karşılaştıran test yok, `yukTavan` mevcut kapıları kırmaz.
- Kapsam dışı: Ayarlar menüsü arayüzü (Epic 85), adım kapısının yuvaya alınması, `test/hepsi.mjs` iç paralelliği.
- Doğrulama: 4 kapı yeşil → planlayıcı yeni testleri `SIRALI`/`YAVAS`'a kaydeder → tam `node test/hepsi.mjs` → 5–6 bağımsız story `MDK_YUK_TAVAN=3` ile aynı anda koşulur; `yuk_bekliyor` görülür, hiçbir story çıkış 4 vermez.
