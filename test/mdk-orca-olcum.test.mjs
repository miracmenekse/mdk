// Kapı: story 238 — Orca koşusu ölçüm kaydına düşer; planlayıcı MCP aracı mdk_orca_kos ile aynı komutu çağırır
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { KOK, gecici, join, metrikler, oku, temizEnv, uyu } from './yardim.mjs';
import { orcaProje } from './orca-sahte.mjs';

// Senaryo 1: Orca ile biten ya da kalan story → ölçüm kaydına yürütücü "orca", model, süre ve sonuç yazılır
for (const [yaz, gecti] of [[{ 'cikti.txt': 'tamam\n' }, true], [{ 'yanlis.txt': 'x\n' }, false]]) {
  const P = orcaProje({ yaz });
  const s = P.kosu();
  assert.equal(s.kod, gecti ? 0 : 1, s.cikti);
  const m = metrikler(join(P.R, 'metrikler.jsonl')).filter((x) => x.yurutucu === 'orca');
  assert.equal(m.length, 1, oku(join(P.R, 'metrikler.jsonl')));
  assert.equal(m[0].adim, 1);
  assert.equal(m[0].model, 'opencode-go/m1');
  assert.equal(m[0].gecti, gecti);
  assert.equal(typeof m[0].sure_sn, 'number');
  assert.ok(P.temiz(), 'kayıt ağacı kirletmez');
}

// Senaryo 2: planlayıcı MCP üzerinden → mdk_orca_kos aracı vardır ve `mdk-orca.mjs kos <no>` çağırır
{
  const D = gecici('mdk-orca-mcp-'), K = gecici('mdk-orca-mcp-proje-');
  writeFileSync(join(D, 'mdk-orca.mjs'), `import fs from 'node:fs'; fs.writeFileSync(${JSON.stringify(join(D, 'argv'))}, process.argv.slice(2).join(' ')); console.log('tamam');\n`);
  const c = spawn(process.execPath, [join(KOK, 'mdk-mcp.mjs')], { cwd: KOK, env: temizEnv({ MDK_PROJE: K, MDK_MCP_BETIK_DIZINI: D }), stdio: ['pipe', 'pipe', 'pipe'] });
  let tampon = ''; const yanit = [];
  c.stdout.on('data', (x) => { tampon += x; let i; while ((i = tampon.indexOf('\n')) >= 0) { try { yanit.push(JSON.parse(tampon.slice(0, i))); } catch {} tampon = tampon.slice(i + 1); } });
  let n = 0;
  const cagir = async (method, params = {}) => {
    const id = ++n; c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    for (let t = 0; t < 500; t++) { const y = yanit.find((o) => o.id === id); if (y) return y; await uyu(20); }
    throw new Error(`yanıt yok: ${method}`);
  };
  try {
    await cagir('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 't', version: '0' } });
    const araclar = (await cagir('tools/list')).result.tools;
    const a = araclar.find((x) => x.name === 'mdk_orca_kos');
    assert.ok(a, 'mdk_orca_kos aracı var');
    assert.deepEqual(a.inputSchema.required, ['no']);
    const y = await cagir('tools/call', { name: 'mdk_orca_kos', arguments: { no: 7, arka: false } });
    assert.ok(!y.result?.isError, JSON.stringify(y));
    assert.equal(oku(join(D, 'argv')), 'kos 7');
    const h = await cagir('tools/call', { name: 'mdk_orca_kos', arguments: { no: 'x', arka: false } });
    assert.ok(h.result?.isError || h.error, 'geçersiz no reddedilir');
  } finally { c.kill(); }
}
console.log('mdk-orca-olcum.test ok');
