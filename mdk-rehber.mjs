// Görev istemine eklenecek rehber: esit/*.SKILL.md gövdesini YAML başlığı olmadan döndürür.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DOSYA = {
  kapi: 'mdk-kapi.SKILL.md',
  kod: 'mdk-kod.SKILL.md',
  eskale: 'mdk-kod.SKILL.md',
  mekanik: 'mdk-kod.SKILL.md',
};

// Rehber açık mı: MDK_REHBER=0 kapatır; MDK_AB=rehber ise yalnız çift numaralı story'lerde açık.
export function rehberAcik(n, env = process.env) {
  if (env.MDK_REHBER === '0') return false;
  if (env.MDK_AB === 'rehber') return Number(n) % 2 === 0;
  return true;
}

export function rehberMetni(gorev, { selfDir, env = process.env, n } = {}) {
  if (!rehberAcik(n, env)) return '';
  const ad = DOSYA[gorev];
  if (!ad || !selfDir) return '';
  const yol = join(selfDir, 'esit', ad);
  if (!existsSync(yol)) return '';
  const govde = readFileSync(yol, 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim();
  return govde ? `## Rehber\n\n${govde}` : '';
}
