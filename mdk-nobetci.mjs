// Test penceresi nöbetçisi: pencereyi açan süreç nasıl ölürse ölsün pencereyi (çocuk + torunları) kapatır.
import { spawn } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { agacOldur } from './mdk-ortak.mjs';

const canli = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

export function nobetciBaslat({ ebeveyn, cocuk, aralik = 500 }) {
  const n = spawn(process.execPath, [fileURLToPath(import.meta.url), String(ebeveyn), String(cocuk), String(aralik)], {
    detached: true, stdio: 'ignore', windowsHide: true,
  });
  n.unref();
  return n.pid;
}

const buDosya = (() => { try { return realpathSync(fileURLToPath(import.meta.url)); } catch { return resolve(fileURLToPath(import.meta.url)); } })();
const calisan = (() => { try { return process.argv[1] && realpathSync(resolve(process.argv[1])) === buDosya; } catch { return false; } })();

if (calisan) {
  const ebeveyn = Number(process.argv[2]);
  const cocuk = Number(process.argv[3]);
  const aralik = Math.max(10, Number(process.argv[4]) || 500);
  if (!ebeveyn || !cocuk) process.exit(1);
  let bitiyor = false;
  const zaman = setInterval(() => {
    if (bitiyor) return;
    if (!canli(cocuk)) { bitiyor = true; clearInterval(zaman); process.exit(0); }
    if (!canli(ebeveyn)) {
      bitiyor = true; clearInterval(zaman);
      agacOldur(cocuk, 'SIGTERM');
      setTimeout(() => {
        if (canli(cocuk)) agacOldur(cocuk, 'SIGKILL');
        process.exit(0);
      }, 2000);
    }
  }, aralik);
}
