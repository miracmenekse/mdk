// Kapı: adım 263 — eski SDK sohbeti kalkar, açık işler listesi güncellenir.
// Senaryo 1: uygulama açılır; Epic ekranı, terminal, onay ve koşu çalışır; eski sohbet kodu ve bağımlılığı yok.
// Senaryo 2: CLAUDE.md "Açık işler" güncel; biten Faz 16 maddeleri yok, kapsam dışı elle işler kalır.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createContext, runInContext } from 'node:vm';
import { KOK } from './yardim.mjs';

const U = join(KOK, 'uygulama');
const oku = (yol) => readFileSync(join(KOK, yol), 'utf8');

// preload.cjs'yi sahte electron ile gerçekten çalıştırır: window.mdk nesnesini döndürür.
function preloadDene() {
  const kaynak = oku('uygulama/preload.cjs');
  let mdk = null;
  const cagrilar = [];
  const electron = {
    contextBridge: { exposeInMainWorld: (ad, deger) => { if (ad === 'mdk') mdk = deger; } },
    ipcRenderer: {
      invoke: async (kanal, yol, govde) => { cagrilar.push({ kanal, yol, govde }); return { kanal, yol }; },
      on: () => {},
      removeListener: () => {},
    },
  };
  const sandbox = {
    require: (ad) => {
      if (ad === 'electron') return electron;
      throw new Error('beklenmeyen modül: ' + ad);
    },
    module: { exports: {} },
    exports: {},
  };
  createContext(sandbox);
  runInContext(kaynak, sandbox, { filename: 'preload.cjs' });
  assert.ok(mdk, 'preload window.mdk tanımlar');
  return { mdk, cagrilar };
}

// CLAUDE.md'deki bir "## Başlık" bölümünün gövdesini döndürür (sonraki başlığa kadar).
function bolum(metin, baslik) {
  const satirlar = metin.split('\n');
  const bas = satirlar.findIndex((s) => s.trim() === '## ' + baslik);
  if (bas < 0) return null;
  const cikti = [];
  for (let i = bas + 1; i < satirlar.length; i++) {
    if (/^##\s/.test(satirlar[i])) break;
    cikti.push(satirlar[i]);
  }
  return cikti.join('\n');
}

// Senaryo 1: uygulama açılır; Epic ekranı, terminal, onay ve koşu bugünkü gibi; eski sohbet yok
{
  // eski sohbet kodu silindi
  for (const yol of ['uygulama/oturum.mjs', 'uygulama/tek-onay.mjs', 'uygulama/ekran/sohbet.mjs'])
    assert.equal(existsSync(join(KOK, yol)), false, yol + ' silindi');

  // eski sohbet testleri silindi
  for (const yol of [
    'test/uygulama-oturum.test.mjs',
    'test/uygulama-tek-onay.test.mjs',
    'test/uygulama-sohbet.test.mjs',
    'test/uygulama-sohbet-e2e.test.mjs',
  ]) assert.equal(existsSync(join(KOK, yol)), false, yol + ' silindi');

  // ana süreç: oturum:* kanalları ve içe aktarımlar yok; terminal/koşu köprüleri duruyor
  const ana = oku('uygulama/ana.mjs');
  assert.doesNotMatch(ana, /oturum:/, 'ana.mjs oturum:* kanalı kaydetmez');
  assert.doesNotMatch(ana, /oturumAc|planOnayla/, 'ana.mjs eski oturum/tek-onay işlevlerini çağırmaz');
  assert.doesNotMatch(ana, /from\s+['"]\.?\/(?:oturum|tek-onay)\.mjs['"]/, 'ana.mjs eski modülleri içe aktarmaz');
  assert.match(ana, /terminal:ac/, 'terminal kanalı duruyor');
  assert.match(ana, /kosu:baslat/, 'koşu kanalı duruyor');
  assert.match(ana, /mdk:api/, 'panel API köprüsü duruyor');

  // preload gerçekten çalıştırılır: mdk.oturum yok, terminal/kosu/api var ve köprüye gidiyor
  const { mdk, cagrilar } = preloadDene();
  assert.equal('oturum' in mdk, false, 'mdk.oturum kalktı');
  assert.equal(typeof mdk.terminal?.ac, 'function', 'mdk.terminal.ac var');
  assert.equal(typeof mdk.kosu?.baslat, 'function', 'mdk.kosu.baslat var');
  assert.equal(typeof mdk.api, 'function', 'mdk.api var');
  assert.deepEqual(await mdk.api('/api/durum'), { kanal: 'mdk:api', yol: '/api/durum' }, 'mdk.api köprüye gider');
  assert.equal(cagrilar.length, 1, 'tek köprü çağrısı yapıldı');

  // terminal ve koşu modülleri hâlâ yüklenir ve yöneticilerini verir
  const terminalModul = await import(pathToFileURL(join(U, 'terminal.mjs')).href);
  assert.equal(typeof terminalModul.terminalYoneticisi, 'function', 'terminal yöneticisi yüklenir');
  const kosuModul = await import(pathToFileURL(join(U, 'kosu.mjs')).href);
  assert.equal(typeof kosuModul.kosuYoneticisi, 'function', 'koşu yöneticisi yüklenir');

  // package.json: SDK bağımlılığı yok; terminal.mjs ve kosu.mjs paketleniyor
  const pj = JSON.parse(oku('uygulama/package.json'));
  assert.equal('@anthropic-ai/claude-agent-sdk' in (pj.dependencies || {}), false, 'SDK bağımlılığı kalktı');
  assert.equal('@anthropic-ai/claude-agent-sdk' in (pj.devDependencies || {}), false, 'SDK devDependency değil');
  assert.ok(pj.dependencies?.['node-pty'], 'node-pty bağımlılığı duruyor');
  assert.ok(pj.dependencies?.['@xterm/xterm'], 'xterm bağımlılığı duruyor');
  const dosyalar = pj.build?.files || [];
  assert.ok(dosyalar.includes('terminal.mjs'), 'build.files terminal.mjs içerir');
  assert.ok(dosyalar.includes('kosu.mjs'), 'build.files kosu.mjs içerir');

  // stiller: .sohbet* kuralları kalktı
  assert.doesNotMatch(oku('uygulama/ekran/stil.css'), /\.sohbet/, 'sohbet stilleri kalktı');

  // gerçek pencere: terminal e2e alt süreç olarak koşar (uygulama açılır, terminal bağlanır)
  const e2e = spawnSync(process.execPath, [join(KOK, 'test', 'uygulama-terminal-e2e.test.mjs')], {
    cwd: KOK,
    encoding: 'utf8',
    env: { ...process.env },
    timeout: 180_000,
    maxBuffer: 32 << 20,
  });
  const cikti = (e2e.stdout || '') + (e2e.stderr || '');
  assert.equal(e2e.status, 0, 'terminal e2e çıkış 0\n' + cikti.slice(-2000));
  assert.match(e2e.stdout || '', /uygulama-terminal-e2e ok/, 'terminal e2e gerçekten koştu (atlanmadı)');
}

// Senaryo 2: proje kuralları okunur; "Açık işler"de biten Faz 16 yok, elle kalan işler duruyor
{
  const claude = oku('CLAUDE.md');
  const acik = bolum(claude, 'Açık işler');
  assert.ok(acik !== null, 'CLAUDE.md "Açık işler" bölümü var');
  assert.ok(acik.trim().length > 0, 'Açık işler boş değil');

  assert.equal(/Faz 16/i.test(acik), false, 'biten Faz 16 maddesi kalmadı');
  assert.equal(/karar şeridi/i.test(acik), false, 'karar şeridi/Faz 16 maddesi kalmadı');

  assert.match(acik, /OpenCode Go/, 'OpenCode Go ücreti elle iş olarak duruyor');
  assert.match(acik, /Google/, 'Google AI ücreti elle iş olarak duruyor');
  assert.match(acik, /Cursor/, 'Cursor kota regex işi duruyor');
  assert.match(acik, /otomatik model/i, 'otomatik model sıralama işi duruyor');
  assert.match(acik, /Talk to Figma/, 'Talk to Figma elle işi duruyor');
  assert.match(acik, /export_node_as_image/, 'export_node_as_image elle işi duruyor');
}

console.log('uygulama-temizlik ok');
