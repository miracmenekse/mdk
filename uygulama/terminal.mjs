// Terminal yöneticisi (story 257): her Epic için gerçek `claude`'u node-pty ile bir terminalde çalıştırır.
// İçe aktarımda yan etki yok; node-pty yalnız ptyYukle() çağrılınca yüklenir.

import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const burada = dirname(fileURLToPath(import.meta.url));
// Epic'ten bağımsız "genel" proje oturumunun anahtarı (story ... adım 389)
const GENEL = 'genel';
export const GENEL_ANAHTAR = GENEL;
const KURULUM_METNI =
  'Claude Code kurulu değil.\r\nKurulum: https://claude.com/claude-code (macOS: curl -fsSL https://claude.ai/install.sh | bash)\r\n';

// node-pty'yi yükler. npm yükleme betiklerini engellediği için macOS/Linux'ta spawn-helper'a çalıştırma izni verilir.
export function ptyYukle() {
  if (process.platform !== 'win32') {
    const yardimci = join(burada, 'node_modules', 'node-pty', 'prebuilds', `${process.platform}-${process.arch}`, 'spawn-helper');
    // paketli uygulamada yol asar içinde olabilir: izin verilemezse node-pty kendi açılmış kopyasını kullanır
    try { if (existsSync(yardimci) && (statSync(yardimci).mode & 0o111) === 0) chmodSync(yardimci, 0o755); } catch { /* yok say */ }
  }
  return createRequire(import.meta.url)('node-pty');
}

// claude yolunu bulur: MDK_CLAUDE önce gelir; sonra PATH ve ~/.local/bin. Yoksa null.
export function claudeBul(env = process.env) {
  if (env.MDK_CLAUDE) return env.MDK_CLAUDE;
  const adlar = process.platform === 'win32' ? ['claude.exe', 'claude.cmd'] : ['claude'];
  const dizinler = (env.PATH ?? '').split(delimiter).filter(Boolean);
  if (env.HOME) dizinler.push(join(env.HOME, '.local', 'bin'));
  for (const dizin of dizinler) {
    for (const ad of adlar) {
      const yol = join(dizin, ad);
      if (existsSync(yol)) return yol;
    }
  }
  return null;
}

// Epic başına bir terminal. Epic no anahtarı String(epic); kayıt { surec, tampon, acik, oturum }.
export function terminalYoneticisi({
  kok,
  pty,
  claude,
  mdkKok = join(burada, '..'),
  kimlikUret = randomUUID,
  sinir = 1_000_000,
  veri = () => {},
  cikis = () => {},
}) {
  const terminaller = new Map();
  const anahtar = (epic) => String(epic);
  const oturumDosyasi = (epic) => join(kok, 'epic', anahtar(epic), 'oturum.json');

  // Plan kancaları (story 259, adım 346): PreToolUse planı epic/<no>/plan-taslak.md'ye yazar,
  // PostToolUse onaylanan planı PLAN.md'ye işler (claude'a --settings ile verilir)
  function kancaAyarYaz(epic) {
    const dizin = join(tmpdir(), 'mdk-kanca');
    mkdirSync(dizin, { recursive: true });
    const yol = join(dizin, `${anahtar(epic)}-${createHash('sha1').update(kok).digest('hex').slice(0, 8)}.json`);
    const betik = join(mdkKok, 'mdk-plan-kanca.mjs');
    const komut = `node "${betik}" ${anahtar(epic)}`;
    const taslakKomut = `node "${betik}" --taslak ${anahtar(epic)}`;
    const koruma = { matcher: 'Edit|Write|MultiEdit|Bash', hooks: [{ type: 'command', command: `node "${join(mdkKok, 'mdk-koruma.mjs')}"` }] };
    // genel proje oturumunda plan kancası yok: yalnız koruma kancası, PostToolUse boş
    const hooks = anahtar(epic) === GENEL
      ? { PreToolUse: [koruma], PostToolUse: [] }
      : {
          PreToolUse: [
            { matcher: 'ExitPlanMode', hooks: [{ type: 'command', command: taslakKomut }] },
            // 340: durum dosyaları ve süreç komutları motorundur; planlayıcı doğrudan dokunamaz
            koruma,
          ],
          PostToolUse: [{ matcher: 'ExitPlanMode', hooks: [{ type: 'command', command: komut }] }],
        };
    writeFileSync(yol, JSON.stringify({ hooks }, null, 2));
    return yol;
  }

  function kayitliKimlik(epic) {
    try {
      return JSON.parse(readFileSync(oturumDosyasi(epic), 'utf8')).oturum ?? null;
    } catch {
      return null;
    }
  }

  function tamponEkle(kayit, metin) {
    kayit.tampon = (kayit.tampon + metin).slice(-sinir);
  }

  function ac({ epic, istem, devam = false, kip = 'plan', cols = 100, rows = 30 }) {
    const mevcut = terminaller.get(anahtar(epic));
    if (mevcut?.acik) return { tamam: true, oturum: mevcut.oturum, yeni: false };

    // yeni açılış: önceki tampon temizlenir, eski süreçlerin olayları artık bu kayda ulaşmaz
    const kayit = { surec: null, tampon: '', acik: false, oturum: null };
    terminaller.set(anahtar(epic), kayit);
    const bildir = (metin) => {
      tamponEkle(kayit, metin);
      veri(epic, metin);
    };

    if (!claude) {
      bildir(KURULUM_METNI);
      cikis(epic, null);
      return { tamam: false, hata: 'Claude Code kurulu değil' };
    }

    const kayitli = devam ? kayitliKimlik(epic) : null;
    const kimlik = kayitli ?? kimlikUret();

    let surec;
    try {
      const ayar = kancaAyarYaz(epic);
      const args = kayitli
        ? ['--resume', kimlik, '--settings', ayar]
        : [
            ...(kip === 'plan' ? ['--permission-mode', 'plan'] : []),
            '--session-id', kimlik, '--settings', ayar, istem,
          ];
      // genel devamda açılış istemi yinelenmez
      if (kayitli && istem && kip !== 'plan' && anahtar(epic) !== GENEL) args.push(istem);
      surec = pty.spawn(claude, args, { name: 'xterm-256color', cols, rows, cwd: kok, env: process.env });
    } catch (hata) {
      const ileti = hata?.message ?? String(hata);
      bildir(`Claude başlatılamadı: ${ileti}\r\n`);
      cikis(epic, null);
      return { tamam: false, hata: ileti };
    }

    if (!kayitli) {
      mkdirSync(join(kok, 'epic', anahtar(epic)), { recursive: true });
      writeFileSync(oturumDosyasi(epic), JSON.stringify({ oturum: kimlik }, null, 2));
    }

    kayit.surec = surec;
    kayit.acik = true;
    kayit.oturum = kimlik;
    surec.onData((parca) => {
      if (!kayit.acik) return;
      tamponEkle(kayit, parca);
      veri(epic, parca);
    });
    surec.onExit(({ exitCode }) => {
      kayit.acik = false;
      cikis(epic, exitCode);
    });
    return { tamam: true, oturum: kimlik, yeni: true };
  }

  function durdur(epic) {
    const kayit = terminaller.get(anahtar(epic));
    if (!kayit?.acik) return;
    kayit.acik = false;
    kayit.surec.kill();
  }

  return {
    ac,
    yaz(epic, v) {
      const kayit = terminaller.get(anahtar(epic));
      if (kayit?.acik) kayit.surec.write(v);
    },
    boyut(epic, cols, rows) {
      const kayit = terminaller.get(anahtar(epic));
      if (kayit?.acik) kayit.surec.resize(cols, rows);
    },
    tampon(epic) {
      return terminaller.get(anahtar(epic))?.tampon ?? '';
    },
    acikMi(epic) {
      return Boolean(terminaller.get(anahtar(epic))?.acik);
    },
    durdur,
    hepsiniDurdur() {
      for (const [epic] of terminaller) durdur(epic);
    },
  };
}
