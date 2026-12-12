#!/usr/bin/env node
// Koruma kancası (Claude Code PreToolUse, Edit|Write|MultiEdit|Bash): planlayıcı oturumu durum dosyalarına ve
// süreç komutlarına doğrudan dokunamaz; durum yalnız motordan (mdk_plan_gonder, uygulama onayı) değişir.
// stdin: kanca girdisi JSON. Yasak çağrıda çıkış 2 ve neden stderr'e (Claude'a geri gider); yoksa çıkış 0.
// MDK_KORUMA=0 korumayı kapatır. Yalnız Node yerleşikleri.
import { readFileSync } from 'node:fs';
import { basename, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Durum dosyaları: motorun izdüşümleri ve olay günlüğü
const DURUM_DOSYALARI = ['PLAN.md', 'PLAN-gecmis.md', 'yapilacaklar.json', '.mdk/olaylar.jsonl'];
const DURUM_RE = /(?:^|[\s'"/=<>|;&(])(?:PLAN\.md|PLAN-gecmis\.md|yapilacaklar\.json|\.mdk\/olaylar\.jsonl|olaylar\.jsonl)(?=$|[\s'";|&)])/;
const ONERI = 'Durum dosyaları motorun izdüşümüdür: planı mdk_plan_gonder ile gönder, onayı kullanıcı uygulamada verir. Okumak serbest.';

// Bash: yazma kalıpları (yönlendirme, yerinde düzenleme, tee/cp/mv hedefi) yalnız durum dosyasına yöneldiyse red
const YAZMA_KALIPLARI = [
  />>?\s*['"]?[^\s'";|&]*(?:PLAN\.md|PLAN-gecmis\.md|yapilacaklar\.json|olaylar\.jsonl)/,
  /\b(?:sed|perl|ruby)\b[^|;&]*\s-[a-zA-Z]*i\b[^|;&]*(?:PLAN\.md|PLAN-gecmis\.md|yapilacaklar\.json|olaylar\.jsonl)/,
  /\btee\b[^|;&]*(?:PLAN\.md|PLAN-gecmis\.md|yapilacaklar\.json|olaylar\.jsonl)/,
  /\b(?:cp|mv|rm|truncate)\b[^|;&]*(?:PLAN\.md|PLAN-gecmis\.md|yapilacaklar\.json|olaylar\.jsonl)/,
  /writeFileSync\([^)]*(?:PLAN\.md|yapilacaklar\.json|olaylar\.jsonl)/,
];
const KOMUT_YASAK = [
  { re: /mdk-epic(?:\.mjs)?\s+(?:gelistir|karar|plan-onay|iptal)\b/, neden: 'Epic akışı komutları (gelistir, karar, plan-onay, iptal) motorundur: planı mdk_plan_gonder ile gönder, onayı kullanıcı verir.' },
  { re: /\bgit\s+(?:-C\s+\S+\s+)?cherry-pick\b/, neden: 'git cherry-pick yasak: birleştirmeyi mdk-isci yapar.' },
  { re: /\bgit\s+(?:-C\s+\S+\s+)?reset\b[^|;&]*--hard\b/, neden: 'git reset --hard yasak: commit edilmemiş işi siler; geri almayı mdk-geri-al yapar.' },
];

function durumDosyasi(yol, kok) {
  if (typeof yol !== 'string' || !yol) return null;
  const tam = isAbsolute(yol) ? yol : resolve(kok, yol);
  const goreli = relative(kok, tam).split('\\').join('/');
  if (DURUM_DOSYALARI.includes(goreli)) return goreli;
  if (['PLAN.md', 'PLAN-gecmis.md', 'yapilacaklar.json'].includes(basename(tam)) && !goreli.startsWith('..') && !goreli.includes('/')) return goreli;
  return /(?:^|\/)\.mdk\/olaylar\.jsonl$/.test(tam) ? '.mdk/olaylar.jsonl' : null;
}

export function korumaDenetle(girdi) {
  const kok = girdi?.cwd || process.cwd();
  const arac = girdi?.tool_name || '';
  const g = girdi?.tool_input || {};
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(arac)) {
    const d = durumDosyasi(g.file_path || g.notebook_path, kok);
    if (d) return `${d} doğrudan düzenlenemez. ${ONERI}`;
    return null;
  }
  if (arac === 'Bash') {
    const k = String(g.command || '');
    for (const y of KOMUT_YASAK) if (y.re.test(k)) return y.neden;
    if (DURUM_RE.test(k) && YAZMA_KALIPLARI.some((re) => re.test(k))) return `Komut bir durum dosyasına yazıyor. ${ONERI}`;
  }
  return null;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.env.MDK_KORUMA === '0') process.exit(0);
  let girdi = null;
  try { girdi = JSON.parse(readFileSync(0, 'utf8')); } catch { process.exit(0); } // okunamayan girdi: engelleme
  const neden = korumaDenetle(girdi);
  if (neden) { process.stderr.write(`MDK koruma: ${neden}\n`); process.exit(2); }
  process.exit(0);
}
