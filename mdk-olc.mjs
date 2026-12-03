#!/usr/bin/env node
// Yürütücü token ölçümü: `.mdk-log/adim*.jsonl` kayıtlarından story başına tur, ilk istem girdisi,
// toplam token ve PLAN.md okuma oranını çıkarır. Epic 56 önce/sonra karşılaştırması için.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const girdi = (t) => (t?.input ?? 0) + (t?.cache?.read ?? 0) + (t?.cache?.write ?? 0);

// JSON satırlarını ayrıştırır; bozuk satırlar atlanır.
export function olc(metin) {
  const r = { tur: 0, ilkGirdi: null, toplam: 0, planOkuma: 0, araclar: {} };
  for (const satir of metin.split('\n')) {
    let o;
    try { o = JSON.parse(satir); } catch { continue; }
    const p = o?.part;
    if (o?.type === 'step_finish' && p) {
      const g = girdi(p.tokens);
      if (r.tur === 0) r.ilkGirdi = g;
      r.tur++;
      r.toplam += g + (p.tokens?.output ?? 0);
    } else if (o?.type === 'tool_use' && p) {
      r.araclar[p.tool] = (r.araclar[p.tool] ?? 0) + 1;
      if (JSON.stringify(p.state?.input ?? {}).includes('PLAN.md')) r.planOkuma++;
    }
  }
  return r;
}

export function medyan(dizi) {
  if (!dizi.length) return null;
  const s = [...dizi].sort((a, b) => a - b);
  return s[s.length >> 1];
}

const sayi = (ad) => Number(ad.replace(/\.jsonl$/, '').split('-').pop()) || 0;

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const arg = process.argv.slice(2);
  let son = Infinity;
  const i = arg.indexOf('--son');
  if (i >= 0) { son = Number(arg[i + 1]); arg.splice(i, 2); }
  const kok = resolve(arg[0] ?? '.');
  const logDir = join(kok, '.mdk-log');
  const dosyalar = existsSync(logDir)
    ? readdirSync(logDir).filter((f) => /^adim.*\.jsonl$/.test(f))
    : [];
  const kayitli = dosyalar
    .map((ad) => ({ ad, o: olc(readFileSync(join(logDir, ad), 'utf8')) }))
    .filter((x) => x.o.tur > 0)
    .sort((a, b) => sayi(b.ad) - sayi(a.ad))
    .slice(0, son);
  if (!kayitli.length) {
    console.log('ölçülecek kayıt yok');
  } else {
    for (const { ad, o } of kayitli) {
      console.log(`${ad} tur ${o.tur} · ilk girdi ${o.ilkGirdi} · toplam ${o.toplam} · PLAN ${o.planOkuma}`);
    }
    const tur = medyan(kayitli.map((x) => x.o.tur));
    const ilk = medyan(kayitli.map((x) => x.o.ilkGirdi));
    const top = medyan(kayitli.map((x) => x.o.toplam));
    const planOran = Math.round((100 * kayitli.filter((x) => x.o.planOkuma > 0).length) / kayitli.length);
    console.log(`medyan: tur ${tur} · ilk girdi ${ilk} · toplam ${top} · PLAN okuyan %${planOran} (n=${kayitli.length})`);
  }
}
