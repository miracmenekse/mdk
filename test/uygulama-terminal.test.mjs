// Kapı: story 257 — terminal yöneticisi (uygulama/terminal.mjs). Gerçek Claude çağrılmaz.
// Birim kısmı sahte pty ile; son bölüm gerçek node-pty ile sahte bir `claude` betiği çalıştırır (yalnız macOS/Linux).
// Kullanım: node test/uygulama-terminal.test.mjs
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gecici, uyu, KOK } from './yardim.mjs';
import { terminalYoneticisi, claudeBul, ptyYukle } from '../uygulama/terminal.mjs';

// Sahte pty: spawn çağrılarını kaydeder; her süreç veri/çıkış tetiklenebilir.
function sahtePty() {
  const surecler = [];
  return {
    surecler,
    spawn(dosya, args, secenek) {
      const s = { dosya, args, secenek, yazilan: [], boyutlar: [], olduruldu: false, veriCb: null, cikisCb: null };
      s.write = (v) => s.yazilan.push(v);
      s.resize = (c, r) => s.boyutlar.push([c, r]);
      s.kill = () => { s.olduruldu = true; s.cikisCb?.({ exitCode: 0 }); };
      s.onData = (cb) => { s.veriCb = cb; return { dispose() {} }; };
      s.onExit = (cb) => { s.cikisCb = cb; return { dispose() {} }; };
      s.ver = (v) => s.veriCb?.(v);
      s.bitir = (kod = 0) => s.cikisCb?.({ exitCode: kod });
      surecler.push(s);
      return s;
    },
  };
}

const kok = gecici('terminal-');
mkdirSync(join(kok, 'epic', '7'), { recursive: true });
const olaylar = [];
const pty = sahtePty();
let sayac = 0;
const y = terminalYoneticisi({
  kok, pty, claude: '/yol/claude', mdkKok: KOK,
  kimlikUret: () => `kimlik-${++sayac}`,
  veri: (epic, parca) => olaylar.push(['veri', String(epic), parca]),
  cikis: (epic, kod) => olaylar.push(['cikis', String(epic), kod]),
});

// Senaryo 1: oturum açılınca claude proje klasöründe plan modunda, ilk istemle başlar; kimlik oturum.json'a yazılır
const r1 = y.ac({ epic: 7, istem: 'Epic 7 için planlayıcısın', cols: 120, rows: 40 });
assert.equal(r1.tamam, true);
assert.equal(r1.yeni, true);
assert.equal(pty.surecler.length, 1, 'bir süreç başlar');
const s1 = pty.surecler[0];
assert.equal(s1.dosya, '/yol/claude');
assert.equal(s1.secenek.cwd, kok, 'proje kökünde');
assert.equal(s1.secenek.cols, 120);
assert.equal(s1.secenek.rows, 40);
const a1 = s1.args;
assert.equal(a1[a1.indexOf('--permission-mode') + 1], 'plan', 'plan modu');
assert.equal(a1[a1.indexOf('--session-id') + 1], 'kimlik-1', 'kimlik baştan verilir');
assert.equal(a1[a1.length - 1], 'Epic 7 için planlayıcısın', 'ilk istem son argüman');
assert.equal(JSON.parse(readFileSync(join(kok, 'epic', '7', 'oturum.json'), 'utf8')).oturum, 'kimlik-1');
assert.equal(y.acikMi(7), true);

// Senaryo 2: kullanıcının yazdığı tuşlar Claude'a gider; boyut değişimi pty'ye iletilir
y.yaz(7, 'merhaba\r');
assert.deepEqual(s1.yazilan, ['merhaba\r']);
y.boyut(7, 90, 20);
assert.deepEqual(s1.boyutlar, [[90, 20]]);

// Senaryo 3: ekran ayrılıp dönünce önceki çıktı tampondan gelir; açık terminal için yeniden açma süreci yeniden başlatmaz
s1.ver('Claude Code v2\r\n');
s1.ver('> soru\r\n');
assert.deepEqual(olaylar.slice(0, 2), [['veri', '7', 'Claude Code v2\r\n'], ['veri', '7', '> soru\r\n']]);
assert.equal(y.tampon(7), 'Claude Code v2\r\n> soru\r\n');
const r3 = y.ac({ epic: 7, istem: 'tekrar', devam: true });
assert.equal(r3.yeni, false, 'açık terminal yeniden bağlanır');
assert.equal(pty.surecler.length, 1, 'yeni süreç yok');
assert.equal(y.tampon(8), '', 'oturumu olmayan Epic boş');

// Tampon sınırı: yalnız son `sinir` karakter tutulur
{
  const p2 = sahtePty();
  const k = terminalYoneticisi({ kok: gecici('sinir-'), pty: p2, claude: '/c', mdkKok: KOK, sinir: 10, kimlikUret: () => 'k' });
  k.ac({ epic: 7, istem: 'x' });
  p2.surecler[0].ver('0123456789ABCDEF');
  assert.equal(k.tampon(7), '6789ABCDEF');
}

// Senaryo 4: süreç bittikten sonra "Devam et" aynı konuşmayı --resume ile sürdürür
s1.bitir(0);
assert.deepEqual(olaylar.at(-1), ['cikis', '7', 0]);
assert.equal(y.acikMi(7), false);
const r4 = y.ac({ epic: 7, istem: 'devam', devam: true });
assert.equal(r4.yeni, true);
assert.equal(pty.surecler.length, 2);
const a4 = pty.surecler[1].args;
assert.equal(a4[a4.indexOf('--resume') + 1], 'kimlik-1', 'kaydedilen kimlik');
assert.ok(!a4.includes('--session-id'), 'devamda yeni kimlik yok');
assert.ok(!a4.includes('devam'), 'devamda istem gönderilmez');

// Senaryo 5: uygulama kapanınca bütün Claude süreçleri kapanır
y.ac({ epic: 9, istem: 'dokuz' });
y.hepsiniDurdur();
assert.ok(pty.surecler.slice(1).every((s) => s.olduruldu), 'hepsi kapatıldı');
assert.equal(y.acikMi(7), false);
assert.equal(y.acikMi(9), false);

// Senaryo 6: claude kurulu değilse süreç başlamaz, terminalde kurulum yolu yazar
{
  const p3 = sahtePty();
  const cik = [];
  const k = terminalYoneticisi({ kok, pty: p3, claude: null, mdkKok: KOK, cikis: (e, kod) => cik.push(kod) });
  const r = k.ac({ epic: 7, istem: 'x' });
  assert.equal(r.tamam, false);
  assert.equal(p3.surecler.length, 0);
  assert.match(k.tampon(7), /Claude Code kurulu değil/);
  assert.match(k.tampon(7), /claude\.com|anthropic\.com/, 'kurulum adresi');
  assert.equal(cik.length, 1, 'çıkış bildirilir');
}

// claudeBul: MDK_CLAUDE önce gelir; PATH'te yoksa null
assert.equal(claudeBul({ MDK_CLAUDE: '/x/claude', PATH: '' }), '/x/claude');
assert.equal(claudeBul({ PATH: gecici('bos-'), HOME: gecici('ev-') }), null);
{
  const D = gecici('yol-');
  const ad = process.platform === 'win32' ? 'claude.exe' : 'claude';
  writeFileSync(join(D, ad), '');
  assert.equal(claudeBul({ PATH: D, HOME: gecici('ev-') }), join(D, ad));
}

// Gerçek node-pty: spawn-helper çalıştırılabilir değilse ptyYukle düzeltir; sahte claude argümanları basar, yazılanı yankılar
if (process.platform !== 'win32') {
  const yardimci = join(KOK, 'uygulama', 'node_modules', 'node-pty', 'prebuilds', `${process.platform}-${process.arch}`, 'spawn-helper');
  if (existsSync(yardimci)) chmodSync(yardimci, 0o644);
  const gercek = ptyYukle();
  if (existsSync(yardimci)) assert.ok(statSync(yardimci).mode & 0o111, 'spawn-helper çalıştırılabilir yapıldı');
  const D = gecici('sahte-claude-');
  const sahte = join(D, 'claude');
  writeFileSync(sahte, `#!/usr/bin/env node
process.stdout.write('SAHTE CLAUDE ' + process.argv.slice(2).join(' ') + '\\r\\n');
process.stdin.on('data', (d) => process.stdout.write('ALDIM: ' + String(d).trim() + '\\r\\n'));
`);
  chmodSync(sahte, 0o755);
  let cikti = '';
  const k = terminalYoneticisi({ kok, pty: gercek, claude: sahte, mdkKok: KOK, veri: (e, p) => { cikti += p; } });
  k.ac({ epic: 7, istem: 'gercek istem' });
  for (let i = 0; i < 100 && !cikti.includes('SAHTE CLAUDE'); i++) await uyu(50);
  assert.match(cikti, /SAHTE CLAUDE .*--permission-mode plan/);
  assert.match(cikti, /gercek istem/);
  k.yaz(7, 'merhaba\r');
  for (let i = 0; i < 100 && !cikti.includes('ALDIM: merhaba'); i++) await uyu(50);
  assert.match(cikti, /ALDIM: merhaba/, 'yazılan Claude\'a ulaşır');
  k.hepsiniDurdur();
}

console.log('uygulama-terminal ok');
process.exit(0);
