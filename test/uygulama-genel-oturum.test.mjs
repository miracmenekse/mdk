// Kapı: adım 389 — terminal yöneticisi Epic'ten bağımsız "genel" proje oturumu açar.
// Gerçek claude/pty çağrılmaz: sahte pty ile argümanlar, kanca ayarı ve yazılanlar denetlenir.
// Kullanım: node test/uygulama-genel-oturum.test.mjs
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gecici, KOK } from './yardim.mjs';
import * as terminal from '../uygulama/terminal.mjs';

// Sahte pty: spawn çağrılarını kaydeder; her süreç veri/çıkış tetiklenebilir.
function sahtePty() {
  const surecler = [];
  return {
    surecler,
    spawn(dosya, args, secenek) {
      const s = { dosya, args, secenek, yazilan: [], olduruldu: false, veriCb: null, cikisCb: null };
      s.write = (v) => s.yazilan.push(v);
      s.resize = () => {};
      s.kill = () => { s.olduruldu = true; s.cikisCb?.({ exitCode: 0 }); };
      s.onData = (cb) => { s.veriCb = cb; return { dispose() {} }; };
      s.onExit = (cb) => { s.cikisCb = cb; return { dispose() {} }; };
      surecler.push(s);
      return s;
    },
  };
}

const argDeger = (args, ad) => {
  const i = args.indexOf(ad);
  return i === -1 ? null : args[i + 1];
};
const ayarOku = (args) => {
  const yol = argDeger(args, '--settings');
  if (!yol || !existsSync(yol)) return null;
  return JSON.parse(readFileSync(yol, 'utf8'));
};
const eslesmeler = (hooks, ad) => (hooks?.[ad] ?? []).map((h) => h.matcher);

// Senaryo 1: boş projede genel oturum açılır; normal kipte izin modu yok, yeni kimlik ve ilk istem verilir
{
  const kok = gecici('genel-');
  const pty = sahtePty();
  const kimlik = 'genel-kimlik-1';
  const y = terminal.terminalYoneticisi({ kok, pty, claude: '/yol/claude', mdkKok: KOK, kimlikUret: () => kimlik });
  const r = y.ac({ epic: 'genel', istem: 'Genel proje istemi', kip: 'normal' });

  assert.equal(terminal.GENEL_ANAHTAR, 'genel', 'Senaryo 1: dışa açık GENEL_ANAHTAR genel');
  assert.equal(r.tamam, true, 'Senaryo 1: genel oturum açılır');
  assert.equal(r.yeni, true, 'Senaryo 1: yeni oturum bildirilir');
  assert.equal(pty.surecler.length, 1, 'Senaryo 1: tek claude süreci başlar');
  const args = pty.surecler[0].args;
  assert.equal(args.includes('--permission-mode'), false, 'Senaryo 1: normal kipte --permission-mode yok');
  assert.equal(argDeger(args, '--session-id'), kimlik, 'Senaryo 1: yeni kimlik --session-id ile verilir');
  assert.equal(args.at(-1), 'Genel proje istemi', 'Senaryo 1: istem son argüman');
  const kayit = JSON.parse(readFileSync(join(kok, 'epic', 'genel', 'oturum.json'), 'utf8'));
  assert.equal(kayit.oturum, kimlik, 'Senaryo 1: epic/genel/oturum.json kimliği saklar');
}

// Senaryo 2: genel kanca ayarında yalnız koruma kancası vardır (ExitPlanMode yok); Epic 7'de ExitPlanMode durur
{
  const kok = gecici('genel-kanca-');
  const pty = sahtePty();
  let sayac = 0;
  const y = terminal.terminalYoneticisi({ kok, pty, claude: '/yol/claude', mdkKok: KOK, kimlikUret: () => `k-${++sayac}` });

  y.ac({ epic: 'genel', istem: 'genel', kip: 'normal' });
  const genelAyar = ayarOku(pty.surecler[0].args);
  assert.ok(genelAyar?.hooks, 'Senaryo 2: genel ---settings ayarı yazılır ve okunur');
  const genelPre = eslesmeler(genelAyar.hooks, 'PreToolUse');
  const genelPost = eslesmeler(genelAyar.hooks, 'PostToolUse');
  assert.equal(genelPre.length, 1, 'Senaryo 2: genel PreToolUse tek kanca');
  assert.equal(genelPre[0], 'Edit|Write|MultiEdit|Bash', 'Senaryo 2: genel PreToolUse koruma eşleyicisi');
  assert.match(genelAyar.hooks.PreToolUse[0].hooks[0].command, /mdk-koruma\.mjs/, 'Senaryo 2: genel koruma kancası mdk-koruma.mjs');
  assert.equal(genelPre.includes('ExitPlanMode'), false, 'Senaryo 2: genel PreToolUse ExitPlanMode içermez');
  assert.equal(genelPost.includes('ExitPlanMode'), false, 'Senaryo 2: genel PostToolUse ExitPlanMode içermez');
  assert.equal(genelAyar.hooks.PostToolUse.length, 0, 'Senaryo 2: genel PostToolUse boş');

  y.ac({ epic: 7, istem: 'epic 7' });
  const epicAyar = ayarOku(pty.surecler[1].args);
  assert.ok(epicAyar?.hooks, 'Senaryo 2: Epic 7 ---settings ayarı yazılır ve okunur');
  assert.equal(eslesmeler(epicAyar.hooks, 'PreToolUse').includes('ExitPlanMode'), true, 'Senaryo 2: Epic 7 PreToolUse ExitPlanMode durur');
  assert.equal(eslesmeler(epicAyar.hooks, 'PostToolUse').includes('ExitPlanMode'), true, 'Senaryo 2: Epic 7 PostToolUse ExitPlanMode durur');
}

// Senaryo 3: kayıtlı genel oturum kayıttaki kimlikle --resume eder, açılış istemi yinelenmez; kayıt yoksa yeni kimlik ve istem
{
  const kok = gecici('genel-devam-');
  mkdirSync(join(kok, 'epic', 'genel'), { recursive: true });
  writeFileSync(join(kok, 'epic', 'genel', 'oturum.json'), JSON.stringify({ oturum: 'kayitli-kimlik' }));
  const pty = sahtePty();
  let sayac = 0;
  const y = terminal.terminalYoneticisi({ kok, pty, claude: '/yol/claude', mdkKok: KOK, kimlikUret: () => `yeni-${++sayac}` });
  y.ac({ epic: 'genel', devam: true, kip: 'normal', istem: 'X' });
  const args = pty.surecler[0].args;
  assert.equal(argDeger(args, '--resume'), 'kayitli-kimlik', 'Senaryo 3: kayıtlı kimlikle --resume edilir');
  assert.equal(args.includes('--session-id'), false, 'Senaryo 3: devamda yeni --session-id yok');
  assert.equal(args.includes('X'), false, 'Senaryo 3: genel devamda açılış istemi X geçmez');
}
{
  const kok = gecici('genel-kayitsiz-');
  const pty = sahtePty();
  const y = terminal.terminalYoneticisi({ kok, pty, claude: '/yol/claude', mdkKok: KOK, kimlikUret: () => 'yeni-kimlik' });
  y.ac({ epic: 'genel', devam: true, kip: 'normal', istem: 'X' });
  const args = pty.surecler[0].args;
  assert.equal(argDeger(args, '--session-id'), 'yeni-kimlik', 'Senaryo 3: kayıt yokken yeni --session-id ile başlar');
  assert.equal(args.includes('X'), true, 'Senaryo 3: kayıt yokken açılış istemi X ile başlar');
}

// Senaryo 4: genel yazı/durdur yalnız genel süreci etkiler; açık Epic 7 terminali açık kalır
{
  const kok = gecici('genel-terminaller-');
  const pty = sahtePty();
  let sayac = 0;
  const y = terminal.terminalYoneticisi({ kok, pty, claude: '/yol/claude', mdkKok: KOK, kimlikUret: () => `k-${++sayac}` });
  y.ac({ epic: 7, istem: 'epic 7' });
  y.ac({ epic: 'genel', istem: 'genel', kip: 'normal' });
  const epicS = pty.surecler[0];
  const genelS = pty.surecler[1];

  y.yaz('genel', 'a');
  y.durdur('genel');

  assert.equal(genelS.yazilan.includes('a'), true, 'Senaryo 4: genel süreç yazıyı alır');
  assert.equal(epicS.yazilan.length, 0, 'Senaryo 4: Epic 7 süreci yazı almaz');
  assert.equal(genelS.olduruldu, true, 'Senaryo 4: genel süreç öldürülür');
  assert.equal(epicS.olduruldu, false, 'Senaryo 4: Epic 7 süreci öldürülmez');
  assert.equal(y.acikMi(7), true, 'Senaryo 4: Epic 7 açık kalır');
  assert.equal(y.acikMi('genel'), false, 'Senaryo 4: genel terminal kapanır');
}

console.log('uygulama-genel-oturum ok');
process.exit(0);
