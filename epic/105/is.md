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
Sadelik öngörüsü: orta · kullanıcıya yeni 3 · kod ~220 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 2, durum 1 (adlar: yük yuvası, KARARSIZ; durum `yuk_bekliyor`; ayar `yukTavan`/`MDK_YUK_TAVAN`, `MDK_PARALEL_TAVAN`)
- Kod: dosya 7, satır ~220, yeni dosya 1 (`mdk-yuk.mjs`), yeni bağımlılık 0
- Sadeleştirme: üç ayrı regresyon çağrısı (ön, kapı sonrası, işçinin rebase sonrası) tek `regresyonKos`'a toplanır; `mdk-isci.mjs`'teki kopya `spawnSync` kalkar. `paralelTavan` anlamını korur, gerekçesi kota olur. `ayarOku` tam şekil karşılaştıran test yok, `yukTavan` mevcut kapıları kırmaz.
- Kapsam dışı: Ayarlar menüsü arayüzü (Epic 85), adım kapısının yuvaya alınması, `test/hepsi.mjs` iç paralelliği.
- Doğrulama: 4 kapı yeşil → planlayıcı yeni testleri `SIRALI`/`YAVAS`'a kaydeder → tam `node test/hepsi.mjs` → 5–6 bağımsız story `MDK_YUK_TAVAN=3` ile aynı anda koşulur; `yuk_bekliyor` görülür, hiçbir story çıkış 4 vermez.

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 7→4, satır ~220→76, yeni dosya 1→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 2, durum 1 (adlar: yük yuvası, KARARSIZ; durum `yuk_bekliyor`; ayar `yukTavan`/`MDK_YUK_TAVAN`, `MDK_PARALEL_TAVAN`)
- Büyüyen dosya: .mdk/olaylar.jsonl, mdk-adim.mjs
