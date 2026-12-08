// Uzlaştırıcı: yarıda kalan story koşularını bulur ve toparlar.
// Koşu kaydı: `.mdk-log/kosu/<no>.json` = { no, asama, pid, worktree, dal, nabiz } (mdk-isci yazar, bitince siler).
// Süreci ölmüş kayıt: worktree silinir, kayıt kalkar, story_yarida_kaldi olayı ("adım N: yarıda kaldı") yazılır.
// Kullanım: node mdk-uzlas.mjs   (proje kökünde; çıktı: temizlenen ve yaşayan koşular)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { storySonucu } from './mdk-motor.mjs';

const kosuDizini = (kok) => join(kok, '.mdk-log', 'kosu');
const git = (kok, ...a) => spawnSync('git', a, { cwd: kok, encoding: 'utf8' });

// pid yaşıyor mu (sinyal 0: yalnız varlık denetimi; EPERM = yaşıyor ama başkasının)
export function pidCanli(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

export function kosuKaydiYaz(kok, no, alanlar) {
  mkdirSync(kosuDizini(kok), { recursive: true });
  const yol = join(kosuDizini(kok), `${no}.json`);
  let eski = {};
  try { eski = JSON.parse(readFileSync(yol, 'utf8')); } catch {}
  writeFileSync(yol, JSON.stringify({ ...eski, no: Number(no), ...alanlar, nabiz: Date.now() }) + '\n');
}

export function kosuKaydiSil(kok, no) {
  rmSync(join(kosuDizini(kok), `${no}.json`), { force: true });
}

export function kosuKayitlari(kok) {
  const d = kosuDizini(kok);
  if (!existsSync(d)) return [];
  const liste = [];
  for (const f of readdirSync(d)) {
    if (!/^\d+\.json$/.test(f)) continue;
    try { liste.push({ dosya: join(d, f), ...JSON.parse(readFileSync(join(d, f), 'utf8')) }); } catch {}
  }
  return liste;
}

function worktreeSil(kok, wt) {
  if (!wt) return;
  if (existsSync(wt)) git(kok, 'worktree', 'remove', '--force', wt);
  if (existsSync(wt)) rmSync(wt, { recursive: true, force: true });
  git(kok, 'worktree', 'prune');
}

// Ölü kayıtları toparlar; { temizlenen: [no], canli: [no], uyarilar: [] } döner. Hata fırlatmaz.
export async function uzlastir(kok, { canli = pidCanli } = {}) {
  const sonuc = { temizlenen: [], canli: [], uyarilar: [] };
  for (const k of kosuKayitlari(kok)) {
    const no = Number(k.no);
    if (canli(k.pid)) { sonuc.canli.push(no); continue; }
    worktreeSil(kok, k.worktree);
    rmSync(k.dosya, { force: true });
    const m = await storySonucu(kok, no, ['story_yarida_kaldi'], { mesaj: `adım ${no}: yarıda kaldı (${k.asama || 'koşu'})` });
    if (m.hata) sonuc.uyarilar.push(`adım ${no}: ${m.hata}`);
    sonuc.temizlenen.push(no);
  }
  return sonuc;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await uzlastir(process.cwd());
  for (const u of s.uyarilar) process.stderr.write(`UYARI: ${u}\n`);
  process.stdout.write(`yarıda kalan toparlandı: ${s.temizlenen.join(', ') || 'yok'} · süren: ${s.canli.join(', ') || 'yok'}\n`);
}
