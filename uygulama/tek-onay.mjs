// Uygulamada tek onay (story 255): "Planı onayla" onaylanan planı `mdk-epic.mjs plan-onay` ile PLAN.md'ye yazar.
// İçe aktarımda yan etki yok; mdk-plan-onay.mjs yalnız çağrıldığında dinamik yüklenir.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Plandaki story ve senaryo sayısı (plan kartında "N story · M senaryo").
export async function planOzeti(plan, mdkKok) {
  const { planStoryleri } = await import(pathToFileURL(join(mdkKok, 'mdk-plan-onay.mjs')).href);
  const storyler = planStoryleri(plan);
  return { story: storyler.length, senaryo: storyler.reduce((t, s) => t + s.senaryo, 0) };
}

// Plan geçici dosyaya yazılır, `mdk-epic.mjs plan-onay` koşar. Başarısızsa neden stderr'den okunur.
export async function planOnayla({ kok, mdkKok, epic, plan }) {
  const gecici = await mkdtemp(join(tmpdir(), 'mdk-plan-'));
  try {
    const dosya = join(gecici, 'plan.md');
    await writeFile(dosya, plan);
    const { kod, stderr } = await new Promise((coz) => {
      const c = spawn(process.execPath, [join(mdkKok, 'mdk-epic.mjs'), 'plan-onay', String(epic), dosya], {
        cwd: kok,
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
        stdio: ['ignore', 'ignore', 'pipe'],
      });
      let hata = '';
      c.stderr.on('data', (d) => { hata += d; });
      c.on('error', (e) => coz({ kod: 1, stderr: String(e.message) }));
      c.on('close', (k) => coz({ kod: k, stderr: hata }));
    });
    if (kod === 0) return { tamam: true, ...(await planOzeti(plan, mdkKok)) };
    return { tamam: false, hata: stderr.trim().slice(0, 300) || 'plan-onay başarısız' };
  } finally {
    await rm(gecici, { recursive: true, force: true }).catch(() => {});
  }
}
